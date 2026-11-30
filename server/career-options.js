// Each option describes an ordinary task a visitor can actually try.
const ROLES = [
  {name:'Дизайн', match:/дизайн(?:ер)?(?:ом|а|у|е|ы|ов|ство|стве)?/iu, task:'набросать два варианта экрана и посмотреть, каким удобнее пользоваться', hard:'правки бывают противоречивыми. Кто-то просит сделать ярче, а тому, кто пользуется экраном, важнее быстро найти кнопку', strengths:['Телец','Весы','Лев','Рыбы']},
  {name:'Аналитика', match:/аналитик(?:ой|ою|и|у|е|ом|а)?/iu, task:'разобрать, на каком шаге люди бросают заказ, и проверить причину по цифрам', hard:'данные часто неполные. Придётся отделить совпадение от причины и объяснить, какую проверку стоит сделать дальше', strengths:['Дева','Скорпион','Козерог','Водолей']},
  {name:'Маркетинг', match:/маркет(?:инг|олог)(?:ом|а|у|е)?/iu, task:'поговорить с двумя покупателями и придумать, как рассказать им про один продукт', hard:'приходится проверять догадки о людях. Удачная на бумаге идея может совсем их не заинтересовать', strengths:['Близнецы','Весы','Лев']},
  {name:'Разработка', match:/разработ(?:ка|ки|ке|ку|кой|чик(?:ом|а)?)|программи(?:рование|рованием|ст(?:ом|а)?)/iu, task:'автоматизировать одно повторяющееся действие и проверить решение на реальных данных', hard:'после первого рабочего варианта ещё предстоит разобраться, где он ломается и почему', strengths:['Дева','Козерог','Водолей']},
  {name:'Преподавание', match:/преподав(?:ани(?:е|и|ем|я)|ател(?:ь|ем|я))|учител(?:ь|ем|я)/iu, task:'объяснить новичку один приём и посмотреть, сможет ли он повторить его самостоятельно', hard:'к одному и тому же вопросу приходится возвращаться с разными примерами', strengths:['Близнецы','Рак','Стрелец']},
];
const CHOICE_PAIRS = {
  projectRole: [
    /(?:вести|веду|руководить|руковожу|координировать|возглавить|возглавлять|управлять)\s+(?:(?:весь|всем|новым|небольшой|своей)\s+)?(?:проект|команд)|руководител\p{L}*\s+(?:проекта|команды)/iu,
    /в\s+одиночку|самостоятельн(?:о|ая|ую|ой)|без\s+команды|индивидуальн\p{L}*\s+(?:работ|задач)|(?:сам(?:ому|ой)|одн(?:ому|ой))\s+(?:браться|взяться|делать|решать|выполнить|выполнять|работать)|(?:браться|взяться|работать|делать|решать|выполнять)(?:\s+(?:над|за))?(?:\s+(?:задач\p{L}*|проект\p{L}*|дел\p{L}*))?\s+(?:одн(?:ому|ой)|сам(?:ому|ой))/iu,
  ],
  creativeProject: [
    /(?<!\p{L})(?:подкаст\p{L}*|аудиопередач\p{L}*)(?!\p{L})/iu,
    /заняти\p{L}*\s+с\s+(?:учениками|людьми|группой|детьми|взрослыми|ребятами)|(?:давать|вести|проводить)\s+(?:индивидуальные\s+)?(?:занятия|уроки)|преподава\p{L}*|репетиторств\p{L}*|(?:обучать|учить)\s+(?:людей|других|учеников|школьников)/iu,
  ],
  discussionStyle: [
    /(?:спорить|говорить|обсуждать|проговаривать)\s+вслух|(?:сразу|с\s+ходу|на\s+ходу)\s+(?:отве[тч]|говор|высказ|сказ|обсуд|возраз|спор)|(?:отве[тч]\p{L}*|высказаться|сказать|говорить|спорить|обсудить)\s+(?:сразу|на\s+ходу)/iu,
    /(?:обдумать|обдумывать|подумать|поразмыслить|помолчать|осмыслить)|взять\s+паузу|собраться\s+с\s+мыслями|разобраться\s+в\s+мыслях|медл(?:ю|ить|ит)\s+(?:перед|с\s+ответом)|(?:не\s*сразу|не\s+спеш\p{L}*)\s+(?:отве[тч]|возраж|спор|говор)|сначала\s+(?:выслушать|сделать\s+паузу)/iu,
  ],
};
const PERSONAL = /(?<!\p{L})(?:мне|меня|ему|ей|него|не[её]|хочу|выбираю|этому\s+человеку|по\s+(?:(?:моей|его|е[её]|натальной)\s+)*карте|кем\s+(?:стать|быть))(?!\p{L})/iu;

function comparesPair(topic, left, right) {
  const [first,second]=left.index<=right.index ? [left,right] : [right,left];
  const between=topic.slice(first.index+first[0].length,second.index);
  if (/[.!?…;\n]/u.test(between)) return false;
  if (/(?<!\p{L})(?:или|либо)(?!\p{L})/iu.test(between)) return true;
  if (!/(?<!\p{L})(?:и|с|со)(?!\p{L})/iu.test(between)) return false;
  const before=topic.slice(0,first.index).split(/[.!?…;\n]/u).at(-1);
  const after=topic.slice(second.index+second[0].length);
  return /(?<!\p{L})(?:между|сравни(?:ть|вать|ваю|те)?)(?!\p{L})/iu.test(before)
    || /^[\s.:!?—–,-]*(?:(?:как|можно|как\s+можно|давай|помоги)\s+)?сравни(?:ть|те)?\s+(?:их|оба|эти\s+(?:профессии|варианты|направления|идеи))(?!\p{L})/iu.test(after);
}

export function personalChoiceKind(question,{requirePersonal=true}={}) {
  const topic=String(question).split('\nУточнение: ',1)[0];
  const firstPersonReading=/(?<!\p{L})я(?!\p{L})/iu.test(topic) && /на\s+(?:(?:моей|натальной)\s+)*карте/iu.test(topic);
  if (requirePersonal && !PERSONAL.test(topic) && !firstPersonReading) return null;
  for (const [kind,patterns] of Object.entries(CHOICE_PAIRS)) {
    const [left,right]=patterns.map(pattern=>pattern.exec(topic));
    if (left && right && comparesPair(topic,left,right)) return kind;
    // In «не сразу отвечать ... или сразу высказаться» the quick-response
    // phrase also occurs on the first side inside a negation.
    if (kind==='discussionStyle' && left && right) {
      for (const clause of topic.split(/[.!?…;\n]/u)) {
        const sides=clause.split(/(?<!\p{L})(?:или|либо)(?!\p{L})/iu);
        if (sides.length===2 && patterns.some((p,i)=>p.test(sides[0])&&patterns[1-i].test(sides[1]))) return kind;
      }
    }
  }
  return null;
}

const FOCUSED_EVIDENCE = /^(?:(?:а|и|ну)\s+)?(?:какой|какое|назови|покажи|выбери)\s+(?:(?:только|всего|ровно|один|одно|главный|главное|конкретный|конкретное)\s+){0,4}(?:показатель|положение)(?:\s+(?:в\s+(?:моей|его|е[её]|этой)\s+карте|карты|на\s+это\s+указывает|это\s+(?:объясняет|показывает|подтверждает)))*[?.!…]*$/iu;
const OPTION_DIFFICULTY = /^(?:(?:а|и|ну)\s+)?(?:что\s+(?:(?:там|может|будет|быстрее\s+всего|особенно|меня|его|е[её])\s+){0,3}(?:утомля|выматыва|утомит|трудн|сложн)|какие\s+(?:трудности|сложности)|(?:что|от\s+чего)\s+[^.!?]{0,25}(?:устать|уставать))[^.!?]{0,65}[?!.…]*$/iu;
const DIALOGUE_EXAMPLE = /^(?:(?:а|и|ну|тогда|теперь)\s+){0,2}(?:объясни|расскажи|поясни|покажи|можно|дай|приведи)\s+(?:(?:об\s+этом|это|подробнее|подробно|разв[её]рнуто|на|конкретном|обычном)\s+){0,4}пример(?:е)?\s+(?:разговора|диалога|переписки)(?:\s+с\s+(?:другом|подругой|близким|коллегой))?[.!?…]*$/iu;
const PROJECT_FOCUS=/^(?:(?:а|и|ну)\s+)?(?:(?:что\s+)?насч[её]т\s+|как\s+(?:тогда\s+)?с\s+|если\s+(?:взять|выбрать|попробовать)\s+|на\s+|в\s+)?(подкаст\p{L}*|урок\p{L}*|заняти\p{L}*(?:\s+с\s+учениками)?|преподавани\p{L}*)[?.!…]*$/iu;
export function focusedProject(message) {
  const noun=PROJECT_FOCUS.exec(message.trim())?.[1];
  return noun ? (/^подкаст/iu.test(noun)?'podcast':'lessons') : null;
}

export function choiceFollowUp(message, topic=null) {
  const text=String(message).trim();
  if (FOCUSED_EVIDENCE.test(text)) return !topic || Boolean(personalChoiceKind(topic)||careerOptions(topic));
  if (DIALOGUE_EXAMPLE.test(text)) return !topic || personalChoiceKind(topic)==='discussionStyle';
  if (focusedProject(text)) return !topic || personalChoiceKind(topic)==='creativeProject';
  if (!OPTION_DIFFICULTY.test(text)) return false;
  if (!topic) return true;
  const kind=personalChoiceKind(topic);
  if (kind) return CHOICE_PAIRS[kind].some(pattern=>pattern.test(text));
  return careerOptions(topic)?.some(option=>option.match.test(text)) ?? false;
}

export function asksForSingleIndicator(question) {
  return /(?:один|одно|единственн\p{L}*)\s+(?:(?:главн\p{L}*|конкретн\p{L}*)\s+)?(?:показател|положени)/iu.test(question);
}

export function careerOptions(question,{requirePersonal=true}={}) {
  const topic = String(question).split('\nУточнение: ',1)[0].toLowerCase();
  if (!/(?<!\p{L})(?:между|или|либо|сравни(?:ть|вать|ваю|те)?)(?!\p{L})/u.test(topic)
    || (requirePersonal && !PERSONAL.test(topic))) return null;
  const matches = ROLES.map(role=>({role, match:new RegExp('(?<!\\p{L})(?:'+role.match.source+')(?!\\p{L})','iu').exec(topic)}))
    .filter(item=>item.match).sort((a,b)=>a.match.index-b.match.index);
  if (matches.length!==2) return null;
  const [first,second] = matches;
  return comparesPair(topic, first.match, second.match) ? [first.role,second.role] : null;
}


export function personalCareerComparison(question) {
  const topic = String(question).split('\nУточнение: ',1)[0];
  return Boolean(personalChoiceKind(topic)||careerOptions(topic)) || /(?<!\p{L})(?:между|или|либо)(?!\p{L})/iu.test(topic)
    && /выб[ор]|выбира|сравн|ближе|подойд[её]т|подходит|кем\s+(?:быть|стать)|по\s+(?:моей\s+)?карте/iu.test(topic)
    && /(?:професси|карьер|работ[ауые]|направлени|кем\s+(?:быть|стать))/iu.test(topic)
    && /(?<!\p{L})(?:мне|ему|ей|выбираю|хочу\s+выбрать|по\s+(?:(?:моей|его|е[её]|натальной)\s+)*карте)(?!\p{L})/iu.test(topic);
}
