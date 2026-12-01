import { currentDayCardEdition, nextDayCardStage, renderDayCardReceipt } from './day-card-chat.js';
import { unsafeChatAnswer } from './chat-safety.js';
import { reserveChatQuestion } from './chat-quota.js';

const DAY_MS = 86_400_000;

async function findReceipt(store, userId, requestId, now) {
  return store.q.one(`SELECT question_key, card_number, edition, stage, answer_length, day, filtered, history_saved
    FROM day_card_receipts WHERE user_id = $1 AND request_id = $2 AND expires_at > $3`, [userId, requestId, now]);
}

function response(receipt, subject, signer) {
  const { card_number, edition, stage, answer_length, filtered, history_saved, day } = receipt;
  const answer = renderDayCardReceipt(edition, card_number, answer_length, stage, filtered);
  return { answer, model: null, answerSource: filtered ? 'safety' : 'calculated', length: answer_length, filtered,
    historySaved: history_saved, learningSuggested: false, signature: signer.sign(answer),
    context: { date: day, scope: 'day-card', basis: 'day', subject } };
}

export async function completeDayCard({ store, user, chart, requestId, dayCard, message, day, signer }) {
  if (!dayCard && !requestId) return null;
  const questionKey = requestId && signer.sign(JSON.stringify([user.id, chart.profileId, message]));
  return store.inTransaction(async tx => {
    // Even when a retry lost its history, wait for an in-progress card commit on
    // another web process before deciding whether this is an ordinary question.
    await tx.lockUser(user.id);
    const now = Date.now();
    const existing = requestId && await findReceipt(tx, user.id, requestId, now);
    if (existing) {
      if (existing.question_key !== questionKey) return { status: 409,
        error: { error: 'chat_request_conflict', message: 'Этот запрос уже использован для другого вопроса.' } };
      return { payload: response(existing, chart.subject, signer), replay: true };
    }
    if (!dayCard) return null;
    const reservation = await reserveChatQuestion(tx, user, day);
    if (reservation.error) return reservation;
    const stage = nextDayCardStage(dayCard.card, dayCard.previousAnswer);
    const edition = currentDayCardEdition;
    const text = renderDayCardReceipt(edition, dayCard.card.number, dayCard.length, stage);
    const filtered = Boolean(unsafeChatAnswer(text, day, { question: message }));
    const answer = filtered ? renderDayCardReceipt(edition, dayCard.card.number, dayCard.length, stage, true) : text;
    const historySaved = await saveHistory(tx, user.id, chart.profileId, message, answer);
    const receipt = { card_number: dayCard.card.number, edition, stage, answer_length: dayCard.length, day, filtered, history_saved: historySaved };
    if (requestId) {
      await tx.q.run(`INSERT INTO day_card_receipts
        (user_id, request_id, question_key, card_number, edition, stage, answer_length, day, filtered, history_saved, expires_at)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
        ON CONFLICT (user_id, request_id) DO UPDATE SET question_key=excluded.question_key, card_number=excluded.card_number,
        edition=excluded.edition, stage=excluded.stage, answer_length=excluded.answer_length, day=excluded.day, filtered=excluded.filtered,
        history_saved=excluded.history_saved, expires_at=excluded.expires_at`,
        [user.id, requestId, questionKey, receipt.card_number, edition, stage, dayCard.length, day, filtered, historySaved, now + DAY_MS]);
    }
    return { payload: response(receipt, chart.subject, signer), replay: false };
  });
}

async function saveHistory(tx, userId, profileId, message, answer) {
  // In PostgreSQL even a caught statement error aborts its transaction unless
  // it is rolled back to a savepoint. Never keep half of a chat exchange.
  await tx.q.run('SAVEPOINT day_card_history');
  try {
    const wrote = await tx.appendChatMessages(userId, profileId, [
      { role: 'user', content: message }, { role: 'assistant', content: answer },
    ]);
    return wrote ? true : null;
  } catch (error) {
    await tx.q.run('ROLLBACK TO SAVEPOINT day_card_history');
    console.error('Chat history not saved:', error.message);
    return false;
  } finally {
    await tx.q.run('RELEASE SAVEPOINT day_card_history');
  }
}
