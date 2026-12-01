import {eligibleNatalFacts,ownPointQuestion,positionText} from './chat-fact-answers.js';
import {calculatedPointMeaning,personalSolarSignAnswer} from './chart-answer-check.js';
import {asksForMeaning, isExampleFollowUp, isElaborationFollowUp, isSimplificationRequest} from './chat-topics.js';
import {introduceExample} from './chat-example-intro.js';

export function plainAscendantDefinition(question,message,length,history=[]) {
 const original=question.split('\nУточнение: ')[0];
 if(!/^\s*(?:(?:а|и)\s+)?(?:что\s+(?:такое|значит|означает)|объясни(?:\s+мне)?)\s+асцендент(?:\s+простыми словами)?[.?!…]*\s*$/iu.test(original))return null;
 if(message!==original && !asksForMeaning(message) && !isSimplificationRequest(message) && !isElaborationFollowUp(message))return null;
 if(message!==original && (asksForMeaning(message)||isSimplificationRequest(message))) {
   const gathering='Представь встречу, где ты пока никого не знаешь. Кто-то сразу знакомится, кто-то сначала оглядывается. Вот про этот первый шаг и впечатление от него обычно говорят, когда разбирают этот показатель.';
   const shorter='Это про то, каким тебя видят в первые минуты знакомства. Потом, когда вы узнаете друг друга ближе, впечатление может измениться.';
   const scene='Вот вы с подругой впервые пришли на танцы. Один человек сразу спрашивает, с кем встать в пару, другой с улыбкой наблюдает и подключается через минуту. Один зал, а знакомство начинается по-разному.';
   const options=isExampleFollowUp(message)?[scene,gathering,shorter]:isSimplificationRequest(message)?[shorter,gathering,scene]:[gathering,shorter,scene];
   const previous=history.filter(turn=>turn.role==='assistant').slice(-2);
   const chosen=options.find(text=>!previous.some(turn=>turn.content.includes(text)))??options[0];
   return chosen===scene ? introduceExample(scene) : chosen;
 }
 const summary='Асцендент показывает, какой знак восходил на востоке в момент рождения. В астрологии по нему описывают первое впечатление: например, как человек знакомится или осваивается в новом месте.';
 if(length!=='detailed')return summary;
 return summary+'\n\nПредставь первый день на новой работе. Один человек сразу здоровается со всей командой, другой сначала присматривается и начинает с разговора за кофе. В обоих случаях речь о том, как начинается знакомство. Каким окажется человек через неделю общения, — уже другой вопрос. Чтобы найти эту точку в своей карте, нужны место и время рождения: даже за один день восходящий знак меняется.';
}
const SIMPLE={sun:'Это о важных целях и о том, как ты проявляешь себя.',moon:'Это о поддержке и ощущении спокойствия.',mercury:'Это о мышлении, обучении и общении.',venus:'Это о симпатии, ценностях и выражении расположения.',mars:'Это об инициативе и о том, как действовать.',jupiter:'Это о расширении опыта и поиске смысла.',saturn:'Это об ответственности, границах и практике.',uranus:'Это о самостоятельности и новых подходах.',neptune:'Это о воображении и чувствительности.',pluto:'Это о переменах и пересмотре привычного.',asc:'Это о первом впечатлении и начале общения.',mc:'Это о профессиональных целях.'};

// Existing editorial meanings only. A model paraphrase is not proof of source support.
export function basicFactExplanation(chart,question,length,history=[]){
 if(length==='detailed'||!eligibleNatalFacts(chart,question))return null;
 const key=ownPointQuestion(question,'meaning');
 if(!key||!SIMPLE[key])return null;
 if(chart.solarSignUncertain&&key==='sun')return personalSolarSignAnswer(chart);
 if(chart.uncertainPositions?.includes(key))return `${positionText(chart.calculated,key,{houseOnly:true})} Знак может меняться в течение этого дня; без времени рождения не буду давать точную личную трактовку.`;
 if(!chart.calculated.angles)return 'Для точного личного пояснения нужно время рождения. Без него дома не определяю; положение возле перехода знаков тоже может быть неоднозначным.';
 if(isSimplificationRequest(question.split('\nУточнение: ').at(-1))){
  const text=`${SIMPLE[key]} Это тема для размышления, а не оценка твоего характера.\n${positionText(chart.calculated,key)}`;
  const previous=[...history].reverse().find(row=>row.role==='assistant')?.content??'';
  return previous.replace(/^Привет!\s*/u,'').trim()===text?`${positionText(chart.calculated,key)} Какую часть пояснить: сам показатель или его значение?`:text;
 }
 const meaning=calculatedPointMeaning(chart,key);
 return meaning?`${meaning}\n${positionText(chart.calculated,key)}`:null;
}
