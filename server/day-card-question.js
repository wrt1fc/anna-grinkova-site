import { CARD_NAMES, tarotCardByNumber, tarotForDate } from './daily-forecast.js';
import { chatTurnFormat, isElaborationFollowUp, isSimplificationRequest } from './chat-topics.js';
import { cardFromDayCardAnswer } from './day-card-chat.js';

// The card button sends an ordinary editable question. A visitor can also type it,
// or send yesterday's draft after the draw changes at midnight.
const cardPhrase = String.raw`(?:(?:моя|мою|сегодняшняя|сегодняшнюю|метафорическая|метафорическую)\s+)*карт[ау](?:\s+дня)?(?:\s+[«"„“]?([а-яё]+)[»"“”]?)?`;
const askMeaning = String.raw`что\s+(?:(?:для\s+меня|может)\s+)*(?:значит|значить|означает|означать)(?:\s+для\s+меня)?`;
const meaning = new RegExp(String.raw`^(?:а\s+)?(?:` + askMeaning + String.raw`|расскажи\s+(?:мне\s+)?про|объясни|разбери)\s+` + cardPhrase
  + String.raw`[?!.…]*(?:\s+помоги\s+разобраться\s+в\s+е[её]\s+образе[.!?…]*)?$`, 'iu');
const drawnCard = new RegExp(String.raw`^(?:(?:сегодня\s+)?мне\s+выпала\s+)?` + cardPhrase
  + String.raw`[.,!?:—\s]+(?:что\s+(?:она|это)\s+(?:значит|означает)(?:\s+для\s+меня)?|как\s+е[её]\s+понять)[.!?…]*$`, 'iu');
function cardClarification(text, length) {
  const wording = text.trim().replace(/^(объясни|расскажи|разбери)\s+(?:е[её]|этот)\s+образ\s+/iu, '$1 ');
  if (isSimplificationRequest(wording)) return 'short';
  if (isElaborationFollowUp(wording)) return 'detailed';
  return /^(?:а\s+)?что\s+это\s+(?:значит|означает)(?:\s+для\s+меня)?[\s!?.…]*$/iu.test(wording) ? length : null;
}

function cardFromQuestion(text, day, owner, position, previousAnswer = null) {
  const wording = text.trim();
  const match = meaning.exec(wording) ?? drawnCard.exec(wording);
  if (!match) return null;
  if (match[1]) {
    const number = CARD_NAMES.findIndex(name => name.toLowerCase() === match[1].toLowerCase());
    return number < 0 ? null : tarotCardByNumber(number);
  }
  // An unqualified «что значит моя карта?» can refer to a natal chart.
  if (!/сегодняшн|карт[ау]\s+дня/iu.test(text)) return null;
  if (previousAnswer !== null) {
    const number = CARD_NAMES.findIndex(name => previousAnswer.includes(`«${name}»`));
    return number < 0 ? null : tarotCardByNumber(number);
  }
  return tarotForDate(day, owner, position);
}

export function dayCardForQuestion(turn, history, day, owner, position) {
  const card = cardFromQuestion(turn.message, day, owner, position);
  if (card) return { card, length: turn.length };
  const length = cardClarification(turn.message, turn.length);
  if (!length) return null;
  // Only continue the immediately preceding card discussion. The route has
  // already verified the assistant turns, including ones loaded from history.
  for (let i = history.length - 1; i > 0; i -= 2) {
    const answer = history[i], question = history[i - 1];
    if (answer.role !== 'assistant' || question.role !== 'user') return null;
    const earlier = chatTurnFormat(question.content, history.slice(0, i - 1), 'medium');
    const priorCard = cardFromQuestion(earlier.message, day, owner, position, answer.content);
    if (priorCard) return { card: priorCard, length, previousAnswer: history.at(-1).content };
    if (!cardClarification(earlier.message, earlier.length)) return null;
  }
  // When the opening question has scrolled out of the signed history window,
  // accept only a complete known card reading as evidence of the current topic.
  const last = history.at(-1);
  const previous = last?.role === 'assistant' ? cardFromDayCardAnswer(last.content) : null;
  return previous ? { card: previous, length, previousAnswer: last.content } : null;
}
