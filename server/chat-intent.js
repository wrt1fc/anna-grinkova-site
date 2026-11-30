// Conservative shared intent routing. Unknown topics stay with the conversational model.
// Refusals require a positive unrelated task, never merely absence of astrology words.
import {applicationClarification} from './chat-topics.js';
const SERVICE = /фортун|личн\p{L}*\s+кабинет|приложени|подписк|тариф|оплат|(?<!\p{L})вход(?!\p{L})|авторизац|регистрац|код\s+(?:входа|подтверждения)|войти|сайт/iu;
const ASTRO = /(?:моей|мою|моих|своей|свою|своих)\s+(?:натальн\p{L}*\s+)?карт|астролог|гороскоп|натальн|зодиак|асцендент|куспид|управител|планет|таро|карт\p{L}*\s+(?:дня|рождения)|по\s+(?:моей\s+)?карте|прогноз/iu;
const UNRELATED = /отоплен|батаре\p{L}*\s+(?:холод|не\s+гре)|кран|сантехни|чайник|холодильник|стиральн|автомобил|двигател|машин\p{L}*\s+(?:не\s+завод|слом)|интернет|роутер|wi-?fi|python|javascript|(?<!\p{L})код(?!\p{L})|программирован|рецепт|приготовить|переведи|перевод\p{L}*\s+текст|напиши\s+(?:скрипт|программу)|реши\s+(?:задачу|уравнение)/iu;
const WORK = /(?<!\p{L})(?:работ(?:а|ы|е|у|ой|ою|ах|ам|ами|ать|аю|аешь|аем|ают|ал|ала|али)|труд(?:а|е|у|ом)?|трудов\p{L}*)(?!\p{L})|професси|карьер|призвани|предназначени|бизнес|\bmc\b|10\s*дом/iu;
const JOB_TOPIC = /(?<!\p{L})(?:работ[ауые]|работать|карьер\p{L}*|професси\p{L}*|призвани\p{L}*)(?!\p{L})/iu;
const CHART_FRAME = /(?:по|в)\s+(?:(?:моей|его|е[её]|этой|своей|натальной|выбранной)\s+)*карт[еуы]|по\s+(?:моему\s+)?гороскопу|(?:натальн\p{L}*\s+)?карт[аы]\s+(?:говорит|показывает)/iu;
const JOB_FIT = /какая\s+(?:работа|профессия)\s+(?:(?:мне|ему|ей)\s+)?под(?:ходит|ойд[её]т)|как(?:ую|ие)\s+(?:работу|професси\p{L}*)\s+(?:(?:мне|ему|ей)\s+)?(?:выбрать|рассмотреть)|кем\s+(?:мне|ему|ей)\s+работать/iu;

// A career reading concerns the work itself. Specific requests about an MC,
// a prediction or another planet still need their own factual answer.
export function careerReadingKind(question) {
  if (applicationClarification(question)) return null;
  const intent = chatIntent(question);
  if (intent === 'careerChart') return intent;
  if (intent === 'growth' && /что\s+поможет\s+(?:(?:мне|ему|ей)\s+)?расти\s+в\s+профессии/iu.test(question)) return 'growth';
  return intent === 'workfit' && JOB_FIT.test(question) ? 'workfit' : null;
}

// Prepared readings cover short, unqualified questions. A question naming a
// particular job or situation still goes to the model with that information.
export function standardCareerQuestion(question) {
  const original = question.split('\nУточнение: ')[0].trim().replace(/^(?:скажи|подскажи|расскажи)(?:\s+мне)?[,\s]+/iu,'').replace(/[?!.…]+$/u,'').trim();
  return /^(?:работа|карьера|профессия)\s+(?:по|в)\s+(?:(?:моей|его|е[её]|этой|своей|натальной|выбранной)\s+)*карте$/iu.test(original)
    || /^(?:какая\s+(?:работа|профессия)\s+(?:(?:мне|ему|ей)\s+)?под(?:ходит|ойд[её]т)|кем\s+(?:мне|ему|ей)\s+работать|что\s+поможет\s+(?:(?:мне|ему|ей)\s+)?расти\s+в\s+профессии)$/iu.test(original);
}
const MONEY = /деньг|денеж|финанс|доход|зараб|зарплат|богатств|миллион|разбогат|стратеги|(?:2|втор(?:ой|ого))\s*дом/iu;
const MONEY_STYLE = /(?:подход|отношени)\p{L}*\s+к\s+деньгам|какой\s+денежный\s+подход/iu;
const MONEY_CONFIDENCE = /уверенн\p{L}*[^.!?]{0,35}(?:с\s+деньгами|в\s+денежн\p{L}*\s+решени)|(?:с\s+деньгами|в\s+денежн\p{L}*\s+решени\p{L}*)[^.!?]{0,35}уверенн/iu;
const BUDGET = /(?<!\p{L})(?:копить|копл|накоп|сбереж|бюджет|эконом|импульсивн\p{L}*\s+(?:трат|покуп)|трат|расход)|(?:отклад|отлож|сбер[её]г|сберечь|сохран)\p{L}*[^.!?]{0,45}(?:деньг|средств|сумм|зарплат)|(?:деньг|средств|сумм|зарплат)[^.!?]{0,45}(?:отклад|отлож|сбер[её]г|сберечь|сохран)/iu;
const REST = /восстанов|отдох|отдых|устал|выгоран|сил\p{L}*\s+нет|нет\s+сил/iu;
const SUPPORT = /поддерж|тревож|тревог|страшно|боюсь|страх|пережива|успоко/iu;
const GROWTH = /расти|рост|разви|навык|компетенц|следующ\p{L}*\s+шаг|продви|дальше|осво|улучш\p{L}*\s+результат/iu;
const PRACTICAL_PROGRESS = /(?:перейти|переход|браться)\s+к?\s*(?:более\s+)?сложн\p{L}*\s+задач|повыс\p{L}*[^.!?]{0,25}рабоч\p{L}*\s+уровень/iu;

const CAREER_FRAME = /карьер|професси|призвани|предназначени|зараб|доход|навык|компетенц|кем\s+(?:мне\s+)?работать|(?:хочу|могу|мне|начать)\s+работать|работ(?:а|ать)\s+(?:в\s+интернете|программист|с\s+python)|нетворкинг/iu;
export function isClearlyOffTopic(message) {
  if (SERVICE.test(message) || ASTRO.test(message) || CAREER_FRAME.test(message)) return false;
  if (SUPPORT.test(message) && /поддержи(?:\s+(?:меня|нас)|\s*[.!?]*$)|можно\s+поговорить|поговори\s+со\s+мной|успокой\s+меня|справиться\s+с\s+тревог/iu.test(message)) return false;
  if (UNRELATED.test(message)) return true;
  const malfunction = /(?:не\s+работает|перестал[ао]?\s+работать|сломал[ао]?сь|сломался|починить|не\s+включается|не\s+запускается)/iu;
  if (!malfunction.test(message) || /отношени|метод|подход|план|стратеги|сотрудник|коллег|команд|мотивац|чувств|границ|отдых|тревог|воображени/iu.test(message)) return false;
  // A bare "почему не работает?" has no identified unrelated object. Let the
  // ordinary conversation/history resolver clarify it instead of refusing.
  const object = message.replace(malfunction,' ').replace(/(?<!\p{L})(?:почему|как|что|делать|у|меня|мне|это|он|она|оно|ничего|мой|моя|моё|мое)(?!\p{L})/giu,' ');
  return /\p{L}/u.test(object);
}
export function chatIntent(message) {
  const scope=applicationClarification(message);
  if(scope)message=({работе:'работа',отношениях:'отношения',жизни:'жизнь',деньгах:'деньги'}[scope])+' '+String(message).split('\nУточнение: ').at(-1);
  if (SERVICE.test(message)) return 'service';
  if (isClearlyOffTopic(message)) return 'offtopic';
  if (REST.test(message)) return 'rest';
  if (SUPPORT.test(message)) return 'support';
  if (/повышени|повысить\s+(?:в\s+должности|должность)|нов\p{L}*\s+должност/iu.test(message)) return 'promotion';
  if (PRACTICAL_PROGRESS.test(message)) return 'growth';
  if (GROWTH.test(message) && (WORK.test(message) || /професси|навык|компетенц/iu.test(message))) return 'growth';
  if (BUDGET.test(message)) return 'budget';
  if (!/зараб|увелич\p{L}*\s+доход|управител|куспид/iu.test(message)) {
    if (MONEY_CONFIDENCE.test(message)) return 'moneyConfidence';
    if (MONEY_STYLE.test(message)) return 'moneyStyle';
  }
  if (MONEY.test(message)) return 'income';
  if (JOB_TOPIC.test(message) && CHART_FRAME.test(message)
      && !/аспект|управител|куспид|дирекц|транзит|прогресс|прогноз|когда|найду\s+ли|получу\s+ли|(?<!\p{L})дом(?:а|е|ов)?(?!\p{L})|\bMC\b|лун[ауы]|солнц|меркур|венер|марс|юпитер|сатурн|уран|нептун|плутон/iu.test(message)) return 'careerChart';
  if (WORK.test(message)) return 'workfit';
  return 'other';
}
export function requestedStepCount(message) {
  // The previous request describes the topic, not the format of the new turn.
  const parts = message.split('\nУточнение: ');
  const latest = parts.at(-1);
  const keepSteps = /(?:по\s+(?:этим|тем\s+же)\s+(?:шагам|пунктам)|кажд(?:ый|ому)\s+(?:шаг|пункт))/iu.test(latest);
  message = keepSteps ? parts.reverse().join(' ') : latest;
  const m = /(?<!\p{L})([1-5]|один|два|две|три|четыре|пять)\s+(?:(?:конкретн|практическ|небольш|прост|понятн)\p{L}*\s+)?(?:шаг|действи|совет|пункт)/iu.exec(message);
  return m ? ({один:1,два:2,две:2,три:3,четыре:4,пять:5}[m[1].toLowerCase()] ?? Number(m[1])) : null;
}
export function incomeRulerExplanation(message) {
  return chatIntent(message) === 'income' && !requestedStepCount(message);
}
const GUIDANCE = {
 workfit:'Вопрос о выборе занятия и рабочих условий. Начни с того, какие задачи могут быть интересны в обычный рабочий день. Предложи несколько способов это проверить. Если уместны показатели карты, поясни после примера, как они связаны с рабочими задачами. Не своди ответ к списку профессий или управителей 2 дома.',
 careerChart:'Вопрос о профессиональном направлении по конкретной карте. Объясни обычными словами, какие рабочие задачи отражает рассчитанный MC или, когда домов нет, надёжное положение личной планеты. Свяжи положение с реальной рабочей ситуацией. Не заменяй чтение общим упражнением по поиску профессии.',
 growth:'Вопрос о развитии в уже выбранной работе. Обсуди конкретный навык, практику и проверку результата. Не повторяй список профессий или источников заработка. Не предлагай обучение у Анны или курсы вместо ответа. Без карты тоже можно предложить практику навыка и уточнить профессию; карта не обязательна для такого совета.',
 promotion:'Вопрос о повышении в должности: обсуди результаты работы, расширение ответственности и разговор о критериях повышения. Не обещай повышение по карте.',
 budget:'Вопрос о сохранении денег и тратах. Обсуди учёт расходов, паузу перед покупкой или посильное накопление. Доходные направления и список денежных управителей не отвечают на этот вопрос. Методические образы не превращай в финансовые обещания.',
 moneyStyle:'Помоги понять, какой способ обращения с деньгами удобнее человеку. Сравни понятный план и более гибкий подход на бытовом примере. Не подменяй это темой заработка и не приписывай человеку привычки по карте.',
 moneyConfidence:'Помоги чувствовать себя увереннее в повседневных денежных решениях. Дай конкретные шаги: увидеть обязательные расходы, оставить свободную сумму и проверить, удобно ли это. Не подменяй это темой заработка.',
 support:'Сначала поддержи переживание и предложи посильный шаг. Не превращай тревогу о доходе в список профессий и планет. Не обещай, что деньги или здоровье обязательно наладятся.',
 rest:'Вопрос о восстановлении и нагрузке: предложи отдых, границы и уменьшение нагрузки. Не заменяй ответ источниками дохода или карьерным выбором. Не давай диагнозов.',
 service:'Это разрешённый вопрос о Фортуне и приложении. Ответь по известным сведениям сервиса или уточни, на каком шаге возникла проблема. Не отказывай как на постороннюю тему и не подставляй натальную карту.',
};
export function intentGuidance(message) {
 const intent=chatIntent(message), count=requestedStepCount(message);
 return (GUIDANCE[intent] ? '\n'+GUIDANCE[intent] : '') + (count ? `\nЧеловек просит ровно ${count} конкретных шагов. Дай ${count} пронумерованных действий по текущей теме, без списка профессий и обязательного перечисления управителей.` : '');
}
