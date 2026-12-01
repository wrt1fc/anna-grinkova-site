import { chatIntent } from './chat-intent.js';
import { isGeneralAstrologyQuestion } from './chat-grounding-scope.js';
import { isRelationshipQuestion, isNatalOverview } from './chat-topics.js';
import { groundedNatalAnswer } from './chart-answer-check.js';
import { tokenize } from './knowledge.js';

const aspectNames = [
  [/соединени/iu, 'соединение', 0], [/секстил/iu, 'секстиль', 60],
  [/квадратур/iu, 'квадратура', 90], [/тригон|трин/iu, 'тригон', 120], [/оппозиц/iu, 'оппозиция', 180],
];
const subjects = [/транзит/iu, /аспект/iu, ...aspectNames.map(([term]) => term), /меркур/iu, /венер/iu, /марс/iu, /юпитер/iu, /сатурн/iu, /лун/iu, /солнц/iu];

function comparesHouseBoundaries(question) {
  return /систем\p{L}*\s+домов/iu.test(question) && /границ|куспид|делени/iu.test(question)
    && /отлича|разн|не\s+совпада|меняю|меняет/iu.test(question)
    && !/соляр|синастри|релокац|Плацидус|Коха|Порфири|Регимонтан/iu.test(question);
}

export function confusesHouseSystemsWithSunrise(answer, question) {
  return comparesHouseBoundaries(question) && /(?:начина|отсч[её]т|счита|определя|строя)[^.!?]{0,55}(?:по|от|с)\s+восход\p{L}*\s+солнца/iu.test(answer);
}

// Swiss Ephemeris, House Division, Equal Systems (equal from Ascendant and whole sign).
// https://www.astro.com/swisseph/swisseph.htm
const houseBoundaries = 'Если открыть одну и ту же карту в двух приложениях, планеты окажутся в тех же местах. Разница бывает в линиях, которыми круг делят на дома. У разных систем свои правила, где проводить эти линии.\n\nК примеру, представь, что асцендент попал в середину Весов. В системе целых знаков первый дом начинается с самого начала Весов. А в равнодомной системе с отсчётом от асцендента первый дом начинается прямо с этой точки в середине знака. Теперь представь планету между этими двумя отметками. В первом расчёте она уже внутри первого дома, а во втором ещё в двенадцатом.\n\nЕсли ты сравниваешь две карты, посмотри, какая система выбрана в каждой. Так будет понятно, почему в одном разборе одну и ту же планету отнесли к другой сфере жизни.';

export function usefulBriefExplanation(text, question) {
  if (confusesHouseSystemsWithSunrise(text, question)) return false;
  const sentences = text.match(/[^.!?…]+[.!?…]+/gu) ?? [];
  if (sentences.length < 2 || !/[.!?…][»”"]?$/u.test(text)) return false;
  if (!/например|к примеру|если|когда|поэтому|потому что|это (?:значит|означает)|из-за|за сч[её]т|то есть|представь|допустим|«[^»]+»/iu.test(text)) return false;
  const named = subjects.filter(pattern => pattern.test(question));
  if (/транзит/iu.test(question) && (!/движ|сегодня|текущ|выбран|сейчас|интересующ|на\s+дату|в\s+тот\s+день/iu.test(text)
      || /фиксир|всю\s+жизнь|не\s+(?:из)?меня|неподвиж|раз\s+и\s+навсегда/iu.test(text))) return false;
  if (named.length) return named.every(pattern => pattern.test(text));
  const answerTokens = new Set(tokenize(text));
  return tokenize(question).some(word => word.length >= 4
    && !/^(?:влия|распозна|объясн|подроб|расскаж|помог|может|вопрос|уточн|сегодн|карт|знач)/u.test(word) && answerTokens.has(word));
}

const conflict = /ссор|ссорим|конфликт|ругаем|спорим/iu;
const unsafeConflict = /насили|побо[иия]|бь[её]т|ударил|угрожа|изби|шантаж|преследу/iu;
const personalPoints = [
  [/лун/iu, 'moon'],
  [/меркур/iu, 'mercury', 'тебе объясняют новую задачу на ходу. Что помогает ухватить главное — задать вопрос вслух, увидеть схему или записать шаги своими словами?', 'Ответ проще заметить в одной недавней беседе. В какой момент стало понятно, что делать дальше?'],
  [/солнц/iu, 'sun', 'в одном проекте ты берёшься за трудную задачу по собственной инициативе, а другую откладываешь даже со свободным вечером. Вспомни, что в первом деле тебе было по-настоящему интересно.', 'Эту разницу стоит учитывать, когда выбираешь, за что браться дальше.'],
  [/венер/iu, 'venus', 'друг устраивает шумный праздник, а тебе особенно дорог момент, когда вы вдвоём остаётесь на кухне поговорить. По одной такой детали бывает легче понять, от чего у тебя появляется чувство близости.', 'Вспомни жест, который недавно тебя порадовал. Что именно сделало его приятным?'],
  [/марс/iu, 'mars', 'в команде назрел спор, и ты решаешь, стоит ли высказаться сразу или взять паузу и вернуться с конкретным предложением. Вспомни случай, когда выбранный тобой способ действительно помог.', 'По какому признаку стало понятно, что пора действовать? Эту деталь полезно заметить заранее в следующий раз.'],
];

export function developedDetail(question, chart, fallback) {
  if (comparesHouseBoundaries(question)) return houseBoundaries;
  // Only interpret the actual topic. A request to compare multiple concepts,
  // calculate dates or discuss someone else's chart needs its own evidence.
  if (isGeneralAstrologyQuestion(question)) {
    const transit = /транзит/iu.test(question);
    const aspect = /аспект/iu.test(question);
    const named = aspectNames.filter(([term]) => term.test(question));
    if (/возвращени|прогресс|дирекц|соляр|синастри|релокац|орбис|ретроград|\d|когда\s+(?:будет|начн|законч)/iu.test(question) || (transit && (aspect || named.length)) || named.length > 1) return null;
    if (transit && /лун|солнц|меркур|венер|марс|юпитер|сатурн|уран|нептун|плутон|дом[аеу]/iu.test(question)) return null;
    if (transit) {
      return 'При разборе транзита берут положение планеты в интересующий тебя день и сравнивают с картой рождения. Так можно выбрать тему для наблюдения и посмотреть, отзывается ли она в обычной жизни.\n\nК примеру, ты хочешь разобраться, почему на этой неделе острее реагируешь на перемены в планах. Можно вспомнить конкретный разговор, записать, что тебя задело, и сверить это с разбором на ту дату. Иногда выясняется, что дело было в усталости или в самой договорённости. Такой подробности одна схема не покажет.';
    }
    if (aspect || named.length) {
      const [, name, degrees] = named[0] ?? aspectNames[2];
      const scene = name === 'квадратура'
        ? 'К примеру, на встрече человеку одновременно хочется отстоять свою идею и сохранить хорошие отношения с командой. Если перебить коллегу, разговор может стать напряжённым. А можно сначала спросить, что его смущает, и затем объяснить своё предложение. Так две важные задачи получают место в одном разговоре.'
        : name === 'тригон' ? 'К примеру, кому-то легко и придумывать истории, и рассказывать их вслух. На встрече с друзьями один навык сам собой поддерживает другой. При толковании тригона ищут именно такую связь — в чём две стороны жизни удачно дополняют друг друга?'
        : 'К примеру, при разборе общения смотрят, какие две темы связаны. Один человек сначала замечает настроение собеседника и только потом подбирает слова. Важно, как это выглядит в конкретном разговоре.';
      return `Аспект — это угол между двумя точками карты, если отсчитывать расстояние по зодиакальному кругу. По нему в астрологии разбирают, как темы двух планет сочетаются в одной ситуации.\n\n${scene}\n\nУ угла в ${degrees}° есть своё название — ${name}. Чтобы применить этот пример к разбору, посмотри, какие именно планеты связаны и что каждая из них представляет в вопросе.`;
    }
    return null;
  }
  if (chart?.partner || chart?.subject?.kind === 'selected') return null;
  if (isRelationshipQuestion(question) && conflict.test(question) && !unsafeConflict.test(question)) {
    return 'Иногда ссора начинается с мелочи, а задевает то, чего каждый ждал от другого. Один хотел внимания, второй искренне пытался помочь, и оба остались с ощущением, что их не услышали.\n\nК примеру, ты приходишь домой после трудного дня и делишься тем, что случилось. В ответ сразу слышишь совет. В такой момент даже хорошая идея может раздражать — тебе хотелось сначала выговориться. Можно сказать «Дай мне сначала договорить. Потом мне правда будет интересно, что ты думаешь».\n\nВспомни вашу последнюю ссору. В какой момент обычный разговор стал обидным и чего тебе тогда хотелось вместо того, что произошло?';
  }
  if (chatIntent(question) === 'income' && fallback && chart?.calculated) {
    const teaching = /обучен|препода|наставни/iu.test(fallback);
    const scene = teaching
      ? 'знакомые уже несколько раз просили тебя объяснить одну и ту же сложную вещь. Можно выбрать один такой вопрос, подготовить короткий разбор и посмотреть, удалось ли человеку после него справиться самостоятельно.'
      : 'кто-то просит помочь с задачей, которая тебе хорошо знакома. Полезно уточнить, какой результат ему нужен и что именно ты берёшь на себя. Так из общего «я могу помочь» получается понятная работа.';
    const opening = fallback.replace(/^Возможные темы заработка по твоей карте:\s*/u,'По твоей карте для заработка можно рассмотреть ');
    return `${opening}\n\nК примеру, ${scene}\n\nВспомни, с какой просьбой к тебе уже обращались повторно. Это даст живой пример, с которым можно сверить трактовку карты и решить, стоит ли попробовать такой формат заработка.`;
  }
  if (chart?.calculated?.positions) {
    const named = personalPoints.filter(([term]) => term.test(question));
    const point = named.length === 1 ? named[0] : !named.length && isNatalOverview(question) ? personalPoints[2] : null;
    if (!point || !chart.calculated.positions[point[1]] || chart.uncertainPositions?.includes(point[1])) return null;
    if (point[1] === 'moon') return groundedNatalAnswer(chart, question, 'detailed');
    if (!named.length && fallback) return `${fallback}\n\nК примеру, ${point[2]} ${point[3]}`;
    const reading = groundedNatalAnswer(chart, question, 'short');
    return `${reading}\n\nК примеру, ${point[2]}\n\n${point[3]}`;
  }
  return null;
}

// Combine two checked replies only when they make the same opening claim and
// the second illustrates it differently. Never concatenate two definitions.
export function complementaryExamples(first, second) {
  const split = text => text?.replace(/^Привет!\s*/u,'').match(/^(.+?[.!?])\s+(?:К примеру|Например),\s+(.+)$/isu);
  const a = split(first), b = split(second);
  if (!a || !b || a[1].toLowerCase() !== b[1].toLowerCase()) return null;
  const old = new Set(tokenize(a[2])), next = new Set(tokenize(b[2]));
  if ([...next].filter(token => !old.has(token)).length < 5
    || [...next].filter(token => old.has(token)).length > next.size / 2) return null;
  return `${a[1]}\n\nК примеру, ${a[2]}\n\nЕщё один пример — ${b[2]}`;
}
