import style from '../config/chat-explanation.json' with {type:'json'};
import {POINT_NAMES} from './astro-chart.js';
import {careerReadingKind,chatIntent, incomeRulerExplanation, intentGuidance, requestedStepCount} from './chat-intent.js';
import {careerReading} from './career-reading.js';
import {asksAboutMoney,houseMentions,SIGN_PREPOSITIONAL} from './anna-method.js';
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

export function practicalIntentAnswer(chart, message, length) {
  const intent = chatIntent(message);
  const career = careerReadingKind(message);
  if (career) {
    const reading = careerReading(chart, message, length, career);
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
