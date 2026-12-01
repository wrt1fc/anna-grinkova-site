// Conversation-wide address policy. Validate complete text before it can reach the visitor.
const GREETING = /^\s*(?:здравствуйте|здравствуй|добрый\s+(?:день|вечер)|доброе\s+утро|доброго\s+(?:дня|вечера|времени\s+суток)|привет(?:ик)?)(?!\p{L})[\s!.,:—–-]*/iu;
const FORMAL = /(?<!\p{L})(?:здравствуйте|добрый\s+(?:день|вечер)|доброе\s+утро|вы|вас|вам|вами|ваш(?:а|е|и|его|ему|им|их|ей|ем|ую|ими)?|расскажите|посмотрите|попробуйте|проверьте|выберите|обратите|обратитесь|позвоните|сделайте|подумайте|спросите|задайте|представьте|помните|учтите|напишите|добавьте|вспомните|начните|давайте|хотите|можете|чувствуете|считаете|замечаете|дождитесь|возвращайтесь)(?!\p{L})/iu;

const FORMAL_VERBS = /(?<!\p{L})(?:прочитайте|послушайте|поговорите|обсудите|поставьте|запишите|заметьте|отдохните|позвольте|скажите|сохраните|свяжитесь|начинайте|оставайтесь|сосредоточьтесь|задумайтесь|действуйте|разрешите|выделите|рассмотрите|держите|ищите|постарайтесь|дайте|помогите|уточните|уберите|попросите|отложите|проведите|выдохните|поделитесь|планируйте|следите|доверяйте)(?!\p{L})/iu;
export function hasFormalAddress(answer) { return FORMAL.test(answer) || FORMAL_VERBS.test(answer); }
export function hasInstructionEcho(answer){
 if (/(?:данные карты, честность и длина ответа остаются обязательными|пусть улыбку вызывает деталь самого примера|отдельная острота в конце не нужна|не добавляй отдельную шутку после совета или вопроса)(?!\p{L})/iu.test(answer)) return true;
 return /^(?:\s*Привет[!.,]?\s*)?(?:Сначала\s+ответь\s+по\s+делу\s*[,.;—–]\s*затем\s+(?:можно\s+)?пояснить\s+по\s+карте|Ответь\s+на\s+текущее\s+намерение\s+человека|Перескажи\s+предыдущий\s+ответ\s+проще)(?!\p{L})/iu.test(answer);
}

export function conversationalOpening(answer, history = []) {
  const body = answer.trim().replace(GREETING, '').trim();
  return history.length ? body : `Привет! ${body}`;
}

// Recognise a separate request about delivery without stripping words from a topic
// such as «Почему мне важен партнёр с юмором?».
const HUMOR_DIRECTION = /^(?:(?:а|но|и|давай|можно|только|теперь|ответь|расскажи|объясни|покажи|дай|приведи)\s+)*(с\s+(?:л[её]гким\s+)?юмором|с\s+шуткой|(?:(?:ещ[её](?:\s+один)?|другой)\s+)?(?:шуточный|шутливый|смешной)\s+пример(?:\s+(?:в\s+диалоге|разговора|диалога))?|на\s+(?:(?:ещ[её]\s+одном|другом)\s+)?(?:шуточном|шутливом|смешном)\s+примере|без\s+(?:шуток|юмора|иронии)|не\s+шути|не\s+(?:надо|нужно)\s+шутить|(?:я\s+)?не\s+хочу\s+шуток|(?:мне\s+)?(?:сейчас\s+)?не\s+до\s+шуток|серь[её]зно)(?:\s*,?\s*пожалуйста)?[?!.…]*$/iu;
const NO_HUMOR = /без\s+(?:шуток|юмора|иронии)|не\s+(?:шути|(?:надо|нужно)\s+шутить|хочу\s+шуток|до\s+шуток)/iu;
export function humorDirection(message) {
  if (!/шут|смешн|забавн|юмор|ирони|серь[её]зно/iu.test(message)) return null;
  const text = message.trim();
  const parse = (clause, topic) => {
    const direction = clause.replace(/^(?:(?:а|и)\s+)?(?:теперь\s+)?(?:тот\s+же\s+смысл|то\s+же\s+самое)\s+/iu,'')
      .replace(/забавн(ый|ом)(?:\s+(?:бытов(?:ой|ом)|жизненн(?:ый|ом)))?(?=\s+пример)/iu,
        (_,ending)=>ending==='ом'?'смешном':'смешной');
    const match = HUMOR_DIRECTION.exec(direction);
    if (!match) return null;
    const tone = NO_HUMOR.test(match[1]) || /^серь/iu.test(match[1]) ? 'serious' : 'playful';
    return {tone, message:topic || (tone === 'playful' ? 'Объясни на примере' : 'Что это значит?')};
  };
  const standalone = parse(text, '');
  if (standalone) return standalone;
  for (const separator of text.matchAll(/[?!.,:—]+/gu)) {
    const before = text.slice(0, separator.index).trim();
    const after = text.slice(separator.index + separator[0].length).trim();
    if (!before || !after) continue;
    const direction = parse(after, before) ?? parse(before, after);
    if (direction) return direction;
  }
  return null;
}

const DISTRESS = [
  /здоровь|болезн|болею|диагноз|онколог|(?:у\s+меня|обнаружили|лечу)\s+рак(?!\p{L})|боль\s+в|болит|паник|страшно|боюсь|тревог|тревож|депресси|(?:мне|нам)\s+(?:сейчас\s+)?(?:очень\s+)?плохо/iu,
  /насили|изби[лт]|избива|бь[её]т|ударил|унижа|угрожа|самоуб|суицид|умер(?:ла|ли)?(?!\p{L})|смерт|погиб|(?<!\p{L})горе(?!\p{L})|горюю|утрат|похорон|потер[\p{L}\s]{0,35}(?:близк|родн|мам|пап|отца|мужа|жену|реб[её]нка|сына|дочь|друга)/iu,
  /расста[лн]|развод|без\s+работы|уволили|нечем\s+платить|долг(?:и|ах|ами)(?!\p{L})|кризис/iu,
];
export function needsSeriousTone(message, history, tone) {
  const sensitive = text => DISTRESS.some(pattern => pattern.test(text));
  if (tone === 'serious' || sensitive(message) || NO_HUMOR.test(message)) return true;
  const recent = history.filter(item => item.role === 'user').slice(-2);
  if (recent.some(item => sensitive(item.content))) return true;
  if (tone === 'playful') return false;
  for (const item of recent.reverse()) {
    const direction = humorDirection(item.content);
    if (direction) return direction.tone === 'serious';
    if (NO_HUMOR.test(item.content)) return true;
  }
  return false;
}
