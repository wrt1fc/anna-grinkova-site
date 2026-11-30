// Each option describes an ordinary task a visitor can actually try.
const ROLES = [
  {name:'Дизайн', match:/дизайн(?:ер)?(?:ом|а|у|е|ы|ов|ство|стве)?/iu, task:'набросать два варианта экрана и посмотреть, каким удобнее пользоваться', hard:'правки бывают противоречивыми. Кто-то просит сделать ярче, а тому, кто пользуется экраном, важнее быстро найти кнопку', strengths:['Телец','Весы','Лев','Рыбы']},
  {name:'Аналитика', match:/аналитик(?:ой|ою|и|у|е|ом|а)?/iu, task:'разобрать, на каком шаге люди бросают заказ, и проверить причину по цифрам', hard:'данные часто неполные. Придётся отделить совпадение от причины и объяснить, какую проверку стоит сделать дальше', strengths:['Дева','Скорпион','Козерог','Водолей']},
  {name:'Маркетинг', match:/маркет(?:инг|олог)(?:ом|а|у|е)?/iu, task:'поговорить с двумя покупателями и придумать, как рассказать им про один продукт', hard:'приходится проверять догадки о людях. Удачная на бумаге идея может совсем их не заинтересовать', strengths:['Близнецы','Весы','Лев']},
  {name:'Разработка', match:/разработ(?:ка|ки|ке|ку|кой|чик(?:ом|а)?)|программи(?:рование|рованием|ст(?:ом|а)?)/iu, task:'автоматизировать одно повторяющееся действие и проверить решение на реальных данных', hard:'после первого рабочего варианта ещё предстоит разобраться, где он ломается и почему', strengths:['Дева','Козерог','Водолей']},
  {name:'Преподавание', match:/преподав(?:ани(?:е|и|ем|я)|ател(?:ь|ем|я))|учител(?:ь|ем|я)/iu, task:'объяснить новичку один приём и посмотреть, сможет ли он повторить его самостоятельно', hard:'к одному и тому же вопросу приходится возвращаться с разными примерами', strengths:['Близнецы','Рак','Стрелец']},
];
export function careerOptions(question) {
  const topic = String(question).split('\nУточнение: ',1)[0].toLowerCase();
  if (!/(?<!\p{L})(?:между|или|либо|сравни(?:ть|вать|ваю|те)?)(?!\p{L})/u.test(topic)
    || !/(?<!\p{L})(?:мне|ему|ей|хочу|выбираю|по\s+(?:(?:моей|его|е[её]|натальной)\s+)*карте|кем\s+(?:стать|быть))(?!\p{L})/u.test(topic)) return null;
  const matches = ROLES.map(role=>({role, match:new RegExp('(?<!\\p{L})(?:'+role.match.source+')(?!\\p{L})','iu').exec(topic)}))
    .filter(item=>item.match).sort((a,b)=>a.match.index-b.match.index);
  if (matches.length!==2) return null;
  const [first,second] = matches;
  const between = topic.slice(first.match.index+first.match[0].length,second.match.index);
  if (/[.!?…;\n]/u.test(between)) return null;
  const explicitAlternative = /(?<!\p{L})(?:или|либо)(?!\p{L})/iu.test(between);
  const before = topic.slice(0,first.match.index).split(/[.!?…;\n]/u).at(-1);
  const comparePair = /(?<!\p{L})(?:между|сравни(?:ть|вать|ваю|те)?)(?!\p{L})/iu.test(before)
    && /(?<!\p{L})(?:и|с|со)(?!\p{L})/iu.test(between);
  const after = topic.slice(second.match.index+second.match[0].length);
  const compareBoth = /^[\s.:!?—–,-]*сравни(?:ть|те)?\s+(?:их|эти\s+(?:профессии|варианты|направления))(?!\p{L})/iu.test(after);
  return explicitAlternative || comparePair || compareBoth ? [first.role,second.role] : null;
}


export function personalCareerComparison(question) {
  const topic = String(question).split('\nУточнение: ',1)[0];
  return Boolean(careerOptions(topic)) || /(?<!\p{L})(?:между|или|либо)(?!\p{L})/iu.test(topic)
    && /выб[ор]|выбира|сравн|ближе|подойд[её]т|подходит|кем\s+(?:быть|стать)|по\s+(?:моей\s+)?карте/iu.test(topic)
    && /(?:професси|карьер|работ[ауые]|направлени|кем\s+(?:быть|стать))/iu.test(topic)
    && /(?<!\p{L})(?:мне|ему|ей|выбираю|хочу\s+выбрать|по\s+(?:(?:моей|его|е[её]|натальной)\s+)*карте)(?!\p{L})/iu.test(topic);
}
