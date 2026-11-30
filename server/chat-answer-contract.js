import {namedChartPoints,calculatedPointMeaning} from './chart-answer-check.js';
import {wantsNoAstroTerms,asksForMeaning,isNatalOverview} from './chat-topics.js';
import {chatIntent} from './chat-intent.js';
import {methodicReference} from './methodic-reference.js';
import {explicitThirdPersonGender,foreignChartReference,positionQuestionWording,pronounPositionReference} from './chat-subject.js';
import {calculatedFactAnswer} from './chat-fact-answers.js';
import {POINT_NAMES} from './astro-chart.js';

const PLANETS=/солнц|лун[ауы]|меркур|венер|марс|юпитер|сатурн|уран|нептун|плутон|асцендент|куспид|секстил|квадрат|оппозиц|тригон|(?<!\p{L})трин(?!\p{L})|\bASC\b|\bMC\b|(?:\d+[-\p{L}]*|перв\p{L}*|втор\p{L}*|трет\p{L}*|четв[её]рт\p{L}*|пят\p{L}*|шест\p{L}*|седьм\p{L}*|восьм\p{L}*|девят\p{L}*|десят\p{L}*|одиннадцат\p{L}*|двенадцат\p{L}*)\s+дом|(?<!\p{L})(?:Овен|Овне|Овна|Телец|Тельце|Тельца|Близнец\p{L}*|Рак|Раке|Рака|Лев|Льве|Льва|Дева|Деве|Девы|Весы|Весах|Весов|Скорпион\p{L}*|Стрелец|Стрельц\p{L}*|Козерог\p{L}*|Водолей|Водоле\p{L}*|Рыбы|Рыбах)(?!\p{L})/iu;
const OWN=/(?<!\p{L})(?:мой|моя|моё|мое|мои|моих|моей|у\s+меня)(?!\p{L})/iu;

// No inference can transfer a position to a second person. A selected family
// profile is a different input contract; mixed owners still need clarification.
export function foreignChartClarification(question,forecast,chart){
 if(forecast?.subject&&!chart?.partner&&(isNatalOverview(question.split('\nУточнение: ')[0])||/кто\s+я\s+по\s+гороскопу|мой\s+знак|(?:мой|моя|моё|мое|мои)\s+(?:Марс|Венер|Лун|Солнц|Меркур|Юпитер|Сатурн|Уран|Нептун|Плутон|асцендент|натальн\p{L}*\s+карт)/iu.test(question)))
  return 'Сейчас выбран профиль близкого человека, а вопрос звучит о тебе. Выбери свой профиль для разбора своей карты или уточни, что вопрос относится к выбранному человеку.';
 if(!foreignChartReference(question)
   || /если|в\s+примере|объясни\s+(?:моей\s+)?сестре/iu.test(question))return null;
 const relation=/сестр|брат/iu.test(question)?'sibling':/матер|мам|отца|пап/iu.test(question)?'parent':/сына|дочери|реб[её]нк/iu.test(question)?'child':/мужа|жены|партн[её]ра/iu.test(question)?'partner':'other';
 const mixed=/(?<!\p{L})(?:мой|моя|моё|мое|мои)\s+(?:Марс|Венер|Лун|Солнц|Меркур|Юпитер|Сатурн|Уран|Нептун|Плутон|асцендент)/iu.test(question);
 if(chart?.partner&&relation==='partner'&&/совместим|сравни|подходим/iu.test(question))return null;
 const pronounOnly=pronounPositionReference(question)&&!/(?:сестры|брата|матери|мамы|отца|папы|сына|дочери|реб[её]нка|подруги|друга|коллеги|мужа|жены|партн[её]ра)/iu.test(question);
 const expectedGender=pronounOnly?explicitThirdPersonGender(question):/сестры|матери|мамы|дочери|подруги|жены/iu.test(question)?'female'
   :/брата|отца|папы|сына|друга|мужа/iu.test(question)?'male':null;
 const selected=forecast?.subject??(chart?.subject?.kind==='selected'?chart.subject:null);
 const selectedGender=selected?.gender??(/сестра|мама|мать|дочь|жена|подруга/iu.test(selected?.label??'')?'female':/брат|папа|отец|сын|муж|друг(?!а)/iu.test(selected?.label??'')?'male':null);
 if(pronounOnly&&!mixed) {
  if(selected?.relation&&expectedGender&&selectedGender===expectedGender)return null;
  if(selected?.relation&&!selectedGender)return 'Ты имеешь в виду человека из открытой карты? Уточни, о ком речь, или выбери нужный профиль в разделе «Близкие люди».';
  return 'О ком именно ты спрашиваешь? Выбери нужного человека в разделе «Близкие люди», чтобы я могла посмотреть положение в его карте.';
 }
 if(selected?.relation===relation&&!mixed&&(!expectedGender||selectedGender===expectedGender))return null;
 return 'Для положений другого человека нужны его данные рождения и выбранный профиль. Сейчас нельзя переносить на него твою карту. Выбери нужного человека в разделе «Близкие люди»; если вопрос сразу о двух людях, уточни, какой показатель для кого разобрать.';
}

export function knownServiceReply(question){
 if(chatIntent(question)!=='service'&&!/настройк\p{L}*\s+просмотр\p{L}*\s+планет/iu.test(question))return null;
 if(/планет|марс|венер|лун|солнц|натальн/iu.test(question)&&/где|посмотр|отображ|включ|настройк/iu.test(question))
  return 'Открой «Твоя натальная карта» и нажми на планету или знак: появится пояснение положения. Если карта не открывается или нужный элемент не виден, напиши, что именно показано на экране. Отсутствие элемента на экране само по себе не означает, что его нет в расчёте.';
 return null;
}

export function selectedPositionAnswer(question,forecast,chart){
 const wording=positionQuestionWording(question);
 const location=/(?<!\p{L})(где|в\s+каком\s+(знаке|доме))(?!\p{L})/iu.exec(wording);
 if(!location||!forecast?.subject||!foreignChartReference(question)||foreignChartClarification(question,forecast,chart)||chart?.partner)return null;
 const keys=namedChartPoints(question);
 if(keys.length!==1)return null;
 if(/транзит|сегодня|завтра|на\s+небе/iu.test(question))return null;
 const allowed=new Set('а и хорошо где планета планеты моей моего нашей нашего сестры брата матери мамы отца папы сына дочери ребёнка ребенка подруги друга коллеги мужа жены партнера партнёра в во каком знаке доме у него неё нее её ее его натальной карте гороскопе пожалуйста'.split(' '));
 if(!wording.match(/[\p{L}\p{N}]+/gu)?.every(w=>allowed.has(w.toLowerCase())||namedChartPoints(w).includes(keys[0])))return null;
 if(/(?<!\p{L})сейчас(?!\p{L})/iu.test(question) && !/натальн\p{L}*\s+карт|карт\p{L}*\s+рождения/iu.test(question))
   return 'Ты спрашиваешь, где планета была при рождении или где она находится сегодня? Это два разных положения.';
 const pointName=POINT_NAMES[keys[0]];
 const requested=location[2]?`В каком ${location[2].toLowerCase()} мой ${pointName}?`:`Где мой ${pointName} в натальной карте?`;
 const answer=calculatedFactAnswer(chart,requested);
 return answer?`В выбранной карте: ${answer}`:null;
}

export function unsupportedStrategyReply(question,chart,materials,history){
 if(!/стратеги/iu.test(question)||!/котик|котика|тигр|камень|камня|молни|гармони/iu.test(question))return null;
 if(OWN.test(question)&&chart?.money?.strategy?.includes('не определяется'))
  return 'По доступному расчёту твоя финансовая стратегия однозначно не определяется. Поэтому я не могу назвать её «котиком» или другим типом. Для личного вывода нужно уточнить исходные показатели методики.';
 const sources=[...materials.map(m=>m.text??''),...(methodicReference(question,history)?.entries??[]).map(e=>e.text)].join('\n');
 const stem=/котик|котика/iu.test(question)?/котик/iu:/тигр/iu.test(question)?/тигр/iu:/камень|камня/iu.test(question)?/кам[еня]/iu:/молни/iu.test(question)?/молни/iu:/гармони/iu;
 return stem.test(sources)?null:'В доступных материалах нет проверенного описания этой стратегии. Не буду придумывать её значение. Пришли формулировку из материала — объясню её простыми словами.';
}

export function answerContractProblems(answer,{message,visitorGender,forecast,chart,history=[]}){
 const issues=[];
 if(wantsNoAstroTerms(message)&&PLANETS.test(answer))issues.push('Ответ должен обходиться без астрологических терминов, домов и названий планет.');
 if(asksForMeaning(message)&&(PLANETS.test(answer)||/управител|астрологическ\p{L}*\s+методик|это\s+вопрос\s+о\s+значении|можно\s+объяснить,\s+как\s+этот\s+показатель/iu.test(answer)))issues.push('Объясни мысль предыдущего ответа на обычном примере без планет, знаков и домов.');
 const opening=answer.replace(/^\s*Привет[!.,]?\s*/iu,'').split(/[.!?\n]/u)[0];
 if(isNatalOverview(message)&&(PLANETS.test(opening)||/главное\s*[—–:,-]?\s*(?:то,\s*)?что\s+(?:в\s+ней\s+)?(?:показывается|показано|видно)(?:\s*$|[.!?,])|ты\s+(?:всегда|никогда|точно|однозначно)|тебе\s+(?:всегда|обязательно)\s+нуж/iu.test(opening)))issues.push('Начни с конкретного примера или возможной особенности в повседневной жизни. Оставь место человеку узнать себя. Показатель карты назови после этого.');
 // Only direct address, not adjectives describing a planet, quoted term or third person.
 const direct=answer.replace(/«[^»]*»|“[^”]*”|"[^"\n]*"/gu,' ');
 const userWords=[...history.filter(r=>r.role==='user').map(r=>r.content),message].join('\n');
 const selected=chart?.subject?.kind==='selected'||Boolean(forecast?.subject?.relation);
 const familyHistory=/детств|с\s+малых\s+лет|родител|рос(?:ла)?\s+в\s+семье/iu;
 const pressures=[/контрол/iu,/критик/iu,/ругал/iu,/требова/iu,/отверга/iu,/наказыва/iu,/запреща/iu,/не\s+хвалили/iu,/не\s+поддерживали/iu,/не\s+принимали/iu];
 const ownerWords=selected?/(?<!\p{L})(?:его|е[её]|ему|ей|он|она)(?!\p{L})/iu:/(?<!\p{L})(?:я|меня|мне|мои|мо[её]м)(?!\p{L})/iu;
 const disclosed=userWords.match(/[^.!?\n]+[.!?]?/gu)?.filter(s=>familyHistory.test(s)&&ownerWords.test(s)
   && !/\?|(?<!\p{L})(?:разве|если|вдруг|никогда|не)(?!\p{L})/iu.test(s))??[];
 const invented=direct.split(/[.!?\n]/u).some(s=>familyHistory.test(s)
   && !/^\s*(?:например,\s*)?(?:если|представь|допустим|у\s+некоторых\s+людей)(?!\p{L})/iu.test(s)
   && pressures.some(theme=>theme.test(s)&&!disclosed.some(fact=>theme.test(fact))));
 if(invented)issues.push('Не додумывай факты о воспитании и семейной истории человека. Объясни мысль на обычном примере из настоящего.');
 if(selected && !chart?.partner && !chart?.partnerMissing && /(?:в\s+твоей\s+(?:натальной\s+)?карте|одна\s+из\s+твоих\s+сильных\s+сторон|у\s+тебя\s+(?:Солнце|Луна|Меркурий|Венера|Марс|Юпитер|Сатурн|асцендент)|тебе\s+(?:подходит|подойдёт|легче|проще|особенно\s+важно)|ты\s+(?:выражаешь|проявляешь|ценишь|склоняешься))(?!\p{L})/iu.test(direct))
   issues.push('Опиши качества владельца выбранной карты в третьем лице. Обращение к собеседнику допустимо для вопроса или предложения поговорить с этим человеком.');
 const solitude=direct.split(/[.!?\n]/u).some(sentence=>/(?:хочется|можно|попробуй|важно|нужно|стоит)[^.!?\n]{0,40}(?:побыть|остаться)\s+(?:одной|одним)(?!\p{L}|\s+(?:целым|из)(?!\p{L}))/iu.test(sentence)
   && !/(?<!\p{L})(?:ей|ему|она|он|сестре|брату|маме|папе|подруге|другу|партн[её]ру|женщине|мужчине|девушке|парню|реб[её]нку|человеку)(?!\p{L})/iu.test(sentence));
 const gendered=solitude||/(?<!\p{L})ты\s+(?:\p{L}+\s+){0,2}(?:вежлив(?:ая|ый)|гармоничн(?:ая|ый)|тревожн(?:ая|ый)|чутк(?:ая|ий)|творческ(?:ая|ий)|прям(?:ая|ой)|активн(?:ая|ый)|добрая|добрый|чувствительн(?:ая|ый)|сильн(?:ая|ый)|мягк(?:ая|ий)|осторожн(?:ая|ый)|собранн(?:ая|ый)|одна|один|ввела|вв[её]л|указала|указал|готова|готов|должна|должен)(?![\p{L}(])/iu.test(direct)
   || /(?<!\p{L})ты\s+(?:\p{L}+\s+){0,2}(?:(?:могла|мог)\s+бы|холодна|холоден)(?!\p{L})/iu.test(direct)
   || /(?:^|[.!?\n])\s*(?:тебе\s+)?(?:не\s+)?(?:нужно|надо|обязательно|стоит)\s+быть\s+(?:(?:очень|слишком|такой|таким)\s+)?(?:идеальной|идеальным|хорошей|хорошим|сильной|сильным|удобной|удобным)(?:\s+(?:и|или)\s+(?:идеальной|идеальным|хорошей|хорошим|сильной|сильным|удобной|удобным))*(?!\p{L})(?=\s*(?:$|[.!?,;:]|чтобы(?!\p{L})|(?:подругой|другом|женщиной|мужчиной|девушкой|парнем)(?!\p{L})))/iu.test(direct);
 const assumedGender=/(?<!\p{L})(?:ты\s+(?:(?:уже|тоже|самостоятельно|вроде|очень|это)\s+){0,2}(?:сам|сама|ценна|ценен|уловил[аи]?|услышал[аи]?|устал[аи]?)|(?:от\s+чего|чего|насколько)\s+(?:ты\s+)?устал[а]?)(?!\p{L})/iu.test(direct);
 if(visitorGender==null&&!selected&&!/(?:я\s+(?:родилась|родился|женщина|мужчина)|я\s+(?:была|был)|мне\s+как\s+(?:женщине|мужчине))/iu.test(userWords)
   && (gendered||assumedGender))issues.push('Пол человека неизвестен: используй нейтральные формулировки без родовых обращений, оценок вроде «идеальной подругой» и глаголов прошедшего времени о собеседнике.');
 return issues;
}

export function relationshipTimingReply(question){
 return /когда|в\s+каком\s+возрасте|через\s+сколько|в\s+каком\s+году/iu.test(question)&&/встреч\p{L}*\s+(?:(?:сво\p{L}*|мо\p{L}*|будущ\p{L}*|с)\s+){0,2}(?:партн[её]р|любовь|мужа|жену)|выйду\s+замуж|женюсь/iu.test(question)
  ?'По натальной карте нельзя надёжно назвать дату встречи партнёра или возраст вступления в отношения. Можно обсудить, каких отношений тебе хочется и где в твоей жизни есть возможность знакомиться. Ты сейчас ищешь отношения или уже есть человек, с которым хочется сблизиться?':null;
}

export function plainLanguageFallback(chart,question,length='medium'){
 const key=namedChartPoints(question)[0]??'sun';
 const topics={sun:'важные цели',moon:'поддержка и ощущение спокойствия',mercury:'общение и обучение',venus:'симпатия и ценности',mars:'инициатива и действия',jupiter:'поиск смысла и новый опыт',saturn:'ответственность и границы',asc:'первое впечатление',mc:'профессиональные цели'};
 const meaning=key==='sun'?calculatedPointMeaning(chart,'sun'):null;
 const text=meaning??`Здесь тема для размышления — ${topics[key]??'то, как ты воспринимаешь перемены'}. Это не готовое описание твоего характера. Вспомни недавнюю ситуацию: что помогло, а что хотелось бы сделать иначе?`;
 return text+(length==='detailed'?' Например, вспомни недавний разговор или рабочую задачу: какую цель ты ставишь, что получилось и где возникла трудность? Сравни описание со своими поступками. Если оно не подходит, не нужно искать подтверждение любой ценой. Полезнее назвать один конкретный вопрос и разобрать обстоятельства: твои действия, доступные возможности и то, что можно попробовать иначе. Так разговор поможет обдумать ситуацию, а не назначит тебе характер или будущее.':'');
}
