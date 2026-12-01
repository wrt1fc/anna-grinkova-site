// Shared by routing, grounding and answer checks; everyday wording matters as much as astrology terms.
import { humorDirection } from './chat-style.js';
import {choiceFollowUp} from './career-options.js';
const PARTNER_NOUN = String.raw`(?<!\p{L})(?:партн[её]р(?:а|ша|шу|ка|ку|ы|ов)?|мужчин[ауы]?|женщин[ауы]?|мужик(?:а|и)?|парень|парн(?:[яи]|ей)|девушк[ауи]|мужа?|жен[ау]|супруг[ау]?|спутни(?:ка?|ц[ау])\s+жизни)(?!\p{L})`;
const PARTNER_WORD = new RegExp(PARTNER_NOUN, 'iu');
const NONROMANTIC_ROLE = String.raw`(?:(?:по|для|в|на)\s+(?:(?:совместн|командн)\p{L}*\s+)?(?:бизнес|работ|компан|проект|танц|спорт|игр|должност|ваканси|команд)\p{L}*)`;
const BUSINESS_PARTNER = new RegExp([
  String.raw`(?:делов|бизнес|рабоч|торгов|финансов|инвестицион|танцевальн|спортивн)\p{L}*[-\s]+партн[её]р|муж\s+на\s+час(?!\p{L})`,
  String.raw`(?:${PARTNER_NOUN}|партн[её]р\p{L}*)[^.!?\n]{0,50}\s+${NONROMANTIC_ROLE}`,
  String.raw`${NONROMANTIC_ROLE}[^.!?\n]{0,40}\s+(?:${PARTNER_NOUN}|партн[её]р\p{L}*)`,
].join('|'), 'iu');
// A bare «кто» asks about a person. A named role after it («для работы»,
// «в команду») changes the question and must not start a romantic reading.
const FITS_ME = String.raw`(?:(?:(?:лучше|больше)(?:\s+всего)?|вообще)\s+)?(?:подходит|подойд[её]т|может\s+подойти)`;
const PERSON_FIT = new RegExp(String.raw`^\s*(?:(?:а|и|так|тогда|ну)\s+)?(?:кто|какой\s+(?:тип\s+людей|человек))\s+(?:(?:именно\s+)?мне\s+${FITS_ME}|${FITS_ME}\s+(?:именно\s+)?мне)(?:\s+(?:по\s+(?:(?:моей|натальной)\s+){0,2}карте|по\s+характеру|в\s+(?:любви|отношениях)|для\s+(?:серь[её]зных\s+)?отношений))?[?!.…]*\s*$`, 'iu');
export const isStandalonePersonFit = message => PERSON_FIT.test(String(message).split('\nУточнение: ', 1)[0]);
export const isRelationshipQuestion = message => !BUSINESS_PARTNER.test(message) && (isStandalonePersonFit(message) || PARTNER_WORD.test(message)
  || /отношени|любов|любви|влюб|партн[её]р|замуж|брак|мужчин|женщин|женить|женат|спутник[а-яё]* жизни|вторую половин|близост|довер|ревн|ссор|расстав|развод|одиноч|супруг|свидан|личн[а-яё]* жизн/iu.test(message));
const WHICH_PARTNER = String.raw`(?:какой|какая|какого|какую|какие|каких)`;
const FOR_WHOM = String.raw`(?:мне|ему|ей|нам|моей\s+\p{L}+|моему\s+\p{L}+)`;
const FITS = String.raw`(?:(?:лучше(?:\s+всего)?|стоит|может|могут)\s+)?(?:нуж(?:ен|на|ны)|подойд[её]т|подойти|подход(?:ит|ят)|искать|выбрать)`;
const PARTNER_TYPE = String.raw`(?:тип(?:аж)?\s+)?${PARTNER_NOUN}`;
const PARTNER_PREFERENCE = new RegExp([
  String.raw`${WHICH_PARTNER}\s+(?:${FOR_WHOM}\s+)?${PARTNER_TYPE}\s+(?:${FOR_WHOM}\s+)?${FITS}`,
  String.raw`${WHICH_PARTNER}\s+(?:${FOR_WHOM}\s+)?${FITS}\s+${PARTNER_TYPE}`,
  String.raw`${PARTNER_NOUN}\s+какого\s+(?:характера|склада|типа|темперамента)\s+(?:${FOR_WHOM}\s+)?${FITS}`,
  `(?:каким|какой)\\s+(?:должен|должна)\\s+быть\\s+(?:мой|моя)\\s+${PARTNER_NOUN}`,
  `(?:мой|моя)\\s+идеальн(?:ый|ая)\\s+${PARTNER_NOUN}`,
].join('|'), 'iu');
const PERSON_FOR_RELATIONSHIP = /(?:кого\s+(?:(?:мне|ему|ей)\s+)?(?:искать|выбрать)|кто\s+(?:мне|ему|ей)\s+(?:подходит|подойд[её]т)|како(?:й|го)\s+человек[а]?\s+(?:мне|ему|ей)\s+(?:нужен|подходит|выбрать|искать))\s+(?:для\s+(?:серь[её]зных\s+)?отношений|в\s+(?:любви|отношениях)|в\s+пару)/iu;
export const isPartnerPreferenceQuestion = message => !BUSINESS_PARTNER.test(message)
  && (isStandalonePersonFit(message) || PARTNER_PREFERENCE.test(message) || PERSON_FOR_RELATIONSHIP.test(message));
const PARTNERSHIP_CHOICE = /^\s*(?:(?:а|про|давай\s+про)\s+)?партн[её]рство[.!?…]*\s*$/iu;
const CHART_FOLLOWUP = /^\s*(?:(?:а|и|ну)\s+)?(?:если\s+)?(?:по\s+(?:(?:моей|этой)\s+)?(?:натальной\s+)?карте|что\s+(?:говорит|показывает)\s+(?:моя\s+)?карта|что\s+в\s+(?:(?:моей|его|е[её]|этой)\s+)?карте\s+на\s+это\s+указывает|откуда\s+это\s+видно\s+(?:в|по)\s+(?:моей\s+)?карте)[.!?…]*\s*$/iu;
export const hasPersonalReference = (message) => /(?<!\p{L})(?:я|мне|меня|мной|мо[йяёеюи](?:[а-яё]*)?|мы|нам|нас|наш[а-яё]*|сво[йяюёеих][а-яё]*)(?!\p{L})/iu.test(message);
const LIFE_TOPIC = /сильн[а-яё]* сторон|слаб[а-яё]* сторон|талант|способност|характер|темперамент|самооценк|эмоци|границ|призвани|предназначени|реализ|заниматься|откладыва|прокрастин|уверенн|выгоран|тревож|мотиваци|восстанов|устал|отдых|раздраж|договар|говорить о|желани|выража[а-яё]* забот/iu;
const PLANET_TOPIC = /солнц|лун[а-яё]*|меркури|венер|марс|юпитер|сатурн|уран|нептун|плутон/iu;
// Personal application requires a life topic; addressing a planet definition with
// «мне» alone does not make that definition a reading of the visitor's chart.
export const isPersonalLifeApplication = (message) => hasPersonalReference(message)
  && (isRelationshipQuestion(message) || LIFE_TOPIC.test(message));
export const isPersonalLifeQuestion = (message) => hasPersonalReference(message)
  && (isRelationshipQuestion(message) || LIFE_TOPIC.test(message) || PLANET_TOPIC.test(message)) || isPartnerPreferenceQuestion(message);

// Match the whole message: a named new subject must never inherit an old topic.
// The same predicate skips dependent history turns, preserving the last real
// user question through a chain of clarifications and intervening assistant text.
const DEPENDENT_QUESTION = /^\s*(?:(?:а|и|ну|тогда)\s+)?(?:подробнее|конкретнее|почему\s+(?:это|так)|что\s+(?:это|с\s+этим)\s+(?:значит|делать)|что\s+(?:именно\s+)?(?:сделать|делать)(?:\s+(?:сначала|вначале|в\s+первую\s+очередь))?|с\s+чего\s+начать|как\s+(?:это|с\s+этим)\s+(?:исправить|работать|связано|проявляется(?:\s+в\s+(?:работе|отношениях|жизни|деньгах))?)|можно\s+(?:подробнее|пример)|дай\s+(?:пример|(?:[1-5]|один|два|две|три|четыре|пять)\s+(?:(?:конкретн|практическ|небольш|прост|понятн)\p{L}*\s+)?(?:шаг\p{L}*|действи\p{L}*|пункт\p{L}*))|(?:объясни|скажи)\s+(?:подробнее|проще|попроще|простыми\s+словами))(?:\s+(?:простыми\s+словами|проще|попроще))?[?!.,…]*\s*$/iu;
const APPLICATION_CLARIFICATION=/^\s*(?:а\s+)?как\s+это\s+проявляется\s+в\s+(работе|отношениях|жизни|деньгах)[?!.,…]*\s*$/iu;
export function applicationClarification(question){
 return String(question).split('\nУточнение: ').reverse().map(part=>APPLICATION_CLARIFICATION.exec(part)?.[1]).find(Boolean)??null;
}
export const isSimplificationRequest=message=>/^\s*(?:(?:а|и|ну)\s+)?(?:если\s+)?(?:(?:объясни(?:ть)?|скажи|расскажи|ответь|можно|можешь(?:\s+(?:объяснить|сказать|рассказать|ответить))?)\s+(?:это\s+)?)?(?:(?:только|совсем|чуть|немного|ещ[её])\s+)?(?:проще|попроще|по[-\s]простому|простыми\s+словами|обычными\s+словами|без\s+(?:терминов|сложных\s+слов)|(?:по)?короче|коротко|кратко|в\s+двух\s+словах)(?:\s*,?\s*без\s+(?:планет|знаков|домов|терминов)(?:\s*(?:,|и)\s*(?:планет|знаков|домов|терминов))*)?(?:\s*,?\s*пожалуйста)?[.!?…]*\s*$/iu.test(message);
export const wantsNoAstroTerms=message=>/по[-\s]простому|обычными\s+словами|без\s+(?:астрологическ\p{L}*\s+)?(?:терминов|сложных\s+слов|домов|планет|знаков|названий\s+(?:планет|знаков))|не\s+(?:называй|используй|упоминай)[^.!?]{0,30}(?:термин|названи\p{L}*\s+планет|планет|знак|дома|домов)/iu.test(message);
const ON_AN_EXAMPLE = /^(?:(?:объясни|поясни|покажи|можно|если|можешь(?:\s+(?:объяснить|пояснить|показать))?)\s+(?:это\s+)?)?на\s+(?:(?:простом|конкретном|обычном|бытовом)\s+)?примере(?:\s+(?:разговора|диалога|переписки))?$/iu;
const GIVE_AN_EXAMPLE = /^(?:(?:дай|приведи|покажи|можно|есть|можешь\s+(?:привести|дать|показать))\s+)?(?:(?:ещ[её](?:\s+один)?|другой|такой)\s+)?(?:(?:простой|конкретный|обычный|бытовой)\s+)?пример(?:\s+(?:в\s+(?:диалоге|переписке)|разговора|диалога|переписки))?$/iu;
const MONEY_EXAMPLE_OWNER = /\s+про\s+(его|е[её]|мо[её]|мой)\s+(?:отношение|подход)\s+к\s+деньгам$/iu;
const MONEY_DATIVE = /^(?:(?:какой\s+подход|какое\s+отношение)\s+к\s+деньгам\s+(?:(?:ближе|подходит)\s+(.+)|(.+)\s+(?:ближе|подходит))|как\s+(.+)\s+увереннее\s+обращаться\s+с\s+деньгами)$/iu;
const moneyTopicText = message => message.trim().replace(/^(?:а|и|ну)\s+/iu,'').replace(/[.!?…]+$/u,'').trim();

// An example that explicitly names the subject and the topic can start a new conversation.
export function moneyReadingRequest(message) {
  const text = moneyTopicText(message);
  const named = MONEY_EXAMPLE_OWNER.exec(text);
  const example = Boolean(named && GIVE_AN_EXAMPLE.test(text.slice(0,named.index)));
  const match = !example && MONEY_DATIVE.exec(text);
  if (!example && !match) return null;
  const who = (example ? named[1] : match[1] ?? match[2] ?? match[3]).toLowerCase();
  const id = match && match[3] ? 'money-2' : 'money-0';
  if (/^(?:мне|мой|мо[её])$/u.test(who)) return {id,owner:'visitor',example};
  if (/^(?:ему|его|ей|е[её])$/u.test(who)) return {id,owner:'selected',gender:/^(?:ему|его)$/u.test(who)?'male':'female',example};
  if (/^(?:(?:моему|нашему)\s+)?(?:партн[её]ру|мужу|супругу)$/u.test(who)) return {id,owner:'selected',relation:'partner',gender:'male',example};
  if (/^(?:(?:моей|нашей)\s+)?(?:партн[её]рше|партн[её]рке|жене|супруге)$/u.test(who)) return {id,owner:'selected',relation:'partner',gender:'female',example};
  return null;
}
export function isExampleFollowUp(message) {
  const text = String(message).trim().replace(/^(?:а|и|ну)\s+/iu, '')
    .replace(/(?:\s+из\s+жизни)?(?:\s*,?\s*пожалуйста)?[.!?…]*$/iu, '').trim();
  return ON_AN_EXAMPLE.test(text) || GIVE_AN_EXAMPLE.test(text) || moneyReadingRequest(text)?.example === true;
}
export const requestsConversationExample = message => isExampleFollowUp(message) && /диалог|разговор|переписк/iu.test(message);
export const asksForMeaning=message=>isExampleFollowUp(message)||/^\s*(?:(?:а|и|ну)\s+)?(?:(?:(?:что|ч[еёо])\s+это|это\s+(?:что|ч[еёо]))\s+(?:значит|зачит|хначит|означает)|что\s+имеется\s+в\s+виду|как\s+это\s+понять|объясни(?:\s+это)?|как\s+это\s+выглядит\s+на\s+практике)(?:\s+простыми\s+словами)?[.!?…]*\s*$/iu.test(message);
export const isNatalOverview=message=>/^\s*что\s+(?:самое\s+)?(?:главное|важное)\s+в\s+моей\s+(?:натальной\s+)?карте[.!?…]*\s*$/iu.test(message);
export function asksForStrengths(message) {
  const subject=message.trim().replace(/[.!?…]+$/u,'').trim()
    .replace(/^мне\s+(?:(?:сейчас|очень|немного|так)\s+)*(?:тревожно|неспокойно)(?:\s+из-за\s+[^,.!?\n]{1,60})?\s*[,!.]\s*/iu,'')
    .replace(/^(?:(?:а|и|ну|теперь|тогда)\s*,?\s+)+/iu,'')
    .replace(/\s+по\s+(?:моей\s+)?(?:натальной\s+)?карте$/iu,'');
  return /^(?:(?:какие\s+(?:у\s+меня\s+)?|(?:расскажи\s+)?про\s+)(?:мои\s+)?сильные\s+стороны(?:\s+у\s+меня)?|(?:что\s+)?насч[её]т\s+(?:моих\s+)?сильных\s+сторон|расскажи\s+о\s+(?:моих\s+)?сильных\s+сторонах)$/iu.test(subject);
}
const DETAIL_PREFIX = String.raw`^\s*(?:(?:а|и|ну|тогда)\s+)?(?:(?:расскажи|ответь|объясни|разбери|опиши|можно|можешь(?:\s+(?:рассказать|ответить|объяснить|разобрать))?)\s+)?(?:об\s+этом\s+)?(?:(?:чуть|немного|ещ[её])\s+)?(?:подробн(?:ее|о)|поподробнее|детальнее|разв[её]рнуто)`;
const DETAIL_FOLLOWUP = new RegExp(DETAIL_PREFIX + String.raw`(?:\s+об\s+этом)?(?:\s*,?\s*пожалуйста)?[.!?…]*\s*$`, 'iu');
const DETAIL_NAMED = new RegExp(DETAIL_PREFIX + String.raw`\s+(?:про|о|об|как|почему|что)\s+\p{L}`, 'iu');
export const isElaborationFollowUp=message=>DETAIL_FOLLOWUP.test(message);
export const hasAnsweredTopic=history=>history.at(-1)?.role==='assistant' && history.some(turn=>turn.role==='user');
export function requestsDetailedAnswer(message,history=[]){
 if(hasAnsweredTopic(history)&&/^(?:а\s+)?(?:теперь\s+)?(?:объясни|расскажи|покажи)\s+(?:об\s+этом\s+)?(?:чуть\s+)?подробнее\s+на\s+примере(?!\p{L})/iu.test(message))return true;
 return isElaborationFollowUp(message) ? hasAnsweredTopic(history)
   : DETAIL_NAMED.test(message) || /^\s*(?:расскажи|объясни|разбери|опиши)\s+(?:чуть\s+)?подробн(?:ее|о)\s+\p{L}/iu.test(message);
}
// Separate an explicit delivery instruction from a named question so that
// «Ответь коротко: кто мне подходит?» still routes as the same partner question.
const LENGTH_WORDS = String.raw`(?<style>коротко|кратко|покороче|в\s+двух\s+словах|подробно|подробнее|разв[её]рнуто)`;
const LENGTH_DIRECTIVE = String.raw`(?:(?:ответь|объясни|расскажи|скажи)\s+)?(?:только\s+)?` + LENGTH_WORDS;
const LENGTH_PREFIX = new RegExp('^' + LENGTH_DIRECTIVE + String.raw`(?:\s*[:,—]\s*|\s+(?=(?:кто|что|как(?:ая|ую|ие|их|им(?:и)?|о[йем]|ого|ому)?|почему|где|когда|зачем|чем)\s))(?<topic>\p{L}[\s\S]*)$`, 'iu');
const LENGTH_SUFFIX = new RegExp(String.raw`^(?<topic>[\s\S]+?)[?.!,]\s*` + LENGTH_DIRECTIVE + String.raw`(?:,?\s+пожалуйста)?[?.!…]*$`, 'iu');
function separateLengthInstruction(message) {
 if (isSimplificationRequest(message) || isElaborationFollowUp(message)) return null;
 const standalone=/^\s*(?:(?:а|теперь|скажи|ответь|можно|пожалуйста)\s+)*(?:одним\s+(?:словом|предложением)|одной\s+фразой|в\s+одном\s+предложении)\s*[:,—]?\s+(?<topic>(?:как(?:ой|ая|ие|ую|им|ого|ов)?|кто|что|чем|где|когда|почему|назови|объясни|подскажи|скажи|стоит\s+ли|можно\s+ли)\s+.+)$/iu.exec(message);
 if(standalone)return {message:standalone.groups.topic,length:'short'};
 const longer=/^\s*(?:ответь\s+)?не\s+(?:одним\s+словом|коротко|кратко),?\s+а\s+подробно\s*[:—]\s*(.+)$/iu.exec(message);
 if(longer)return {message:longer[1],length:'detailed'};
 const match = LENGTH_PREFIX.exec(message) ?? LENGTH_SUFFIX.exec(message);
 if (!match) return null;
 return {message:match.groups.topic.trim(), length:/^(?:подроб|разв)/iu.test(match.groups.style) ? 'detailed' : 'short'};
}
export function chatTurnFormat(message, history, preference) {
 const humor = humorDirection(message);
 if (humor) message = humor.message;
 const turn = separateLengthInstruction(message) ?? {
   message,
   length: requestsDetailedAnswer(message,history) ? 'detailed' : isSimplificationRequest(message)||isBriefRevision(message) ? 'short' : preference,
 };
 return humor ? {...turn, tone:humor.tone} : turn;
}
export const isMeaningClarification=message=>isSimplificationRequest(message)||asksForMeaning(message);
const UNSPECIFIED_FIT = /^\s*(?:(?:а|и|тогда)\s+)?что\s+мне\s+(?:подходит|подойд[её]т)[?!.…]*\s*$/iu;
export const isColleagueNegotiation = question=>/^\s*(?:(?:а|и|ну)\s+)?как\s+(?:(?:мне|ему|ей|легче|лучше|проще|научиться)\s+){0,3}(?:договариваться|договориться|находить\s+общий\s+язык)\s+с\s+коллег(?:ами|ой)(?:\s+по\s+(?:(?:моей|его|е[её]|натальной)\s+)*карте)?[.?!…\s]*$/iu.test(question.split('\nУточнение: ')[0]);
const COLLEAGUE_PHRASE = /^\s*(?:(?:а|и|ну)\s+)?(?:как\s+(?:это\s+)?(?:сказать|сформулировать)(?:\s+коллег[ае])?|что\s+сказать\s+коллег[ае]|подскажи\s+формулировку)[?!.…\s]*$/iu;
const OPTION_FOLLOWUP = /^\s*(?:(?:а|и|ну)\s+)?(?:(?:что|какие\s+трудности|какие\s+сложности|чего)\s+[^?!.\n]{0,65}(?:в\s+каждой|в\s+обеих|у\s+каждого|в\s+обоих|в\s+каждом)(?:\s+из\s+этих)?(?:\s+(?:професси\p{L}*|вариант\p{L}*|направлени\p{L}*))?|какой\s+из\s+(?:этих\s+)?(?:вариантов|них)\s+(?:ближе|лучше))[\s?!.…]*$/iu;
export const isBriefRevision=message=>!/(?<!\p{L})не\s+(?:одним|одной|в\s+одн)/iu.test(message)&&/(?<!\p{L})(?:одним\s+словом|одн(?:ой\s+фразой|им\s+предложением)|в\s+одн(?:ой\s+фразе|ом\s+предложении)|(?:два|три)\s+коротких\s+варианта)(?!\p{L})/iu.test(message);
const revisionRequest=message=>/^\s*(?:(?:ну|и|а|теперь|можно|давай|дай|скажи|напиши|сформулируй|ответь|только|прямо|прям|это|один|вариант|ещ[её])\s+)*(?:одной\s+фразой|одним\s+(?:словом|предложением)|потеплее|помягче|покороче|фразу,\s*которую|(?:два|три)\s+коротких\s+варианта|объясни\s+подробнее\s+на\s+примере)(?!\p{L})/iu.test(message);
const dependentQuestion=message=>revisionRequest(message)||COLLEAGUE_PHRASE.test(message)||OPTION_FOLLOWUP.test(message)||DEPENDENT_QUESTION.test(message)||isMeaningClarification(message)||isElaborationFollowUp(message)||CHART_FOLLOWUP.test(message)||UNSPECIFIED_FIT.test(message);
export function repeatedSimplification(answer,message,history=[]){
 if(!isMeaningClarification(message)&&!isElaborationFollowUp(message))return false;
 const previous=[...history].reverse().find(row=>row.role==='assistant'&&typeof row.content==='string');
 const normalized=text=>text.replace(/^\s*Привет[!.,]?\s*/iu,'').replace(/^\s*Главное\s*[—–:-]\s*/iu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 if(!previous)return false;
 const after=normalized(answer),before=normalized(previous.content);
 if(Math.min(after.length,before.length)<=60)return false;
 if(after===before)return true;
 const grams=text=>{const words=text.split(' ');return new Set(words.slice(0,-2).map((_,i)=>words.slice(i,i+3).join(' ')));};
 const a=grams(after),b=grams(before),common=[...a].filter(g=>b.has(g)).length;
 return a.size+b.size>0&&2*common/(a.size+b.size)>=0.9;
}
export function groundingQuestion(message, history = []) {
  message = chatTurnFormat(message, history).message;
  if (moneyReadingRequest(message)?.example) return message;
  const partnership = PARTNERSHIP_CHOICE.test(message);
  if (!dependentQuestion(message) && !partnership && !choiceFollowUp(message)) return message;
  if ((partnership || CHART_FOLLOWUP.test(message)) && !hasAnsweredTopic(history)) return message;
  let topic = null, scoped = null;
  for (const item of history) {
    if(item.role!=='user'||typeof item.content!=='string')continue;
    const question = chatTurnFormat(item.content, []).message;
    if (APPLICATION_CLARIFICATION.test(question)) scoped = question;
    else if (PARTNERSHIP_CHOICE.test(question) && topic && isPartnerPreferenceQuestion(topic) && !APPLICATION_CLARIFICATION.test(scoped)) scoped = question;
    else if (moneyReadingRequest(question)?.example || !dependentQuestion(question) && !(topic&&choiceFollowUp(question,topic))) { topic = question; scoped = null; }
  }
  if (!topic || (!dependentQuestion(message)&&!partnership&&!choiceFollowUp(message,topic)) || COLLEAGUE_PHRASE.test(message) && !isColleagueNegotiation(topic) || partnership && (!isPartnerPreferenceQuestion(topic) || APPLICATION_CLARIFICATION.test(scoped))) return message;
  const retainScope = scoped && !partnership && !APPLICATION_CLARIFICATION.test(message);
  return [topic, ...(retainScope ? [scoped] : []), message].join('\nУточнение: ');
}

// Only the most recent complete user topic can turn a terse reply into a partner reading.
export function partnerReadingTurn(message, history = []) {
  if (isPartnerPreferenceQuestion(message)) {
    if (isStandalonePersonFit(message) && hasAnsweredTopic(history)) {
      const i = history.findLastIndex(item => item.role === 'user');
      const previous = groundingQuestion(history[i].content, history.slice(0,i));
      if (isStandalonePersonFit(previous) && !applicationClarification(previous)) return 'partnership';
    }
    return 'portrait';
  }
  const turn = PARTNERSHIP_CHOICE.test(message) ? 'partnership' : CHART_FOLLOWUP.test(message) ? 'chart' : null;
  if (!turn) return null;
  const grounded = groundingQuestion(message, history);
  return grounded !== message && !applicationClarification(grounded) && isPartnerPreferenceQuestion(grounded.split('\nУточнение: ')[0]) ? turn : null;
}

// Explicit own-sign requests stand alone, including corrections of an earlier topic.
export function personalSolarSignQuestion(message) {
  const text = String(message);
  if(applicationClarification(text))return false;
  if (/асцендент|лунн\p{L}*\s+знак|знак\p{L}*\s+Лун/iu.test(text)) return false;
  return /кто\s+я\s+по\s+гороскопу|под\s+каким\s+знаком\s+я\s+родил|(?:^|[.!?]\s*(?:а\s+)?(?:кстати,\s*)?)какого\s+я\s+знака[.?!…\s]*$/iu.test(text)
    || /(?:знак\p{L}*\s+зодиак\p{L}*|солнечн\p{L}*\s+знак|знак\p{L}*\s+Солнц)/iu.test(text)
      && (hasPersonalReference(text) || /я\s+спрашиваю|назови\s+(?:только\s+)?(?:его|знак)/iu.test(text));
}
