import {POINT_NAMES} from './astro-chart.js';
import {namedChartPoints} from './chart-answer-check.js';
import {foreignChartClarification} from './chat-answer-contract.js';
import {ownPointQuestion, personalFactRequest, positionText} from './chat-fact-answers.js';
import {foreignChartReference} from './chat-subject.js';
import {personalSolarSignQuestion} from './chat-topics.js';

const PERSONAL=/(?<!\p{L})(?:у\s+меня|мо[йяёеию]|моего|моей|моих|моём|моем|для\s+меня)(?!\p{L})/iu;
const RELATIVE=/(?<!\p{L})(?:у\s+н(?:его|е[её])|его|е[её]|сестр\p{L}*|брат\p{L}*|партн[её]р\p{L}*|мам\p{L}*|пап\p{L}*|мужа|жены|сына|дочери)(?!\p{L})/iu;
const ASTRONOMICAL_R=/(?<![\p{L}\p{N}])R(?![\p{L}\p{N}])|ретроград\p{L}*/iu;
const SIGN_ONLY=/^(?:(?:а|и|нет|тогда)\s*[,—:]?\s*)?(?:(?:мне\s+нуж(?:ен|но)|назови|покажи|скажи|напиши|можно)\s+)?(?:(?:только|лишь|просто)\s+(?:знак|название\s+знака)|знак\s+(?:одним\s+словом|без\s+дома)|одним\s+словом)(?:\s*[,—:]?\s*(?:одним\s+словом|без\s+(?:дома|пояснений)|пожалуйста|только\s+знак))*[.!?…]*$/iu;
const BOTH_SIGNS=/лунн\p{L}*.{0,32}солнечн|солнечн\p{L}*.{0,32}лунн/iu;
const BOTH_AGAIN=/(?<!\p{L})(?:оба|два)\s+(?:(?:моих|моих\s+астрологических|этих)\s+)?знака(?!\p{L})/iu;
const BRIEF=/одн(?:им|ом|ой)\s+(?:словом|предложени\p{L}*|фраз\p{L}*)|без\s+(?:пояснений|подробностей)/iu;
const WORDS_FOR_SIGN=new Set('а и тогда скажи назови напиши покажи мне нужен нужна только лишь просто знак знаке название названия у меня моей моего моё мое мой моя каким какой в каком словом одним без дома пояснений подробностей пожалуйста'.split(' '));
const OTHER_TIMING=/транзит|сегодня|завтра|сейчас\s+на\s+небе|прогресси|дирекци|соляр/iu;
const UNKNOWN_TIME=/без\s+(?:(?:точного|указанного)\s+)?(?:времени|час(?:ов|а))|врем[яени].{0,35}(?:примерн|приблизит|неизвестно|не\s+знаю)|не\s+знаю.{0,15}врем/iu;
const COMPARE_TWO=/чем\s+отлич|разниц|в\s+каких\s+знаках|назови|каки[ех]|какой/iu;
const scopeLead=/^(?:(?:а|и|ну|ладно|хорошо|тогда|теперь)[,:]?\s+)*(?:верн[её]мся\s+к\s+(?:моей\s+)?карте|(?:снова\s+)?про\s+меня|(?:другой|новый|ещ[её]\s+один)\s+вопрос|сменим\s+тему)\s*[.!?:,—]+\s*/iu;
const planetName='(?:'+Object.values(POINT_NAMES).join('|')+')';
const signOwner='(?:мо[йяеё]|его|е[её]|у\\s+(?:меня|него|не[её]))';
const ownedPlanet='(?:'+signOwner+'\\s+'+planetName+'|'+planetName+'\\s+у\\s+(?:меня|него|не[её]))';
const signOfPlanet=new RegExp('^(?:на\\s+какой\\s+знак(?:\\s+зодиака)?\\s+указывает\\s+'+ownedPlanet+'|'+ownedPlanet+'\\s+(?:стоит\\s+)?в\\s+каком\\s+знаке(?:\\s+зодиака)?)$','iu');

function directPlanetSign(question) {
  const fragments=question.split(/[.?!…]+/u).map(part=>part.trim()).filter(Boolean);
  const focus=fragments.pop()?.replace(/^(?:(?:а|и|ну|так|кстати|тогда|уточню|подскажи|скажи|пожалуйста)\s*[,:]?\s+)+/iu,'');
  if(!focus||!signOfPlanet.test(focus))return null;
  // Strip conversational introductions only. A second substantive request or
  // an instruction to discuss a hypothetical chart still owns its scope.
  if(!fragments.every(part=>/^(?:[\p{Script=Latin}]{1,15}|(?:нет,?\s*)?(?:давай|скажи|ответь)\s+по-русски|спасибо|хорошо|ладно|понятно|уточню(?:\s+один\s+момент)?|у\s+меня\s+вопрос)$/iu.test(part)))return null;
  return {kind:'signOnly',key:namedChartPoints(focus)[0],anchor:focus,personal:true,compact:true};
}

// Only a completed, adjacent factual turn may supply an omitted planet.
// The name comes from the user's question, never from the generated reply.
function previousTopic(history) {
  for(let i=history.length-1;i>0;i-=2) {
    if(history[i]?.role!=='assistant'||history[i-1]?.role!=='user')break;
    const question=history[i-1].content.trim();
    if(!SIGN_ONLY.test(question))return question;
  }
  return '';
}

export function natalFactTurn(message,history=[]) {
  const question=message.trim();
  const unwrapped=question.replace(scopeLead,'');
  const prior=previousTopic(history);
  const keys=namedChartPoints(question);
  const oneKey=keys.length===1?keys[0]:null;
  if(OTHER_TIMING.test(question))return null;
  const explicitSign=directPlanetSign(question);
  if(explicitSign)return explicitSign;
  if(oneKey && PERSONAL.test(question) && /только|одним\s+словом|без\s+пояснений/iu.test(question) && /знак/iu.test(question)
      && question.match(/\p{L}+/gu).every(word=>WORDS_FOR_SIGN.has(word.toLowerCase())||namedChartPoints(word).includes(oneKey)))
    return {kind:'signOnly',key:oneKey,anchor:question,personal:true,compact:true};
  if(SIGN_ONLY.test(question)) {
    if(!prior && /^одним\s+словом[.!?…]*$/iu.test(question))return null;
    const priorKeys=namedChartPoints(prior);
    const key=directPlanetSign(prior)?.key??(personalSolarSignQuestion(prior)?'sun':priorKeys.length===1 && (ownPointQuestion(prior,'position')||foreignChartReference(prior)) ? priorKeys[0] : null);
    if(!key && !/знак/iu.test(question))return null;
    return {kind:'signOnly',key,anchor:prior,personal:!!key,compact:true};
  }
  if(BOTH_AGAIN.test(question) && BOTH_SIGNS.test(prior) && (PERSONAL.test(prior)||PERSONAL.test(question)))
    return {kind:'both',anchor:prior,personal:true,compact:true};
  if(BOTH_SIGNS.test(question) && /знак/iu.test(question) && COMPARE_TWO.test(question) && PERSONAL.test(question) && !/дом|управител|аспект|как\s+проявля/iu.test(question))
    return {kind:'both',anchor:question,personal:true,compact:BRIEF.test(question)||/только\s+знак/iu.test(question)};
  if(UNKNOWN_TIME.test(question) && /восходящ\p{L}*\s+знак|асцендент/iu.test(question) && !/луна|солнце|меркурий|венера|марс|управител|середин\p{L}*\s+неба/iu.test(question))
    return {kind:'ascTime',approximate:/примерн|приблизит|без\s+точного\s+времени/iu.test(question),personal:false};
  if(UNKNOWN_TIME.test(question) && /что\s+(?:(?:тогда|же|в\s+моей\s+карте)\s+)?можно|что\s+(?:видно|известно)|какие\s+положения/iu.test(question)
      && /карт|рождени/iu.test(question+' '+prior) && !RELATIVE.test(question))
    return {kind:'available',anchor:question,personal:PERSONAL.test(question)||PERSONAL.test(prior)};
  if(/^(?:а\s+)?(?:вообще\s+)?(?:за\s+что\s+(?:в\s+астрологии\s+)?(?:Венера\s+отвечает|отвечает\s+Венера)|что\s+(?:означает|значит|символизирует)\s+Венера)(?:\s+(?:вообще|в\s+астрологии))?[.?!…]*$/iu.test(question))
    return {kind:'venus',personal:false};
  if(ASTRONOMICAL_R.test(question)) {
    if(RELATIVE.test(question)||/почему|влия|отношен|карьер|работ[уае]|когда|следующ|какие\s+планет|управител|аспект|в\s+(?:\d|перв|втор|треть)/iu.test(question))return null;
    if(oneKey && PERSONAL.test(question) && !/что\s+(?:значит|означает)|что\s+такое|это\s+про\s+что/iu.test(question))
      return {kind:'motion',key:oneKey,anchor:question,personal:true};
    if(!oneKey && PERSONAL.test(question) && ASTRONOMICAL_R.test(prior) && /^(?:[аи]\s+)?у\s+меня\s+(?:(?:он|она|тоже)\s+)*ретроградн\p{L}*(?:\s+или\s+нет)?[.?!…]*$/iu.test(question)) {
      const priorKeys=namedChartPoints(prior);
      return {kind:'motion',key:priorKeys.length===1?priorKeys[0]:null,anchor:question,personal:true};
    }
    if(/букв|значок|пометк|обознач|значит|означает|что\s+такое|это\s+про\s+что/iu.test(question))
      return {kind:'motionDefinition',key:oneKey,personal:false};
  }
  if(prior && ASTRONOMICAL_R.test(prior) && PERSONAL.test(question) && !RELATIVE.test(question)
      && /^(?:[аи]\s+)?(?:у\s+меня|мой\s+\p{L}+|моя\s+\p{L}+)\s+(?:(?:он|она|это|тоже|так\s+же)\s*)*(?:так(?:ой|ая)|так|тоже|обычн\p{L}*|прям\p{L}*)?(?:\s+или\s+(?:обычн\p{L}*|прям\p{L}*|нет))?[?!.…]*$/iu.test(question)) {
    const priorKeys=namedChartPoints(prior);
    return {kind:'motion',key:oneKey??(priorKeys.length===1?priorKeys[0]:null),anchor:question,personal:true};
  }
  // A conversational lead sometimes precedes a complete, independent fact request.
  const afterBirth=question.match(/(?:не\s+(?:вв[её]л[аи]?|вводил[аи]?|указывал[аи]?|указал[аи]?).{0,22}(?:рождения|данные))[.!?]\s*(?:ты\s+(?:уже\s+)?знаешь[, ]+)?(.+)$/iu)?.[1];
  const focus=afterBirth??unwrapped;
  if(focus!==question) {
    const request=personalFactRequest(focus);
    if(request?.kind==='positions')
      return {kind:'position',key:request.points[0],anchor:focus,personal:true,houseOnly:request.houseOnly,signOnly:request.signOnly};
  }
  return null;
}

const missingBirth='Для ответа по карте нужны дата и город рождения. Время можно добавить, если оно известно.';
function ambiguousSign(chart,key) {
  return chart.uncertainPositions?.includes(key) || key==='sun'&&chart.solarSignUncertain;
}
export function natalFactReply(turn,chart,forecast) {
  if(!turn)return null;
  if(turn.kind==='venus')return 'В астрологии Венера связана с тем, что нам нравится и как мы проявляем симпатию. Например, один человек скажет о своих чувствах прямо, а другой запомнит любимую песню и пришлёт её в нужный момент.';
  if(turn.kind==='motionDefinition')return 'Буква R обозначает ретроградное движение. С Земли кажется, будто планета на время движется по небу в обратную сторону. Это пометка о её видимом движении в момент рождения.';
  if(turn.kind==='ascTime')return turn.approximate
    ? 'Приблизительного времени может не хватить. Восходящий знак меняется в течение суток. Если знаешь хотя бы промежуток, можно проверить, остаётся ли знак тем же от начала до конца этого промежутка.'
    : 'Без времени рождения точно определить асцендент нельзя. Восходящий знак меняется в течение суток, поэтому одной даты и города недостаточно.';
  if(turn.kind==='available'&&!turn.personal)return 'По дате можно посмотреть знаки планет, если они не менялись в течение суток. Точное время понадобится, чтобы определить дома и восходящий знак.';
  if(chart?.partner||chart?.partnerMissing)return null;
  if(!turn.key && (turn.kind==='signOnly'||turn.kind==='motion'))return 'Какую планету посмотреть?';
  const selected=chart?.subject?.kind==='selected'||!!forecast?.subject?.relation;
  const clarification=foreignChartClarification(turn.anchor,forecast,chart);
  if(clarification)return clarification;
  if((selected&&PERSONAL.test(turn.anchor)&&!foreignChartReference(turn.anchor))||chart?.subject?.kind==='unknown')
    return 'О ком речь? Для ответа о себе выбери «Моя карта», для разбора близкого — его профиль.';
  const facts=chart?.calculated;
  if(!facts)return missingBirth;
  if(turn.kind==='available') {
    const reliable=['sun','mercury','venus','mars'].filter(k=>facts.positions[k]?.sign&&!ambiguousSign(chart,k)).slice(0,2);
    const examples=reliable.map(k=>positionText(facts,k,{signOnly:true}).replace(/[.]$/u,''));
    return 'По дате рождения можно посмотреть, в каких знаках были планеты.'+(examples.length?' Например, в этой карте '+examples.join(', а ')+'.':'')+' Точное время понадобится для домов и восходящего знака.';
  }
  if(turn.kind==='both') {
    const part=k=>!facts.positions[k]?.sign || ambiguousSign(chart,k) ? 'может меняться в течение суток' : '— '+facts.positions[k].sign;
    const combined='Лунный знак '+part('moon')+', солнечный '+part('sun')+'.';
    return turn.compact?combined:combined+' В астрологии по Луне говорят о чувствах и привычных реакциях, а по Солнцу — о целях и том, как человек проявляет себя.';
  }
  const point=facts.positions?.[turn.key]??facts.angles?.[turn.key];
  if(turn.kind==='motion') {
    if(typeof point?.retrograde!=='boolean'||chart.uncertainRetrograde?.includes(turn.key))
      return 'По имеющимся данным нельзя уверенно определить направление движения этой планеты. Нужно уточнить время рождения.';
    return POINT_NAMES[turn.key]+(point.retrograde?' в этой карте имеет пометку R — движение ретроградное.':' в этой карте движется прямо. Пометки R у этой планеты нет.');
  }
  if(!turn.houseOnly && ambiguousSign(chart,turn.key))return 'В этот день знак меняется. Чтобы определить его точно, понадобится время рождения.';
  if(turn.kind==='signOnly')return point?.sign??'Для определения этого знака нужно время рождения.';
  return positionText(facts,turn.key,turn);
}
