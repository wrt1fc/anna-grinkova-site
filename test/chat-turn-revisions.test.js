import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createLocalChat} from '../server/local-chat.js';
import {chartContext} from '../server/chat-grounding.js';
import {chatTurnFormat,groundingQuestion} from '../server/chat-topics.js';

const profile={birthUtc:'2002-10-09T00:02:00Z',birthTime:'04:02',birthLatitude:55.7558,birthLongitude:37.6173};
const rest='Как мне отдохнуть после работы по моей натальной карте?';
const writer=createLocalChat({model:'fixture',fetchImpl:async()=>{throw Error('unexpected model call');}});

test('an illustration and a sober short restatement use the same chart without repeating a reply',async()=>{
 const history=[];
 for(const message of [rest,'Покажи на забавном бытовом примере.','А теперь тот же смысл серьёзно, в двух словах.']){
   const turn=chatTurnFormat(message,history,'medium');
   const {chart}=chartContext(profile,turn.message,new Date(),{history});
   assert.ok(chart?.calculated);
   const {answer,length}=await writer.answer({...turn,history,chart,forecast:null});
   if(!history.length)assert.match(answer,/Луна в Скорпионе/u);
   else if(turn.tone==='playful')assert.match(answer,/рабочий чат/iu);
   else {assert.equal(length,'short');assert.equal(answer.trim().split(/\s+/u).length,2);assert.doesNotMatch(answer,/чат|Скорпион|Луна/iu);}
   assert.notEqual(answer,history.at(-1)?.content);
   history.push({role:'user',content:message},{role:'assistant',content:answer});
 }
});

test('an independent question after a format instruction replaces the conversation topic',()=>{
 const history=[{role:'user',content:rest},{role:'assistant',content:'После работы можно отдохнуть в тишине.'}];
 for(const q of ['Одной фразой: чем отличаются Луна и Солнце?','А теперь одной фразой, как мне попросить повышение?']){
   assert.doesNotMatch(groundingQuestion(q,history),/отдых|отдохнуть/iu);
   assert.equal(chatTurnFormat(q,history,'medium').length,'short');
 }
 assert.equal(chatTurnFormat('Ответь не одним словом, а подробно: как лучше отдыхать?',history,'medium').length,'detailed');
 const dependent='А одной фразой, чтобы не звучать начальником?';
 assert.equal(chatTurnFormat(dependent,history,'medium').message,dependent);
});

test('personal readings respect the named owner and an explicit request to leave the chart out',async()=>{
 const subject={relation:'partner',gender:'male'};
 const question='Что по её карте помогает восстановиться?';
 const {chart}=chartContext(profile,question,new Date(),{subject});
 const response=await writer.answer({message:question,chart,forecast:{subject},history:[]});
 assert.doesNotMatch(response.answer,/Луна в/iu);
 assert.match(response.answer,/выбери|о ком/iu);
 for(const q of ['Не используй мою карту. Что мне лучше — вести проект или работать над задачей в одиночку?','Хочу выбрать между дизайном и аналитикой. Без моей натальной карты.']){
   assert.equal(chartContext(profile,q).chart,null);
   const result=await writer.answer({message:q,chart:null,forecast:null,history:[]});
   assert.doesNotMatch(result.answer,/Меркурий|Марс|Солнце|данные рождения|добавь дату/iu);
   assert.ok(result.answer.length>45);
 }
});
