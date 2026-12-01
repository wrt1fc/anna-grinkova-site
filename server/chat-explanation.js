import {careerOptions,personalChoiceKind} from './career-options.js';
import {comparativeReading} from './choice-reading.js';
import {introduceExample} from './chat-example-intro.js';
import {isColleagueNegotiation, isElaborationFollowUp, isExampleFollowUp, isMeaningClarification, wantsNoAstroTerms} from './chat-topics.js';
import style from '../config/chat-explanation.json' with {type:'json'};
import {POINT_NAMES} from './astro-chart.js';
import {careerReadingKind,chatIntent, incomeRulerExplanation, intentGuidance, requestedStepCount} from './chat-intent.js';
import {careerReading, careerComparisonAnswer} from './career-reading.js';
import {asksAboutMoney,elementOf,houseMentions,SIGN_PREPOSITIONAL} from './anna-method.js';
import {assertedNatalText,namedChartPoints} from './chart-answer-check.js';

const PLANET_FORMS = {sun:'Солнц',moon:'Лун',mercury:'Меркур',venus:'Венер',mars:'Марс',jupiter:'Юпитер',saturn:'Сатурн',uranus:'Уран',neptune:'Нептун',pluto:'Плутон'};
const PLANET = `(?:${Object.values(PLANET_FORMS).join('|')})\\p{L}*`;
const HOUSE_WORDS = {первом:1,втором:2,третьем:3,четвертом:4,четвёртом:4,пятом:5,шестом:6,седьмом:7,восьмом:8,девятом:9,десятом:10,одиннадцатом:11,двенадцатом:12};

function rulerPlacements(answer) {
  const claims = [];
  for (const clause of assertedNatalText(answer).split(/[.!?;\n]/u)) {
    if (/транзит|дирекц|прогресс/iu.test(clause)) continue;
    const names = [...clause.matchAll(new RegExp(PLANET,'giu'))];
    // Only an explicit shared predicate may bind a house to both planets.
    const shared = names.length === 2 && /^\s+и\s+$/iu.test(clause.slice(names[0].index+names[0][0].length,names[1].index))
      && new RegExp(`^\\s*[,—–-]?\\s*оба\\s+(?:стоят|находятся|расположены)\\s+(?:в|во)\\s+(\\d{1,2}|${Object.keys(HOUSE_WORDS).join('|')})\\s+доме\\s*$`,'iu').exec(clause.slice(names[1].index+names[1][0].length));
    if(shared){for(const name of names)claims.push({planet:Object.keys(PLANET_FORMS).find(key=>name[0].toLowerCase().startsWith(PLANET_FORMS[key].toLowerCase())),house:HOUSE_WORDS[shared[1].toLowerCase()]??Number(shared[1])});}
    for (let i = 0; i < names.length; i++) {
      const name = names[i];
      // Never borrow a house from the next planet in the same sentence.
      const tail = clause.slice(name.index + name[0].length, names[i + 1]?.index);
      const houses = [...tail.matchAll(/(?:в|во)\s+(\d{1,2}(?:-?(?:м|ом))?|первом|втором|третьем|четв[её]ртом|пятом|шестом|седьмом|восьмом|девятом|десятом|одиннадцатом|двенадцатом)\s+доме/giu)];
      const planet = Object.keys(PLANET_FORMS).find(key => name[0].toLowerCase().startsWith(PLANET_FORMS[key].toLowerCase()));
      for (const house of houses) {
        if (/(?:^|\s)не\s*$/iu.test(tail.slice(0,house.index))) continue;
        claims.push({planet, house:HOUSE_WORDS[house[1].toLowerCase()] ?? parseInt(house[1],10)});
      }
    }
  }
  return claims;
}

function moneyRulers(chart, message) {
  if (!chart?.money || chart.partner || !asksAboutMoney(message)) return [];
  return chart.calculated?.houseRulers?.find(item => item.house === 2)?.rulers ?? [];
}

// Explaining an element-based strategy is a separate topic from locating income rulers.
const strategyExplanation = message => !/управител/iu.test(message) && (/стихи/iu.test(message)
  || /что\s+(?:это\s+)?(?:такое|значит|означает)[^.!?]{0,45}стратеги|объясни[^.!?]{0,35}(?:смысл|название)[^.!?]{0,30}стратеги|объясни[^.!?]{0,25}стратеги[^.!?]{0,25}[«“"]/iu.test(message));

// Subject house, rather than the house of a planet just named in a placement.
const lastTopicHouse = text => [...text.matchAll(/(?:у|для|про)\s+(\d{1,2})(?:-?(?:го|й|м|х))?\s+дом/giu)].at(-1)?.[1];

export function explanationGuidance(message, chart, mode) {
  if (mode === 'tarot') return '';
  const rulers = moneyRulers(chart, message);
  const strategy = strategyExplanation(message);
  const facts = strategy || !incomeRulerExplanation(message) ? '' : rulers.map(r => `${POINT_NAMES[r.planet]} стоит в ${r.house} доме`).join('; ');
  return '\n' + style.instructions.filter((_,i) => i !== 1 || incomeRulerExplanation(message)).join(' ') + intentGuidance(message) + (facts ? `\nПроверенные управители денежного дома для этого ответа: ${facts}.` : '')
    + (strategy ? '\nТекущий вопрос о названии стратегии или стихиях: объясни именно это по материалам. Требование перечислить управителей денежного дома к такому ответу не относится.' : '');
}

export function wrongMoneyRulerClaim(answer, chart, message) {
  const rulers = moneyRulers(chart, message);
  if (!rulers.length) return false;
  const asserted = assertedNatalText(answer);
  if (rulers.length === 1) {
    const extraRuler = /(?:(?:друг(?:ой|ие)|втор(?:ой|ые)|ещ[её]\s+один)\s+управител|(?:два|двое|несколько)\s+управител|один\s+из\s+управител)\p{L}*(?:\s+(\d{1,2})(?:-?го)?\s+дома)?/giu;
    for (const claim of asserted.matchAll(extraRuler)) {
      const context = lastTopicHouse(asserted.slice(0,claim.index));
      if (!claim[1] && context && Number(context) !== 2 && !/денежного\s+дома/iu.test(asserted.slice(claim.index,claim.index+90).split(/[.!?]/u)[0])) continue;
      if (!claim[1] || Number(claim[1]) === 2) return true;
    }
  }
  // Also catches repeating the sole ruler in a second, contradictory house.
  if (rulerPlacements(asserted).some(claim => rulers.some(r => r.planet === claim.planet) && !rulers.some(r => r.planet === claim.planet && r.house === claim.house))) return true;
  for (const m of asserted.matchAll(new RegExp(`управител\\p{L}*(?:\\s+денежного\\s+дома)?\\s*[—–:,-]?\\s*(${PLANET})`,'giu'))) {
    const before = asserted.slice(0,m.index);
    const explicitMoney = /управител\p{L}*\s+денежного\s+дома/iu.test(m[0]);
    const lastHouse = lastTopicHouse(before);
    if (!explicitMoney && lastHouse && Number(lastHouse) !== 2) continue;
    if (!rulers.some(r => new RegExp(`^${PLANET_FORMS[r.planet]}`,'iu').test(m[1]))) return true;
  }
  return false;
}

// Completeness of an explanation, separate from factual correctness and model quality metrics.
export function incompleteMoneyExplanation(answer, chart, message, length) {
  const requested=/управител/iu.test(message)?houseMentions(message):[];
  if(requested.length>1&&!chart?.partner&&chart?.calculated?.houseRulers){
    const asserted=assertedNatalText(answer);
    const roles=[...asserted.matchAll(/управител\p{L}*\s+(?:\d{1,2}(?:-?(?:го|й))?|(?:перв|втор|трет|четв|пят|шест|седьм|восьм|девят|десят|одиннадцат|двенадцат)\p{L}*|денежного|финансового)\s+дома|(?:^|[.!?;\n])\s*\d{1,2}(?:-?(?:й|го))?\s+дом(?:а)?(?:\s*\([^()\n]*\))?\s*[:—–]/giu)];
    const membershipOnly=/назови|перечисли/iu.test(message)&&!/где|положени|стоят|стоит|наход|располож|в\s+каком/iu.test(message);
    return requested.some(h=>{
      const fragments=roles.flatMap((role,i)=>(houseMentions(role[0])[0]??(/денежного|финансового/iu.test(role[0])?2:null))===h?[asserted.slice(role.index,roles[i+1]?.index)]:[]);
      const placements=fragments.flatMap(rulerPlacements),names=fragments.flatMap(namedChartPoints);
        const expected=chart.calculated.houseRulers.find(row=>row.house===h)?.rulers;
        if(fragments.some(fragment=>/^\s*\d{1,2}(?:-?(?:й|го))?\s+дом/iu.test(fragment))&&expected&&names.some(name=>!expected.some(r=>r.planet===name)))return true;
      return chart.calculated.houseRulers.find(row=>row.house===h)?.rulers.some(r=>membershipOnly?!names.includes(r.planet):!placements.some(p=>p.planet===r.planet&&p.house===r.house));
    });
  }
  if (strategyExplanation(message) || !incomeRulerExplanation(message)) return false;
  const rulers = moneyRulers(chart, message);
  if (rulers.length < 2) return false;
  // Bind each name to its own house in the same clause. A stray mention of the Sun's
  // character elsewhere must not count as explaining its role in the money question.
  const placements = rulerPlacements(answer);
  const mentioned = rulers.filter(r => placements.some(p => p.planet === r.planet && p.house === r.house));
  if (length === 'short') return mentioned.length === 0 || (mentioned.length < rulers.length && !/один из|одна из|несколько управител/iu.test(answer));
  return mentioned.length < rulers.length;
}

export function calculatedMoneyExplanation(chart, message, length) {
  const requested=/управител/iu.test(message)?houseMentions(message):[];
  if(requested.length>1&&chart?.calculated?.houseRulers){
    if(length==='short')return requested.map(h=>`${h} дом: ${(chart.calculated.houseRulers.find(row=>row.house===h)?.rulers??[]).map(r=>`${POINT_NAMES[r.planet]} в ${r.house} доме`).join(', ')}.`).join(' ');
    return requested.flatMap(h=>(chart.calculated.houseRulers.find(row=>row.house===h)?.rulers??[]).map((r,i,rs)=>`${rs.length===1?'Управитель':i===0?'Один из управителей':'Другой управитель'} ${h}-го дома — ${POINT_NAMES[r.planet]}, в ${r.house}-м доме.`)).join(' ');
  }
  const rulers = moneyRulers(chart, message);
  const topics = [...new Set(rulers.map(r => style.moneyTopics[r.house]).filter(Boolean))];
  const facts = rulers.map((r,i) => `${rulers.length === 1 ? 'Управитель денежного дома' : i === 0 ? 'Один из управителей денежного дома' : 'Другой управитель'} — ${POINT_NAMES[r.planet]} — стоит в ${r.house} доме.`);
  const intro = topics.length ? `Возможные темы заработка по твоей карте: ${topics.join('; ')}.` : 'Разберём показатели денежного дома твоей карты.';
  return `${intro} ${facts.slice(0,length === 'short' ? 1 : undefined).join(' ')}`;
}

// A fallback for a practical life question must address the requested action, not
// substitute another chart topic. These are reversible reflection exercises;
// they do not infer personality, outcomes or a diagnosis from an unknown chart.
const DETAILED_PRACTICAL = {
  workfit: [
    'Допустим, в одном деле тебе нравится разложить сложное по полочкам, а в другом хочется общаться и быстро видеть результат. Это разные подсказки. Первое можно проверить на задаче, где нужно собрать сведения и объяснить их кому-то. Второе — в небольшом проекте, где важно общаться и договариваться.',
    'Затем представь обычный вторник на такой работе. Сколько времени там уходит на разговоры, сколько на дела, которые можно спокойно делать в одиночку? Попробуй одну задачу в реальных условиях. После неё проще понять, хочется ли тебе снова за это взяться и что именно понравилось.',
  ],
  moneyStyle: [
    'Представь обычную неделю с покупками. Если тебя успокаивает заранее знать, сколько есть на еду, дорогу и развлечения, попробуй разложить сумму по этим категориям. Если подробный план быстро надоедает, можно оставить общий недельный лимит и решать по обстоятельствам.',
    'На следующей неделе попробуй другой вариант. Сравни не только суммы, но и ощущения: где было меньше сомнений перед покупками, где легче было остановиться и каким способом хочется пользоваться дальше.',
  ],
  moneyConfidence: [
    'Возьми ближайшую неделю. Сначала выпиши платежи, у которых есть конкретный срок. Потом посмотри, что остаётся после них. Даже если остаток небольшой, ты будешь знать, какую сумму можно распределять между обычными покупками и тем, что хочется отложить.',
    'Если возникает незапланированная покупка, проверь, как она изменит остаток до следующего поступления. А в конце недели сравни ожидания с тем, что вышло. Так постепенно станет понятнее, какие расходы повторяются и где можно оставить себе больше свободы.',
  ],
};

export function practicalIntentAnswer(chart, message, length, illustration='') {
  const intent = chatIntent(message);
  const career = careerReadingKind(message);
  if (career) {
    const reading = careerReading(chart, message, length, career, illustration);
    if (reading) return reading;
    if (career === 'careerChart') return 'Чтобы посмотреть работу по натальной карте, добавь дату и город рождения в профиле. Если известно время, укажи и его — тогда можно будет посмотреть профессиональное направление подробнее.';
  }
  const actions = {
    growth:['Выбери навык, который поможет справляться с более сложными задачами.', 'Попробуй применить его на небольшой рабочей задаче.', 'Попроси коллегу посмотреть, что получилось, и подсказать, что улучшить.', 'Запиши, что получилось и что пока вызывает трудности.', 'Через неделю проверь результат и скорректируй план.'],
    promotion:['Собери примеры задач, в которых твой вклад дал понятный результат.', 'Обсуди с руководителем критерии следующей должности и ожидания от неё.', 'Договорись об одной новой зоне ответственности и сроке обсуждения результата.', 'Запиши договорённости, чтобы свериться с ними позже.', 'Сравни полученный результат с согласованными критериями.'],
    budget:['Запиши последние покупки. Какие из них были неожиданными?', 'Если хочется купить что-то необязательное, дай себе время подумать.', 'Когда обязательные счета оплачены, попробуй отложить небольшую сумму.', 'Отдельно отметь обстоятельства, после которых возникает желание купить что-то импульсивно.', 'Через неделю сравни записи и измени одно правило, которое оказалось неудобным.'],
    moneyStyle:['Одну неделю заранее распредели деньги на еду, дорогу и развлечения.', 'На следующей неделе оставь один общий лимит и решай по ходу, на что его потратить.', 'Сравни, с каким вариантом спокойнее и проще жить.', 'Оставь только те правила, которыми получается пользоваться.', 'Пересмотри их, если расходы изменятся.'],
    moneyConfidence:['Выпиши ближайшие обязательные платежи и их даты.', 'Посмотри, сколько остаётся до следующего поступления, и выбери удобную сумму на неделю.', 'Раз в неделю сверяйся с этой суммой. Если план не сработал, поправь его под реальные расходы.', 'Крупную необязательную покупку отложи до завтра.', 'Оставь заметку о том, что помогло принять решение спокойнее.'],
    support:['Назови конкретно, что тревожит сейчас, и отдели известные факты от опасений.', 'Выбери одно посильное действие в той части ситуации, на которую можешь повлиять.', 'Поговори с человеком, которому доверяешь, и попроси о конкретной поддержке.', 'Отложи необязательное решение, если сейчас трудно сосредоточиться.', 'Проверь позже, стало ли легче и нужна ли дополнительная помощь.'],
    rest:['Выдели время после работы, когда не нужно отвечать на рабочие сообщения.', 'Убери одну необязательную задачу и выбери спокойное занятие, которое тебе подходит.', 'Проверь, какая нагрузка повторяется, и обсуди возможность её уменьшить.', 'Запиши, после каких занятий появляется больше сил.', 'Через несколько дней оцени нагрузку и оставь подходящий тебе ритм отдыха.'],
    workfit:['Вспомни пару дел, в которые легко включаешься. Что именно нравится: объяснять, придумывать, разбираться в деталях или общаться?', 'Посмотри, в каких занятиях такие задачи встречаются каждый день. Заодно сравни, что тебе удобнее: спокойный ритм, много общения или свобода в организации работы.', 'Попробуй маленькую задачу из одной такой сферы. После неё спроси себя, хочется ли сделать что-то похожее ещё раз.', 'Узнай у человека из этой сферы, как проходит его обычный рабочий день.', 'Сопоставь впечатления от практики со своими ожиданиями.'],
    income:['Выбери одно направление из рассчитанных денежных показателей и сопоставь его со своим опытом.', 'Проверь на небольшой задаче, какие навыки для него уже есть, а какие требуют практики.', 'Оцени затраты времени и доступные ресурсы перед следующим шагом.', 'Собери обратную связь от тех, кому может быть полезна твоя работа.', 'Сравни результат с затратами и реши, стоит ли продолжать.'],
  };
  if (intent === 'service') return 'В Фортуне есть личный кабинет, натальная карта, прогнозы и подписка. Напиши, на каком шаге возникает проблема и какой текст ошибки ты видишь. Не присылай пароль или код входа.';
  if (!actions[intent]) return null;
  const count = requestedStepCount(message) ?? (length === 'short' ? 1 : 3);
  let intro = {growth:'Вспомни, какая задача на работе пока даётся тяжело. С неё и можно начать.',promotion:'Перед разговором о повышении вспомни, что у тебя уже хорошо получается на работе.',budget:'Если деньги к концу месяца расходятся незаметно, посмотри, на что они уходят. Для начала хватит нескольких дней.',support:'Тревога может мешать увидеть ближайший посильный шаг. Не нужно решать всё сразу.',rest:'Если после работы не остаётся сил, попробуй освободить хотя бы один вечер.',workfit:'Сначала стоит разобраться, какие задачи тебе интересно делать даже в обычный рабочий день.',income:'Подумай, за какую знакомую тебе работу люди уже могли бы заплатить.',
    moneyStyle:'Тебе может быть спокойнее с чётким планом или удобнее с гибким лимитом. Попробуй оба варианта на обычных покупках.',
    moneyConfidence:'Начни с того, что сделает ближайшую неделю предсказуемее. Тогда решать, на что тратить деньги, будет проще.'}[intent];
  if (intent === 'income') {
    const topics = [...new Set(moneyRulers(chart,message).map(r => style.moneyTopics[r.house]).filter(Boolean))];
    if (topics.length) intro = `В рассчитанных денежных показателях выделены ${topics.join('; ')}. Это возможные темы для проверки, а не обещание дохода.`;
  }
  if (length === 'detailed' && !requestedStepCount(message) && DETAILED_PRACTICAL[intent]) {
    const sections = DETAILED_PRACTICAL[intent];
    const mc = chart?.calculated?.angles?.mc;
    const sign = SIGN_PREPOSITIONAL[mc?.sign];
    const careerNote = intent==='workfit' && sign
      ? `\n\nЕсли хочется подключить карту, в твоём расчёте MC в ${sign}. MC — середина неба, точка, которую в астрологии связывают с профессиональными целями. Она помогает сформулировать тему для размышления. Как выглядит сама работа, лучше проверять по задачам, которые тебя в ней ждут.`
      : '';
    return [intro,...sections].join('\n\n') + careerNote;
  }
  if (length === 'short' && requestedStepCount(message)) {
    const compact = {
      growth:['Выбери один рабочий навык.', 'Проверь его на небольшой задаче.', 'Запроси обратную связь.', 'Запиши, что удалось.', 'Скорректируй план через неделю.'],
      promotion:['Собери примеры своих результатов.', 'Уточни критерии повышения.', 'Обсуди новую ответственность.', 'Запиши договорённости.', 'Сверь результаты с критериями.'],
      budget:['Запиши последние расходы.', 'Сделай паузу перед покупкой.', 'Отложи небольшую сумму, если есть возможность.', 'Отметь поводы импульсивных покупок.', 'Пересмотри одно правило через неделю.'],
      moneyStyle:['Попробуй план на неделю.', 'Сравни с общим лимитом.', 'Отметь, где спокойнее.', 'Оставь удобные правила.', 'Сверься через неделю.'],
      moneyConfidence:['Запиши ближайшие счета.', 'Посчитай остаток.', 'Выбери сумму на неделю.', 'Дай себе день на крупную покупку.', 'Сверься с расходами.'],
      support:['Назови, что сейчас тревожит.', 'Отдели факты от опасений.', 'Выбери посильное действие.', 'Попроси поддержки у близкого.', 'Проверь, нужна ли ещё помощь.'],
      rest:['Отключи рабочие уведомления на время отдыха.', 'Убери необязательную задачу.', 'Выбери спокойное занятие.', 'Обсуди уменьшение нагрузки.', 'Отметь, что помогло восстановиться.'],
      workfit:['Запиши интересные тебе задачи.', 'Сравни условия двух занятий.', 'Попробуй небольшую рабочую задачу.', 'Узнай об обычном дне в этой сфере.', 'Сравни опыт со своими ожиданиями.'],
      income:['Выбери направление по своему опыту.', 'Проверь нужный навык на практике.', 'Оцени затраты времени.', 'Собери обратную связь.', 'Сравни результат с затратами.'],
    };
    return compact[intent].slice(0,count).map((text,i) => `${i+1}. ${text}`).join('\n');
  }
  const steps = actions[intent].slice(0,count).map((text,i) => `${i+1}. ${text}`).join('\n');
  const detail = length === 'detailed' ? '\nЭто практический способ исследовать ситуацию: записывай наблюдения и опирайся на реальные результаты. Личная карта может дать тему для размышления, но не определяет решение за тебя. Если какой-то шаг сейчас слишком труден, уменьши его объём до посильного и затем проверь свои ощущения.' : '';
  return `${intro}\n${steps}${detail}`;
}

export function intentAnswerProblem(answer, message, {checkCount=true}={}) {
  const intent=chatIntent(message), count=requestedStepCount(message);
  if (['moneyStyle','moneyConfidence'].includes(intent)
      && answer.split(/[.!?;:\n]/u).some(clause=>/темы\s+заработка|источник\p{L}*\s+дохода|зарабатывать\s+можно|управител|куспид/iu.test(clause)
        && !/не\s+(?:нуж\p{L}*|надо|стоит|будем)\s+(?:перечисл\p{L}*|назыв\p{L}*|обсужд\p{L}*|искать|вычисля\p{L}*)/iu.test(clause))) return true;
  if (['growth','promotion','budget','moneyStyle','moneyConfidence','support','rest','workfit','income'].includes(intent)
      && answer.split(/[.!?\n]/u).some(sentence=>/Анн\p{L}*\s+Гриньков|Институт\p{L}*\s+прогрессивн\p{L}*\s+психологи/iu.test(sentence)
        && /обучени|курс|изуч|углубл/iu.test(sentence)
        && !/не\s+(?:нуж|надо|обязател|предлага|совету|рекоменд|требуется|является\s+(?:условием|обязательн|необходим))/iu.test(sentence))
      && !/Анн\p{L}*\s+Гриньков|Институт|курс\p{L}*\s+Анн/iu.test(message)) return true;
  if (intent==='growth'
      && /(?:нужн\p{L}*|нужна|нужны|необходим\p{L}*)[^.!?]{0,35}(?:карт|данные\s+рождения)/iu.test(answer)
      && !/выбери|проверь|попроси|запиши|потренируй|возьми|попробуй/iu.test(answer)) return true;
  if (intent === 'growth' && /какие\s+задачи\s+(?:тебе\s+)?интересно\s+делать|выбрать\s+профессию/iu.test(answer)
      && !/обратн\p{L}*\s+связ|навык|более сложн|зон\p{L}*\s+ответственности/iu.test(answer)) return true;
  if (checkCount && count && ['workfit','income','growth','promotion','budget','moneyStyle','moneyConfidence','support','rest'].includes(intent) && (answer.replace(/^Привет!\s*/u,'').match(/(?:^|\n)\s*\d+[.)]\s+/gu) ?? []).length !== count) return true;
  if(intent==='budget'&&!/работ|заработ|источник\p{L}*\s+доход/iu.test(message)){
    const text=answer.replace(/«[^»]*»|“[^”]*”|"[^"\n]*"/gu,' ');
    for (const advice of text.matchAll(/(?<!\p{L})(?:отложи\p{L}*|откладыва\p{L}*)[^.!?;]{0,70}не\s+жалко\s+потерять/giu)) {
      const before = text.slice(0, advice.index);
      if (!/(?<!\p{L})(?:не\s+(?:стоит|нужно|надо|следует)\s+|не\s+)$/iu.test(before)) return true;
    }
    const jobSearch=/(?<!\p{L})(?:найди|найти|ищи|искать|смени|сменить)\s+(?:(?:себе|новую|другую|ещё|одну|дополнительную)\s+){0,3}(?:работу|подработку)(?!\p{L})/giu;
    for(const m of text.matchAll(jobSearch)){
      const before=text.slice(0,m.index).split(/[.!?;\n]/u).at(-1);
      if(!/(?<!\p{L})(?:не|нельзя|необязательно|если|неверно)(?!\p{L})/iu.test(before))return true;
    }
  }
  // A list of income sources is not an answer about progress or spending.
  // Merely repeating «рост»/«навыки» beside that list does not address the task.
  const incomeSubstitution = /возможные\s+темы\s+заработка|(?:доход|деньги|заработок)[^.!?;]{0,25}(?:связан|приход|ид[её]т|идут|возмож)|управител\p{L}*\s+(?:денежного|2(?:-?го)?|второго)\s+дом/iu.test(answer);
  const relevant = {
    growth:/выб(?:ери|рать)[^.!?]{0,35}(?:навык|задач|проект|критери)|проверь|проверить|попроси|обратн\p{L}*\s+связ|практик|тренир|осво|портфолио|запиши|измер|обсуди|согласуй|отработ|упражнен|упражнён/iu,
    promotion:/результат|достижени|критери|руководител|ответственност|обсуди|договор[её]нност/iu,
    budget:/расход|трат|накоп|отклад|покуп|бюджет|лимит|пауза|паузу|уч[её]т|посильн\p{L}*\s+сумм/iu,
    support:/поддерж|тревог|тревож|страх|боюсь|пережив|выслуш|поговор|психолог/iu,
    rest:/отдых|нагрузк|восстанов|сон|сна|уведомлен|пауз|устал/iu,
  };
  if (intent === 'growth' && !relevant.growth.test(answer)
      && !/переговор|презентац|аналитическ|управлени\p{L}*\s+(?:времен|проект)|активн\p{L}*\s+слушан/iu.test(answer)) return true;
  if(intent==='growth'&&!/навык|задач|проект|практик|тренир|критери|результат|обратн\p{L}*\s+связ|осво|портфолио|переговор|презентац|аналитическ|активн\p{L}*\s+слушан|управлени\p{L}*\s+времен/iu.test(answer))return true;
  if (intent === 'budget' && /почему|как|что\s+поможет/iu.test(message)
      && !/запиши|записать|сравни|пересмотри|проверь|планируй|посчитай|выдели|выбери|откладывай|отложи|сберегай|сбереги|распредели|пауз|уч[её]т\s+расход|вести\s+(?:уч[её]т|бюджет)|посильн\p{L}*\s+сумм|автоматическ\p{L}*\s+(?:перевод|отчислен)|расскажи|причин[^.!?]{0,30}(?:нельзя|не\s+определ)|(?:нельзя|невозможно)\s+(?:точно\s+)?определ\p{L}*[^.!?]{0,25}причин|(?:какие|сколько|что)[^.!?]{0,45}(?:расход|трат|покуп)[^.!?]{0,30}\?/iu.test(answer)) return true;
  if (incomeSubstitution && relevant[intent] && !relevant[intent].test(answer)) return true;
  // Positive source-of-income language is a known substitution for these questions.
  // Do not reject a negated explanation such as "не нужен список профессий".
  if (['growth','promotion','budget','support','rest'].includes(intent)
      && /(?:возможные\s+темы\s+заработка|доход\s+(?:связан|приходит)|зарабатывать\s+можно|подойдут\s+профессии)/iu.test(answer)
      && !/навык|практик|критери|руководител|расход|трат|пауз|накоп|поддерж|тревог|отдых|нагрузк|восстанов/iu.test(answer)) return true;
  if (intent === 'service' && /С этой темой не помогу/iu.test(answer)) return true;
  return false;
}

// Examples turn Anna's ruler-house themes into an offer a client can understand.
const EARNING_TRIAL = {
  1:['показать своё умение на конкретной работе','собрать пару работ в портфолио и предложить выполнить похожую задачу на заказ'],
  3:['зарабатывать на общении и передаче информации','взять интервью у мастера и написать для его покупателей понятный рассказ о том, что он делает'],
  4:['делать что-то полезное для дома и семьи','предложить знакомой семье приготовить обед для небольшого праздника и обсудить стоимость заказа'],
  5:['превратить любимое занятие в небольшой авторский проект','сделать пробный образец и показать его людям, которые уже покупают похожие вещи'],
  6:['взять на себя регулярную оплачиваемую задачу в команде','узнать, кому в команде нужна постоянная помощь с заказами, и договориться об одной оплачиваемой смене'],
  7:['работать с человеком один на один','предложить короткую консультацию по знакомой теме и заранее оговорить, что человек получит к концу встречи'],
  8:['разобраться в задачах большой компании','узнать у знакомого специалиста, какие небольшие задачи его отдел оплачивает внешним исполнителям'],
  9:['обучать тому, что уже хорошо получается','провести платный мини-урок для новичка, чтобы к концу он мог самостоятельно повторить один приём'],
  10:['искать оплачиваемую роль внутри крупной организации','найти две вакансии в знакомой отрасли и посмотреть, за какой результат в них готовы платить'],
  11:['искать заказы через сообщества','показать пример своей работы в профильной группе и предложить участникам решить похожую задачу'],
  12:['взять на себя творческую работу за кадром','подготовить для автора черновик материала и заранее обсудить с ним объём и цену'],
};
const EARNING_PLANET_TRIAL = {
  mercury:['объяснять сложное и наводить порядок в информации','сделать понятную памятку для клиентов мастера, которому каждый день задают один и тот же вопрос'],
  venus:['работать со вкусом и оформлением','оформить витрину маленького магазина и показать владельцу два эскиза'],
  mars:['браться за конкретное дело, где нужен быстрый старт','взять на себя подготовку маленького события и согласовать оплату за организацию'],
  sun:['показывать людям собственные идеи','предложить авторскую встречу или мастер-класс на хорошо знакомую тему'],
  moon:['замечать бытовые потребности и заботиться об удобстве','помочь организатору устроить пространство для гостей и обсудить оплату за эту работу'],
  jupiter:['делиться накопленными знаниями','провести разбор для новичка в знакомой сфере'],
  saturn:['упорядочивать работу и следить за сроками','составить для небольшой команды удобное расписание заказов'],
  uranus:['искать необычные решения знакомых задач','предложить команде способ автоматизировать одно повторяющееся действие'],
  neptune:['работать с образами и настроением','подобрать музыку и оформление для короткого авторского видео'],
  pluto:['разбираться в запутанных процессах','помочь небольшой команде найти, где теряются заказы, и предложить одну проверку'],
};
const INCOME_REQUEST = /^(?:(?:а|и|ну|тогда)\s+)?(?:как\s+(?:(?:мне|ему|ей|этому\s+человеку|лучше|можно|нужно|стоит|начать|больше)\s+){0,4}зараб(?:атывать|отать)|(?:чем|на\s+ч[её]м)\s+(?:(?:мне|ему|ей|этому\s+человеку|лучше|можно|стоит)\s+){0,3}зараб(?:атывать|отать)|что\s+(?:поможет|помогает)\s+(?:(?:мне|ему|ей|этому\s+человеку|больше|лучше)\s+){0,3}зарабатывать)(?:\s+(?:деньги|больше))?(?:\s+по\s+(?:(?:моей|его|е[её]|натальной)\s+)*карте)?[\s?!….]*$/iu;
function workChartOwner(chart, topic) {
  const owner = chart?.subject;
  if (!owner) return null;
  const target = /(?<!\p{L})(ему|ей|него|не[её]|его|е[её])(?!\p{L})/iu.exec(topic)?.[1]?.toLowerCase();
  if (/этому\s+человеку/iu.test(topic) && owner.kind !== 'selected' || target && (owner.kind !== 'selected' || owner.gender && owner.gender !== (/^(?:ей|не[её]|е[её])$/u.test(target)?'female':'male'))) {
    return 'Чтобы посмотреть это по карте близкого человека, выбери его профиль в разделе «Близкие люди».';
  }
  const self = /(?<!\p{L})(?:мне|моей|меня)(?!\p{L})/iu.test(topic);
  const choosingForSelf = !target && !/этому\s+человеку/iu.test(topic) && /(?<!\p{L})(?:хочу|выбираю)(?!\p{L})/iu.test(topic);
  if (owner.kind==='unknown' || owner.kind==='selected' && (self || choosingForSelf)) {
    return 'Сейчас открыта карта другого человека. Для ответа о себе переключись на свой профиль.';
  }
  return null;
}
export function incomeConversationAnswer(chart, question, length) {
  const [topic, ...clarifications] = question.trim().split('\nУточнение: ');
  if (!INCOME_REQUEST.test(topic) || chart?.partner || chart?.partnerMissing) return null;
  const last = clarifications.at(-1) ?? topic;
  const plain = isMeaningClarification(last) || wantsNoAstroTerms(question);
  if (clarifications.length && !plain && !isElaborationFollowUp(last) && !/^а?\s*по\s+(?:моей\s+)?карте/iu.test(last)) return null;
  const ownerReply = workChartOwner(chart, question);
  if (ownerReply) return ownerReply;
  if (chart?.money?.missing) return 'Чтобы посмотреть заработок по карте, нужно время рождения. От него зависит, какие занятия связаны в этой карте с доходом.';
  if (!chart?.money?.secondHouseCusp) return null;
  const rulers = moneyRulers(chart, topic);
  const trials = rulers.map(r=>r.house===2 ? EARNING_PLANET_TRIAL[r.planet] : EARNING_TRIAL[r.house]);
  if (!trials.length || trials.some(trial=>!trial) || rulers.some(r=>!POINT_NAMES[r.planet])) return null;
  if (plain) {
    if (rulers[0].house===2 && rulers[0].planet==='mercury') return 'Допустим, магазин каждый день отвечает на одни и те же вопросы. Можно предложить написать короткую инструкцию для покупателей. Магазину это экономит время, а автор получает оплату за готовый текст.';
    return 'Самый простой вариант — ' + trials[0][0] + '. Начать можно с вопроса одному человеку: «Какая часть этой работы отнимает у тебя время? Я могу взять её на себя». После ответа проще предложить конкретную услугу и договориться об оплате.';
  }
  const theme = [...new Set(trials.map(trial=>trial[0]))].join(' или ');
  const basis = rulers.map(r=>POINT_NAMES[r.planet] + ' в ' + r.house + ' доме').join(', ');
  const reason = (rulers.length===1 ? 'Управитель денежного дома — ' : 'Управители денежного дома — ') + basis + '.';
  if (length==='short') return 'По карте можно ' + theme + '. ' + reason;
  return 'По карте стоит попробовать ' + theme + '. Например, можно ' + trials[0][1] + '. ' + reason
    + (length==='detailed' ? '\n\nПервый разговор с заказчиком многое проясняет. Что у него сейчас отнимает время? Какой результат он хотел бы получить к пятнице? Ответы помогут договориться о небольшом пробном заказе: будет понятен и объём работы, и то, за что назначать цену.' : '');
}


const INTERVIEW = /(?<!\p{L})собеседовани\p{L}*/iu;
const MANAGER_TALK = /(?:разговор|встреч|говорить|поговорить)\p{L}*\s+с\s+(?:начальни|руководител|директор|шеф)\p{L}*/iu;
function everydayConversation(topic, last, length) {
  const next = last !== topic;
  const example = isExampleFollowUp(last);
  const firstStep = /(?:с\s+чего\s+начать|что\s+(?:сделать|делать)\s+сначала)/iu.test(last);
  if (next && !example && !firstStep && !isMeaningClarification(last) && !isElaborationFollowUp(last)) return null;
  if (/перебиваю/iu.test(topic) && /партн[её]ра|собеседника|мужа|жену/iu.test(topic) && /слушать|выслушать|перебивать/iu.test(topic)) {
    if (example) return introduceExample('— Сегодня на встрече меня опять перебили, и я…\n— Подожди, я уже собираюсь давать советы. Договори, я слушаю.\n— Я просто хотел рассказать, как это было обидно.\n— Тебе хотелось, чтобы тебя дослушали до конца? Что было дальше?') + '\n\nЗдесь помогает маленькая пауза. Даже если уже вклинилась своя реплика, можно вернуть слово прямо посреди разговора.';
    if (firstStep || isMeaningClarification(last)) return 'Когда потянет вставить своё, попробуй задать один короткий вопрос: «А чем всё закончилось?» Потом дождись ответа. Так интерес остаётся в разговоре, а слово остаётся у партнёра.';
    return 'Если уже хочется вставить свою историю, попробуй задержать её до паузы. Дай партнёру закончить и сначала откликнись на его слова: «Похоже, этот разговор тебя задел. Я правильно понимаю?»' +
      (length==='short' ? '' : ' Если всё-таки перебьёшь, не обязательно начинать разговор заново. Хватит пары слов: «Подожди, я тебя перебиваю. Расскажи дальше.»') +
      (length==='detailed' ? '\n\nМожно договориться, что в конце трудного дня каждый рассказывает про один эпизод. Пока один рассказывает, второй задаёт вопросы. Потом поменяйтесь. Обычно в этот момент особенно заметно, как быстро хочется предложить решение, хотя человек ещё только дошёл до самого важного.' : '');
  }
  const interview = INTERVIEW.test(topic);
  if (!(interview || MANAGER_TALK.test(topic)) || !/тревож|волнуюсь|боюсь|нервничаю|переживаю/iu.test(topic)
    || !/подготов|помоги|начать|собраться|успокоиться|что\s+(?:мне\s+)?делать/iu.test(topic)
    || /по\s+(?:моей\s+)?карте|натальн|гороскоп|управител|планет/iu.test(topic)) return null;
  if (interview) {
    if (firstStep || !example && isMeaningClarification(last)) return 'Открой вакансию и выбери одно требование, которое уже встречалось в твоей работе. Запиши три короткие фразы: что случилось, какое решение удалось найти, что получилось. На сегодня можно начать с одного такого эпизода.';
    if (example) return introduceExample('— Расскажите, как вы справляетесь со сложной задачей.\n— В прошлый раз у нас сдвинулся срок. Я разбил работу на две части, и мы успели передать клиенту самое нужное в пятницу.') + '\n\nПодставь свою историю, даже если это был учебный или небольшой личный проект.';
    if (length==='detailed' || isElaborationFollowUp(last)) return 'Начни с вопроса, на котором боишься растеряться. Часто это самое обычное «расскажите о себе». Попробуй один раз ответить вслух, как знакомому: чем занимаешься сейчас, какую задачу уже умеешь решать и чем заинтересовала именно эта работа.\n\nПотом открой вакансию, выбери одно важное для неё умение и вспомни реальный случай. Что было сложно? Какой кусочек работы был на тебе? Что изменилось после твоей работы? Так в разговоре будет за что зацепиться, даже если собьёшься.\n\nИ оставь себе вопрос к ним. Например: «С какой задачей я встречусь в первый месяц?» Собеседование проще вести, когда тебе тоже есть что узнать.';
    return 'Перед собеседованием легко начать репетировать десяток ответов сразу. Попробуй выбрать всего одну историю из своего опыта, которая подходит к вакансии. Расскажи её вслух за минуту: какая была задача, что удалось сделать и чем всё закончилось.' +
      (length==='short' ? '' : ' И запиши вопрос, который правда хочется задать работодателю. Так будет проще понять, подходит ли тебе эта работа.');
  }
  if (firstStep || !example && isMeaningClarification(last)) return 'Открой заметки и допиши одну фразу: «Я хочу выйти из разговора с договорённостью о…» Например, о новом сроке или о том, какая задача важнее. Это уже готовое первое предложение для встречи.';
  if (example) return 'Можно начать так: «Мне нужно сверить приоритеты. Сейчас на пятницу стоят две задачи, и обе качественно закончить я не успею. Какую ставим первой?» Лучше заменить задачи и дату своими — тогда получится обычный рабочий разговор.';
  return 'Когда впереди разговор с начальником, тревога легко превращает его в мысленную перепалку ещё до встречи. Сначала сформулируй, о чём хочешь договориться. Потом подбери один реальный эпизод, по которому будет понятно, зачем это обсуждать.' +
    (length==='short' ? '' : ' Хорошее начало звучит просто: «Хочу обсудить сроки. Вот что сейчас происходит…»') +
    (length==='detailed' ? '\n\nЕсли сложно ответить на ходу, можно прямо сказать: «Дай мне минуту свериться с задачами». А в конце перескажи решение одной фразой: «Правильно понимаю, что сначала делаем вот это, а ко второму возвращаемся в четверг?»' : '');
}
const MERCURY_AT_WORK = {
  earth:'начинать с конкретной детали: кто возьмёт задачу и по чему будет понятно, что она закончена',
  air:'проговорить оба предложения вслух и услышать, в чём они на самом деле расходятся',
  water:'сначала спросить, что коллегу беспокоит в предложенном решении, и дать время на ответ',
  fire:'назвать желаемый результат в начале встречи и сразу предложить первый шаг',
};
function colleagueNegotiationAnswer(chart, question, length) {
  const owner = workChartOwner(chart, question);
  if (owner) return owner;
  const last = question.split('\nУточнение: ').at(-1);
  if (isExampleFollowUp(last) || /как\s+(?:это\s+)?(?:сказать|сформулировать)|что\s+сказать\s+коллег|подскажи\s+формулировку/iu.test(last)) {
    const exchange='— Давай сверимся. Мне нужен черновик в четверг, чтобы в пятницу успеть показать его клиенту. А у тебя какой срок?\n— К четвергу успею собрать цифры, но не сделать слайды.\n— Тогда в четверг жду таблицу, а слайды соберу по ней. Так подойдёт?';
    return isExampleFollowUp(last) ? introduceExample(exchange) : exchange;
  }
  if (isMeaningClarification(last) || wantsNoAstroTerms(question)) return 'Полезно пересказать договорённость одной фразой: «Значит, я готовлю текст, а ты в четверг смотришь цифры. Верно?» Если вы поняли друг друга по-разному, это выяснится сразу.';
  const mercury = chart?.calculated?.positions?.mercury;
  const reliable = SIGN_PREPOSITIONAL[mercury?.sign] && !chart?.uncertainPositions?.includes('mercury') && (chart.calculated.angles?.mc || Array.isArray(chart.uncertainPositions));
  const chartTip = reliable && MERCURY_AT_WORK[elementOf(mercury.sign)];
  const basis = chartTip ? ' В карте Меркурий ' + (mercury.sign==='Лев'?'во ':'в ') + SIGN_PREPOSITIONAL[mercury.sign] + '. В рабочих разговорах это подсказка ' + chartTip + '.' : '';
  const explicit = /по\s+(?:(?:моей|его|е[её]|натальной)\s+)*карте/iu.test(last);
  if (explicit && !chartTip) return 'Чтобы привязать ответ к карте, нужны данные рождения с надёжным положением Меркурия. Пока можно уточнить у коллеги, что должно получиться и к какому сроку.';
  if (explicit && last !== question) return basis.trim() + ' Это можно проверить в ближайшем разговоре: после встречи каждый своими словами говорит, о чём договорились. По разнице формулировок сразу видно, что ещё стоит уточнить.';
  if (length==='short') return 'Начать проще с одного вопроса: «Что нам нужно получить к пятнице?» Потом стоит сверить, кто какую часть берёт.' + basis;
  const core = 'Когда двое по-разному понимают слово «срочно», помогает уточнить, что должно получиться и к какому дню. Можно начать так: «Что тебе нужно от меня к пятнице, чтобы ты мог продолжить свою часть?»';
  return core + basis + (length==='detailed' ? '\n\nЕсли приоритеты разошлись, стоит по очереди назвать, почему каждый настаивает на своём сроке. Одному нужен готовый файл для клиента, другому хватает двух цифр до созвона. После этого проще предложить промежуточный результат. В конце можно записать одну общую фразу со сроком и ответственным.' : '');
}
export function conversationTopicAnswer(chart, question, length, history = []) {
  if (!question || chart?.partner || chart?.partnerMissing) return null;
  const turns = question.split('\nУточнение: ');
  const topic = turns[0];
  if (isColleagueNegotiation(topic)) return colleagueNegotiationAnswer(chart, question, length);
  const choice = personalChoiceKind(topic);
  if (choice) return workChartOwner(chart,question) || comparativeReading(chart,question,length,choice,history);
  const options = careerOptions(topic);
  if (options) return workChartOwner(chart, question) || careerComparisonAnswer(chart, question, length, options);
  return incomeConversationAnswer(chart, question, length) || everydayConversation(topic, turns.at(-1), length);
}
