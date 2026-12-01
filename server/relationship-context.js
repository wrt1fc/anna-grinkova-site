import { ASPECT_NAMES, POINT_NAMES } from './astro-chart.js';
import {introduceExample} from './chat-example-intro.js';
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

// Wanting to receive support and showing care are different conversational questions.
export function relationshipStyleTopic(message) {
  if (/^\s*(?:а\s+)?как\s+(?:я|он|она|этот\s+человек)\s+(?:обычно\s+)?(?:выражаю|проявляю|показываю|выражает|проявляет|показывает)\s+(?:свою\s+)?(?:симпатию\s+и\s+)?заботу[?!.…]*\s*$/iu.test(message)) return 'care';
  if (/^\s*(?:а\s+)?что\s+(?:для\s+(?:меня|него|не[её]|этого\s+человека)|мне|ему|ей|этому\s+человеку)\s+(?:особенно\s+)?важно\s+в\s+отношениях[?!.…]*\s*$/iu.test(message)) return 'needs';
  return null;
}

const CARE_EXAMPLES = {
  Овен: 'предложить конкретную помощь, например встретить после тяжёлой смены',
  Телец: 'взять на себя что-то привычное, например привезти ужин, когда у близкого совсем нет сил',
  Близнецы: 'спросить, как всё прошло, и запомнить ту мелочь, к которой захочется вернуться в следующем разговоре',
  Рак: 'заметить усталость и устроить дома тихий вечер, когда человеку хочется выдохнуть',
  Лев: 'порадоваться чужому успеху вслух и сказать, что именно в поступке близкого вызвало восхищение',
  Дева: 'заметить, какая мелкая задача отнимает у близкого силы, и предложить с ней помочь',
  Весы: 'дать человеку договорить и вместе найти решение, с которым обоим будет спокойно',
  Скорпион: 'написать близкому на следующий день после трудного разговора и спросить, как всё прошло, когда остальные уже переключились на свои дела',
  Стрелец: 'поддержать новую затею и предложить вместе попробовать первый шаг',
  Козерог: 'выполнить обещанное в трудный день, даже если для этого придётся перестроить свои планы',
  Водолей: 'дать близкому пространство и показать, что за поддержкой всегда можно обратиться',
  Рыбы: 'заметить перемену в настроении и просто побыть рядом, пока человек подбирает слова',
};

// Examples describe possible exchanges, not events presumed to have happened to the visitor.
const EVERYDAY_EXCHANGE = {
  Овен: 'планы на выходные сорвались. Кто-то уже предлагает другое место и тут же спрашивает, хочется ли туда обоим',
  Телец: 'после утомительной смены ужин уже на столе. Вроде мелочь, а сколько в ней внимания к человеку',
  Близнецы: 'один возвращается домой с неожиданной идеей. Другой задаёт встречный вопрос, и по дороге из кухни успевает завязаться целый разговор',
  Рак: 'после семейного праздника хочется тишины. Близкий это замечает и оставляет вечер свободным',
  Лев: 'кто-то наконец закончил трудное дело. Рядом есть человек, который замечает, сколько усилий туда ушло, и искренне радуется вместе с ним',
  Дева: 'день и так забит делами, а тут ещё надо забрать посылку. Близкий предлагает заехать за ней по пути, и вечер становится чуть легче',
  Весы: 'одному хочется в гости, другому — домой. Можно спокойно обсудить оба желания и вместе решить, как провести вечер',
  Скорпион: 'после неловкого разговора приходит сообщение «Как ты после вчерашнего?». Есть время ответить честно, и сказанное останется между двоими',
  Стрелец: 'один давно мечтает освоить что-то новое. Второй запоминает это и предлагает вместе сходить на первое занятие',
  Козерог: 'планы вдруг поменялись. Человек сам предупреждает и предлагает другое время, так что никому не приходится гадать, состоится ли встреча',
  Водолей: 'у каждого свои увлечения на вечер. Один идёт на репетицию, другой зовёт друзей, а потом обоим интересно рассказать, как всё прошло',
  Рыбы: 'после тяжёлого дня слова находятся не сразу. Человек рядом это замечает, наливает чай и даёт договорить в своём темпе',
};
const sceneFor = sign => `Представь, что ${EVERYDAY_EXCHANGE[sign]}.`;

const NEUTRAL_EXCHANGES = {
  Овен:['«У меня тяжёлый день, не знаю, с чего начать». — «Могу встретить тебя после работы. Хочешь, подъеду к шести?»','«Мы всё откладываем встречу». — «Мне хочется увидеться. Суббота в три тебе подойдёт?»'],
  Телец:['«У меня уже нет сил готовить ужин». — «Я по пути зайду за продуктами и приготовлю. Что тебе сейчас хочется?»','«Завтра рано выходить, я ничего не успеваю». — «Могу взять на себя завтрак. К которому часу его приготовить?»'],
  Близнецы:['«Сегодня у меня было первое занятие с группой». — «Мне интересно, как прошло. О чём ребята спросили первым делом?»','«Помнишь тот фильм, который мы обсуждали?» — «Конечно. Нашлась ещё одна подсказка к концовке? Расскажи».'],
  Рак:['«День был тяжёлый, мне нужно немного тишины». — «Хорошо. Побуду рядом, а поговорим, когда захочется».','«После звонка ты всё молчишь. Хочешь рассказать?» — «Чуть позже». — «Хорошо, я пока поставлю чайник».'],
  Лев:['«Сегодня впервые показали мою работу». — «Я так радуюсь за тебя! Покажешь, какой момент тебе запомнился?»','«Всё прошло как задумано». — «Помню, сколько сил это потребовало. Как тебе хочется это отметить?»'],
  Дева:['«Нужно успеть за посылкой, а встреча затягивается». — «Я рядом с пунктом выдачи. Пришлёшь код для получения?»','«Перед встречей никак не найду адрес». — «У меня осталось сообщение. Сейчас перешлю тебе адрес и номер подъезда».'],
  Весы:['«Мне хочется побыть дома». — «А мне хотелось погулять. Как тебе короткая прогулка, а потом ужин дома?»','«Я могу увидеться только утром». — «Мне утром нужно закончить дела. Встреча за поздним завтраком устроит нас обоих?»'],
  Скорпион:['«Мне трудно об этом говорить. Это останется между нами?» — «Да. Расскажи столько, сколько тебе сейчас удобно».','«Помнишь наш вчерашний разговор?» — «Помню. Хочешь вернуться к нему сейчас или просто побудем вместе?»'],
  Стрелец:['«Давно хочется попробовать что-нибудь новое». — «Мне тоже. Пойдём вместе на первое занятие и потом решим, хотим ли продолжать?»','«Мне было интересно в том походе». — «Как насчёт выбрать вместе следующий маршрут? Что хочется увидеть?»'],
  Козерог:['«Ты успеваешь к семи?» — «Задержусь на полчаса. Пишу заранее, чтобы тебе не пришлось ждать на улице».','«Встреча в пятницу в силе?» — «Да, столик уже забронирован. Если планы поменяются, предупрежу до обеда».'],
  Водолей:['«Сегодня хочется сходить на репетицию». — «Сходи, а я увижусь с друзьями. За ужином расскажем, как прошёл вечер?»','«У нас на субботу разные планы». — «Давай оставим день каждому на свои дела, а воскресное утро проведём вместе?»'],
  Рыбы:['«Я пока не могу объяснить, что со мной». — «Я рядом. Можем посидеть молча, а когда появятся слова, я послушаю».','«Мне сейчас не нужен совет. Можно просто рассказать?» — «Конечно. Я слушаю».'],
};

function relationshipDialogue(sign, previous) {
  const [first, second] = NEUTRAL_EXCHANGES[sign];
  return previous.lastIndexOf(first) <= previous.lastIndexOf(second) ? first : second;
}

function conversationScene(sign, previous, closing) {
  const scene=sceneFor(sign);
  if(!previous.includes(scene))return scene+' '+closing;
  return 'Представь обычный вечер после работы. Есть возможность '+CARE_EXAMPLES[sign]+'. Можно спросить: «Тебе сейчас так удобно или хочется по-другому?» Ответ подскажет, что действительно поможет.';
}

export function partnerConversationAnswer(chart, length, style, previous = '', illustration = '', conversation = false) {
  const seventh = chart.relationship.seventhHouse;
  const points = stableNeeds(chart);
  const point = points.find(p => p.key === 'venus') ?? points[0];
  const sign = seventh?.sign ?? point?.sign;
  if (!sign) return null;
  const opening = `${chart.subject?.kind === 'selected' ? 'Этому человеку' : 'Тебе'} может быть хорошо с тем, кто ${PARTNER_BEHAVIOUR[sign]}.`;
  if (style === 'example') return introduceExample(illustration || (conversation ? relationshipDialogue(sign,previous) : conversationScene(sign,previous,'Так это качество можно заметить в обычной жизни.')));
  if (style === 'plain') return conversationScene(sign,previous,'В такой момент простой поступок близкого говорит о многом.');
  if (length === 'short') {
    const pointInChart = seventh ? `7-й дом в ${SIGN_PREPOSITIONAL[sign]}` : placement(point);
    return `${opening} В карте на это указывает ${pointInChart}.`;
  }
  const basis = seventh ? `В карте 7-й дом в ${SIGN_PREPOSITIONAL[sign]} — по нему смотрят, что притягивает в партнёре.`
    : `В карте ${placement(point)}. Это одна из подсказок о том, что привлекает в человеке.`;
  if (length !== 'detailed') return illustration ? opening+'\n\n'+introduceExample(illustration)+' '+basis : opening+' '+basis;
  const ruler = seventh?.rulers[0];
  const detail = ruler?.house ? `Его управитель ${ruler.name} стоит в ${ruler.house}-м доме. В обычной жизни это может означать, что двоим особенно приятно ${PAIR_ACTIVITIES[ruler.house]}.`
    : 'Без точного времени рождения можно говорить о знаках планет. Какие из этих черт особенно важны, легче заметить в реальном общении.';
  const scene = illustration || sceneFor(sign);
  const example = previous.includes(scene)
    ? `Если продолжить тот пример, важен и ответный шаг. Можно ${CARE_EXAMPLES[sign]}. Так оба человека получают возможность проявить себя.` : introduceExample(scene);
  return `${opening} ${example}\n\n${basis} ${detail}\n\nИногда после встречи запоминается одна мелочь — слова, жест или то, как удалось договориться. По таким моментам обычно легче почувствовать, с кем хочется видеться чаще.`;
}

export function relationshipStyleAnswer(chart, topic, message, length, { explainChart = false, plain = false, example = false, conversation = false, previous = '', illustration = '' } = {}) {
  const selected = chart?.subject?.kind === 'selected';
  const ownQuestion = /(?<!\p{L})(?:я|мне|меня)(?!\p{L})/iu.test(message);
  if (chart?.subject?.kind === 'unknown' || (selected && ownQuestion) || (!selected && !ownQuestion)) {
    return ownQuestion ? 'Для вопроса о себе выбери «Моя карта».' : 'Для ответа о другом человеке выбери его карту в разделе «Близкие люди».';
  }
  if (selected && readingOwnerClarification(message, chart.subject, 'relationships')) {
    return 'Для ответа о другом человеке выбери его карту в разделе «Близкие люди».';
  }
  if (!chart?.relationship) return 'Для разбора отношений по карте добавь дату и город рождения в профиле.';
  const needs = stableNeeds(chart);
  const preferred = topic === 'care' ? 'moon' : 'venus';
  const point = needs.find(p => p.key === preferred) ?? needs.find(p => ['moon', 'venus'].includes(p.key));
  if (!point) return 'В эти сутки меняются положения, по которым можно разобрать этот вопрос. Уточни время рождения в профиле.';
  const sign = point.sign;
  if (example) return introduceExample(illustration || (conversation ? relationshipDialogue(sign,previous) : conversationScene(sign,previous,topic === 'care' ? 'Такой маленький жест и есть забота.' : 'В такой момент легко почувствовать, что рядом свой человек.')));
  if (plain) return topic === 'care'
    ? `Это про готовность ${CARE_EXAMPLES[sign]}. У другого человека остаётся ощущение, что его услышали.`
    : `Речь о том, с кем легко быть собой. Здесь особенно ценен человек, который ${PARTNER_BEHAVIOUR[sign]}.`;
  if (explainChart && point.house && length !== 'detailed') {
    return `${placement(point)} в ${point.house}-м доме. По знаку здесь читаются ${QUALITIES[sign]}. Дом добавляет бытовую деталь: для двоих может быть важно ${PAIR_ACTIVITIES[point.house]}.`;
  }
  if (explainChart && !point.house && length === 'short') return `В карте ${placement(point)}. Даже без точного времени рождения знак известен. Его тема в отношениях — ${QUALITIES[sign]}.`;
  const perspective = selected ? 'Человеку из выбранного профиля' : 'Тебе';
  const opening = topic === 'care' ? `Один из способов показать заботу — ${CARE_EXAMPLES[sign]}.`
    : `${perspective} может быть особенно хорошо рядом с тем, кто ${PARTNER_BEHAVIOUR[sign]}.`;
  if (length === 'short') return `${opening} В карте на это указывает ${placement(point)}.`;
  if (length !== 'detailed' && !explainChart) {
    const basis = topic === 'care'
      ? `В карте ${placement(point)} — отсюда эта деталь про ${point.key === 'moon' ? 'поддержку в повседневных мелочах' : 'то, как выражается симпатия'}.`
      : `В карте ${placement(point)}. В этой трактовке важны ${QUALITIES[sign]}.`;
    return illustration ? opening+'\n\n'+introduceExample(illustration)+' '+basis : opening+' '+basis;
  }
  const other = needs.find(p => p.key !== point.key && ['venus', 'moon'].includes(p.key));
  const scene = (!explainChart && illustration) || sceneFor(sign);
  const detail = previous.includes(scene) ? 'У того примера есть продолжение. Бывает, человек сразу откликается, а бывает, возвращается к разговору только вечером. Уже то, что ему оставили такую возможность, может много значить.' : introduceExample(scene);
  let text = `${opening}\n\n${detail} ${topic === 'care' ? 'Иногда именно этот маленький жест и запоминается надолго.' : 'Здесь важен сам отклик: человек услышал, что происходит, и нашёл время побыть рядом.'}\n\nВ карте ${placement(point)}. С этим положением связывают ${QUALITIES[sign]}.`;
  if (other && other.sign !== sign) text += ` ${placement(other)} добавляет ещё один штрих: в ответ особенно ценится, когда человек ${PARTNER_BEHAVIOUR[other.sign]}.`;
  return text + (topic === 'care'
    ? '\n\nВспомни недавний разговор с близким человеком. Что именно помогло ему в тот день? Иногда это совсем маленький жест, к которому хочется вернуться.'
    : '\n\nМожно вспомнить момент, когда рядом с человеком было легко оставаться собой. Как он отреагировал на просьбу или несогласие? В таких деталях проще заметить, какие качества действительно ценны в паре.');
}

const PARTNER_TARGETS = [
  ['sibling','female','сестре','сестры'], ['sibling','male','брату','брата'],
  ['parent','female','маме|матери','мамы|матери'], ['parent','male','папе|отцу','папы|отца'],
  ['child','female','дочери','дочери'], ['child','male','сыну','сына'],
  ['other','female','подруге','подруги'], ['other','male','другу','друга'],
  ['partner','female','жене','жены'], ['partner','male','мужу','мужа'],
].map(([relation,gender,dative,genitive]) => ({relation,gender,pattern:new RegExp(
  `(?<!\\p{L})(?:(?:(?:моей|моему|нашей|нашему)\\s+)?(?:${dative})|для\\s+(?:(?:моей|моего|нашей|нашего)\\s+)?(?:${genitive}))(?!\\p{L})`, 'iu')}));

export function readingOwnerClarification(question, owner, topic) {
  const askedAbout = question.replace(/(?:подскажи|скажи|расскажи|объясни|покажи)\s+мне(?!\p{L})/giu,'');
  const self = /(?<!\p{L})(?:мне|меня|я\s+(?:обычно\s+)?(?:выражаю|проявляю|показываю)|мо[йя]\s+(?:идеальн\p{L}*|партн[её]р\p{L}*|спутни\p{L}*)|по\s+моей\s+(?:натальной\s+)?карте)(?!\p{L})/iu.test(askedAbout);
  const target = PARTNER_TARGETS.find(item => item.pattern.test(question));
  // «Её карта» identifies whose chart this is; «посмотреть её подробнее»
  // may simply refer to an earlier idea and must not select a different person.
  const pronoun = [
    /(?:по|в)\s+(его|е[её])\s+(?:натальной\s+)?карте(?!\p{L})/iu,
    /(?:для|у)\s+(него|не[её])\s+(?:(?:особенно|в\s+отношениях)\s+)?(?:важно|подходит|работа|профессия|карьера)/iu,
    /(?<!\p{L})(он|она)\s+(?:обычно\s+)?(?:выражает|проявляет|показывает|работает|строит\s+карьеру)/iu,
    /(?<!\p{L})(ему|ей)\s+(?:нужен|нужна|подойд[её]т|подходит|работать|важно|расти|стоит\s+работать)/iu,
    /(?:нужен|нужна|подойд[её]т|подходит)\s+(ему|ей)(?!\p{L})/iu,
  ].map(pattern=>pattern.exec(askedAbout)?.[1]).find(Boolean)?.toLowerCase();
  const targetGender = pronoun && (/^(?:ей|она|е[её]|не[её])$/u.test(pronoun) ? 'female' : 'male');
  if (owner.kind === 'unknown' || owner.kind === 'selected' && self) {
    if (topic === 'career') return 'Сейчас открыт другой профиль. Чтобы разобрать свою работу по карте, выбери свой профиль. Для разбора выбранного человека уточни, что вопрос о нём.';
    return 'Сейчас открыт другой профиль. Чтобы разобрать, какой партнёр подходит именно тебе, выбери свою карту. Для разбора выбранного профиля уточни, что вопрос о нём.';
  }
  if (target && (owner.relation !== target.relation || owner.gender !== target.gender)
      || targetGender && (owner.kind !== 'selected' || owner.gender && owner.gender !== targetGender)) {
    if (topic === 'career') return 'Для этого вопроса нужна карта человека, о работе которого ты спрашиваешь. Выбери его профиль в разделе «Близкие люди».';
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
