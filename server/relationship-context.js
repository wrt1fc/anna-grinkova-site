import { ASPECT_NAMES, POINT_NAMES } from './astro-chart.js';
import { SIGN_PREPOSITIONAL, SIGN_RULERS } from './anna-method.js';

// Editorial interpretations are symbolic tendencies, not a verdict about a person or a promised event.
export const QUALITIES = {
  Овен: 'инициативность, прямота и готовность действовать', Телец: 'надёжность, устойчивость и забота в поступках',
  Близнецы: 'любознательность, общение и живой обмен идеями', Рак: 'эмоциональная близость, забота и уважение к личному пространству',
  Лев: 'тепло, щедрость и способность открыто проявлять чувства', Дева: 'внимательность к деталям и участие в повседневных делах',
  Весы: 'диалог, равноправие и готовность договариваться', Скорпион: 'глубина чувств, доверие и честность в непростых темах',
  Стрелец: 'широкий взгляд на жизнь, интерес к другим культурам и общие смыслы', Козерог: 'ответственность, зрелость и уважение к договорённостям',
  Водолей: 'самостоятельность, дружба и уважение к различиям', Рыбы: 'чуткость, воображение и эмоциональный отклик',
};
export const HOUSE_THEMES = {
  1: 'личная инициатива и право быть собой', 2: 'ценности, надёжность и обращение с ресурсами', 3: 'общение, обучение и повседневные контакты',
  4: 'дом, близость и ощущение опоры', 5: 'творчество, радость и свободное выражение чувств', 6: 'повседневная жизнь и взаимная помощь',
  7: 'равноправие и умение быть в диалоге', 8: 'доверие, уязвимость и общие обязательства',
  9: 'образование, путешествия, другие культуры и общие взгляды на жизнь', 10: 'цели, ответственность и место в обществе',
  11: 'дружба, единомышленники и совместные планы', 12: 'внутренняя жизнь, тишина и уважение к потребности в уединении',
};
export function relationshipContext(natal) {
  const cusp = natal.cusps?.find((item) => item.house === 7);
  const rulers = cusp ? SIGN_RULERS[cusp.sign].map((key, index) => ({ key, name: POINT_NAMES[key],
    sign: natal.planets[key].sign, house: natal.planets[key].house ?? null, primary: index === 0,
    theme: HOUSE_THEMES[natal.planets[key].house] ?? null })) : [];
  const relevant = new Set(['venus', 'moon', 'mars', ...rulers.map((p) => p.key)]);
  return {
    seventhHouse: cusp ? { sign: cusp.sign, qualities: QUALITIES[cusp.sign], rulers } : null,
    needs: ['venus', 'moon', 'mars'].map((key) => ({ key, name: POINT_NAMES[key], sign: natal.planets[key].sign,
      house: natal.planets[key].house ?? null, qualities: QUALITIES[natal.planets[key].sign] })),
    aspects: natal.aspects.filter((a) => relevant.has(a.first) || relevant.has(a.second)).slice(0, 8)
      .map((a) => `${POINT_NAMES[a.first]} — ${POINT_NAMES[a.second]}: ${ASPECT_NAMES[a.aspect]} (орб ${a.orb}°)`),
    note: cusp ? 'Свяжи показатели между собой. Другая культура не обязательно означает иностранное гражданство; один показатель не определяет выбор партнёра.'
      : 'Точное время рождения не задано: 7-й дом, управитель дома и дома планет неизвестны. Опирайся только на рассчитанные знаки и аспекты.',
  };
}

// The same sign meanings as QUALITIES, expressed as observable behaviour.
const PARTNER_BEHAVIOUR = {
  Овен: 'прямо говорит о своих желаниях и сам предлагает, что делать дальше',
  Телец: 'держит слово и берёт на себя обычные дела, когда нужна помощь',
  Близнецы: 'задаёт встречные вопросы и легко подхватывает разговор даже о незнакомых вещах',
  Рак: 'замечает перемену настроения и спрашивает, хочется ли поговорить или побыть в тишине',
  Лев: 'открыто показывает свою симпатию и первым радуется чужим успехам',
  Дева: 'помнит мелочи и приходит на помощь с конкретным делом',
  Весы: 'выслушивает обе стороны и ищет решение, которое устроит обоих',
  Скорпион: 'умеет говорить о трудном и бережно хранит то, чем с ним поделились',
  Стрелец: 'любит узнавать новое и обсуждать, куда вместе двигаться дальше',
  Козерог: 'выполняет обещания и заранее предупреждает, если планы меняются',
  Водолей: 'умеет дружить в паре и оставляет место для увлечений каждого',
  Рыбы: 'улавливает настроение и даёт договорить, даже когда трудно подобрать слова',
};
const PAIR_ACTIVITIES = {
  1: 'по очереди предлагать идеи для выходных и давать друг другу вести',
  2: 'спокойно договариваться, на что откладывать деньги вместе',
  3: 'находить время поговорить даже посреди занятой недели',
  4: 'устраивать дома такие вечера, на которых обоим легко расслабиться',
  5: 'придумывать свидания и делать вместе что-нибудь просто ради удовольствия',
  6: 'делить повседневные дела так, чтобы вся нагрузка не ложилась на одного',
  7: 'принимать общие решения так, чтобы у каждого было право голоса',
  8: 'обсуждать уязвимые темы и договариваться, в чём можно положиться друг на друга',
  9: 'вместе осваивать что-то новое и обсуждать, как каждый видит будущее',
  10: 'учитывать планы друг друга, когда у кого-то меняется работа или появляется важная цель',
  11: 'знакомить друг друга с друзьями и превращать общие идеи в планы',
  12: 'оставлять в общей жизни место для тишины и времени наедине с собой',
};

function stableNeeds(chart) {
  return chart.relationship.needs.filter(p => !chart.uncertainPositions?.includes(p.key));
}
const placement = p => `${p.name} в ${SIGN_PREPOSITIONAL[p.sign]}`;

const PARTNER_TARGETS = [
  ['sibling','female','сестре','сестры'], ['sibling','male','брату','брата'],
  ['parent','female','маме|матери','мамы|матери'], ['parent','male','папе|отцу','папы|отца'],
  ['child','female','дочери','дочери'], ['child','male','сыну','сына'],
  ['other','female','подруге','подруги'], ['other','male','другу','друга'],
  ['partner','female','жене','жены'], ['partner','male','мужу','мужа'],
].map(([relation,gender,dative,genitive]) => ({relation,gender,pattern:new RegExp(
  `(?<!\\p{L})(?:(?:(?:моей|моему|нашей|нашему)\\s+)?(?:${dative})|для\\s+(?:(?:моей|моего|нашей|нашего)\\s+)?(?:${genitive}))(?!\\p{L})`, 'iu')}));

export function partnerOwnerClarification(question, owner) {
  const askedAbout = question.replace(/(?:подскажи|скажи|расскажи|объясни|покажи)\s+мне(?!\p{L})/giu,'');
  const self = /(?<!\p{L})(?:мне|меня|мо[йя]\s+(?:идеальн\p{L}*|партн[её]р\p{L}*|спутни\p{L}*)|по\s+моей\s+(?:натальной\s+)?карте)(?!\p{L})/iu.test(askedAbout);
  const target = PARTNER_TARGETS.find(item => item.pattern.test(question));
  const pronoun = /(?<!\p{L})(ему|ей)(?!\p{L})/iu.exec(question)?.[1]?.toLowerCase();
  if (owner.kind === 'unknown' || owner.kind === 'selected' && self) {
    return 'Сейчас открыт другой профиль. Чтобы разобрать, какой партнёр подходит именно тебе, выбери свою карту. Для разбора выбранного профиля уточни, что вопрос о нём.';
  }
  if (target && (owner.relation !== target.relation || owner.gender !== target.gender)
      || pronoun && !self && (owner.kind !== 'selected' || owner.gender && owner.gender !== (pronoun === 'ей' ? 'female' : 'male'))) {
    return 'Для этого вопроса нужна карта того человека, о котором ты спрашиваешь. Выбери его профиль в разделе «Близкие люди», и тогда можно будет разобрать, что для него важно в партнёре.';
  }
  return null;
}

function repeatsPartnerReply(answer, previous) {
  if (!previous) return false;
  const paragraphs = text => text.toLocaleLowerCase('ru').split(/\n\s*\n/u).map(p => p.trim());
  const priorParagraphs = new Set(paragraphs(previous));
  if (paragraphs(answer).some(p => p.length >= 100 && priorParagraphs.has(p))) return true;
  const sentences = text => text.toLocaleLowerCase('ru').replace(/^привет[!.,]?\s*/u, '').split(/[.!?…\n]+/u).map(s => s.trim());
  const last = new Set(sentences(previous));
  const repeated = sentences(answer).filter(s => s.length >= 35 && last.has(s)).join(' ');
  return repeated.length >= 60 && repeated.length > answer.length * 0.5;
}

// Used when generation misses the actual question or the calculated placements.
export function groundedRelationshipAnswer(chart, length = 'medium', turn = 'portrait', previous = '') {
  const seventh = chart.relationship.seventhHouse;
  const needs = stableNeeds(chart);
  const point = needs.find(p => p.key === (turn === 'partnership' ? 'moon' : 'venus')) ?? needs[0];
  const sign = turn === 'partnership' ? point?.sign ?? seventh?.sign : seventh?.sign ?? point?.sign;
  if (!sign) return 'Для этого разбора нужно уточнить время рождения в профиле. Без него даже знак планет, по которым здесь можно описать отношения, меняется в пределах суток.';
  const who = chart.subject?.kind === 'selected' ? 'Человеку из выбранного профиля' : 'Тебе';
  const pointMeaning = point?.key === 'moon' ? 'что помогает почувствовать близость' : point?.key === 'mars' ? 'как проявляется инициатива' : 'как люди выражают симпатию';
  const ruler = seventh?.rulers[0];
  let answer;
  if (turn === 'partnership') {
    answer = `В паре особенно ценным может оказаться такой момент: рядом человек, который ${PARTNER_BEHAVIOUR[sign]}.`;
    if (point) answer += ` В карте ${placement(point)}. В вопросах про отношения это подсказка о том, ${pointMeaning}.`;
    if (length !== 'short') answer += ' Представь вечер после тяжёлого дня. Бывает, хочется вместе разобрать, что случилось, а бывает — просто посидеть рядом. Близость растёт, когда оба умеют услышать такую просьбу.';
  } else if (turn === 'chart' && seventh) {
    answer = `7-й дом в ${SIGN_PREPOSITIONAL[sign]} показывает, что в паре на первый план могут выходить ${QUALITIES[sign]}.`;
  } else if (turn === 'chart') {
    answer = `В карте ${placement(point)}. С этим положением в отношениях связывают такие качества, как ${point.qualities}. В обычной жизни привлекать может тот, кто ${PARTNER_BEHAVIOUR[sign]}.`;
  } else {
    answer = `${who} может быть хорошо с человеком, который ${PARTNER_BEHAVIOUR[sign]}.`;
    if (seventh) answer += ` В карте 7-й дом в ${SIGN_PREPOSITIONAL[sign]} — по нему смотрят, какие качества притягивают в партнёре.`;
    else answer += ` Здесь ориентир — ${placement(point)}: это подсказка о том, ${pointMeaning}.`;
  }
  if (!seventh) answer += ' Точного времени рождения нет, поэтому смотрим на знаки планет.';
  if (seventh && ruler?.house && (turn === 'chart' || length !== 'short' && turn !== 'partnership')) {
    answer += ` Его управитель ${ruler.name} стоит в ${ruler.house}-м доме. В жизни это может проявляться в том, как двоим удаётся ${PAIR_ACTIVITIES[ruler.house]}.`;
  }
  if (turn === 'chart' && point && seventh && length !== 'short') {
    answer += ` А ${placement(point)} добавляет ещё одну деталь про симпатию: привлекать может тот, кто ${PARTNER_BEHAVIOUR[point.sign]}.`;
  }
  if (!seventh && turn === 'chart' && length !== 'short') {
    const other = needs.find(p => p.key !== point.key);
    if (other) answer += ` Есть и второй показатель — ${placement(other)}. В жизни это может выглядеть так: человек ${PARTNER_BEHAVIOUR[other.sign]}.`;
  }
  if (length === 'detailed') {
    const other = needs.find(p => p.sign !== sign && (turn !== 'chart' || p.key !== point?.key));
    if (other) answer += `\n\nЕщё один штрих даёт ${placement(other)}. Здесь симпатия может проявиться совсем буднично: человек ${PARTNER_BEHAVIOUR[other.sign]}.`;
    answer += '\n\nЭто можно заметить уже в самом начале знакомства. Скажем, у двоих разные планы на вечер. Есть ли место предложить свой вариант, рассказать, почему он важен, и спокойно выбрать что-то вместе? В таком разговоре обычно видно, что каждый привносит в отношения.';
  }
  if (turn !== 'portrait' && repeatsPartnerReply(answer, previous)) {
    const next = needs.find(p => p.key === 'mars') ?? point;
    answer = next ? `Есть ещё один способ это увидеть. ${placement(next)} связывают с тем, как человек ${next.key === 'mars' ? 'проявляет инициативу' : 'откликается на другого'}. В паре может привлекать тот, кто ${PARTNER_BEHAVIOUR[next.sign]}.` : 'Можно посмотреть на то, как двое строят планы.';
    if (turn === 'chart' && seventh) {
      answer += ` 7-й дом в ${SIGN_PREPOSITIONAL[seventh.sign]} говорит о том, какие качества особенно заметны при знакомстве.`;
      if (length !== 'short' && ruler?.house) answer += ` Его управитель ${ruler.name} в ${ruler.house}-м доме. Здесь важно, умеют ли оба ${PAIR_ACTIVITIES[ruler.house]}.`;
    }
    if (!seventh) answer += ' Точного времени рождения нет, поэтому это трактовка по знакам.';
    if (length === 'detailed') answer += '\n\nПредставь, что двое собираются провести выходные вместе, но представляют их совсем по-разному. Кто заговорит об этом первым? Услышит ли второй предложение и захочет ли добавить своё? Это маленький, но вполне заметный пример того, какой ритм общения складывается между людьми.';
  }
  return answer;
}

export function relationshipAnswerProblems(answer, chart, length = 'medium', { requireOverview = true, turn = null, previous = '' } = {}) {
  const r = chart?.relationship;
  if (!r) return false;
  if (/(?<!\p{L})(?:Смотр|Смотрр|Смот|Смотришь),/iu.test(answer)) return true;
  if (/если\s+(?:она|он|(?:твоя |твой )?(?:Венера|Луна|Марс|Юпитер|Сатурн))\s+(?:у тебя\s+)?в /iu.test(answer)) return true;
  if (turn && !chart.partner) {
    const refusal = /(?:не\s+(?:может|сможет)\s+выбрать|не\s+выбрать\s+за|не\s+гарантиру\p{L}*|не\s+факт,?\s+что\s+(?:(?:именно|этот|такой|человек|партн[её]р|он|она|тебе)\s+){0,5}подойд[её]т)/iu;
    if (refusal.test(answer)) return true;
    const opening = answer.replace(/^\s*Привет[!.,]?\s*/iu, '').split(/[.!?\n]/u)[0];
    if (turn === 'portrait' && /(?:7-й|седьмой)\s+дом|управител|Венера\s+в\s+|Луна\s+в\s+/iu.test(opening)) return true;
    if (chart.subject?.kind === 'selected' && /(?<!\p{L})(?:у тебя|тво[йяеёи]|твоей|тебе\s+(?:нужен|нужна|подходит|подойд[её]т|важно|может\s+(?:подойти|быть\s+хорошо)))(?!\p{L})/iu.test(answer)) return true;
    const needs = stableNeeds(chart);
    if (needs.length && (turn === 'partnership' || !r.seventhHouse)) {
      const grounded = needs.some(p => new RegExp(`${p.name}(?: у тебя)?(?: стоит| находится)? (?:в|во) ${SIGN_PREPOSITIONAL[p.sign]}(?!\\p{L})`, 'iu').test(answer));
      if (!grounded) return true;
    }
    if (turn !== 'portrait' && repeatsPartnerReply(answer, previous)) return true;
  }
  // Every named placement must agree with the calculated cusp and ruler, including written ordinal forms.
  const ordinals = { первом: 1, втором: 2, третьем: 3, четвёртом: 4, четвертом: 4, пятом: 5, шестом: 6, седьмом: 7, восьмом: 8, девятом: 9, десятом: 10, одиннадцатом: 11, двенадцатом: 12 };
  const houseNumber = (s) => ordinals[s.toLowerCase()] ?? Number.parseInt(s, 10);
  const signs = Object.values(SIGN_PREPOSITIONAL).join('|');
  if (requireOverview && !chart.partner && r.requireOverview !== false) {
    if (r.seventhHouse) {
      const cuspClaim = new RegExp(`(?:7(?:-?(?:й|го|ого))?|седьм(?:ой|ого)) дом(?:а)?(?: у тебя)?(?: стоит| находится)? в ${SIGN_PREPOSITIONAL[r.seventhHouse.sign]}`, 'iu');
      if (!cuspClaim.test(answer)) return true;
      if (length !== 'short') {
        const p = r.seventhHouse.rulers[0];
        const claim = new RegExp(`${p.name}[^.!?]{0,80}?в (\\d+(?:-м|м)?|${Object.keys(ordinals).join('|')}) доме`, 'iu').exec(answer);
        if (!claim || houseNumber(claim[1]) !== p.house) return true;
      }
    } else if (!/врем[яеени]* рожд|точн[а-яё]* врем/iu.test(answer)) return true;
  }
  for (const claim of answer.matchAll(new RegExp(`(?:7[-\\s]*й|седьмой) дом (?:у тебя )?(?:находится |стоит )?в (${signs})`, 'giu'))) {
    if (!r.seventhHouse || claim[1].toLowerCase() !== SIGN_PREPOSITIONAL[r.seventhHouse.sign].toLowerCase()) return true;
  }
  for (const p of r.needs.concat(r.seventhHouse?.rulers ?? [])) {
    for (const claim of answer.matchAll(new RegExp(`${p.name}(?: у тебя)?(?: стоит| находится)? в (\\d+(?:-м|м)?|${Object.keys(ordinals).join('|')}) доме`, 'giu'))) {
      if (houseNumber(claim[1]) !== p.house) return true;
    }
  }
  for (const claim of answer.matchAll(/управитель (?:7[-\s]*(?:го|ого)?|седьмого) дома(?:[^.!?]{0,45}?) в (\d+(?:-м|м)?|первом|втором|третьем|четв[её]ртом|пятом|шестом|седьмом|восьмом|девятом|десятом|одиннадцатом|двенадцатом) доме/giu)) {
    if (!r.seventhHouse || houseNumber(claim[1]) !== r.seventhHouse.rulers[0].house) return true;
  }
  return false;
}
