import assert from 'node:assert/strict';
import {test} from 'node:test';
import {ungroundedPlacementReply as guard} from '../server/ungrounded-placement.js';

const own='А что в моей карте?';
const other='А Луна у неё где?';
const chart={subject:{kind:'visitor'},calculated:{positions:{moon:{sign:'Дева',house:3}}}};
const clarify=(answer,context)=>assert.ok(guard(answer,context),answer);
const allow=(answer,context)=>assert.equal(guard(answer,context),null,answer);

test('an unsupported personal placement asks about the intended person or object',()=>{
 for(const answer of ['Луна у неё в 12 доме.','У неё Луна в двенадцатом доме.','Луна в 3-м доме.']){
   assert.match(guard(answer,{question:other}),/О ком/u,answer);
 }
 for(const answer of ['У тебя Венера в Весах.','Твоя Венера стоит в знаке Весы.','В твоей карте Луна в третьем доме.']){
   clarify(answer,{question:own,chart:{missing:'unavailable'}});
 }
 clarify('У тебя Венера в Весах.',{question:own,chart:{...chart,subject:{kind:'unknown'}}});
 allow('У тебя Луна в Деве.',{question:own,chart});
});

test('theory, quotations, hypotheticals and general sky positions stay usable',()=>{
 for(const [question,answer] of [
   ['Что означает Венера?','В астрологии Венера в Весах связана с темой отношений.'],
   [own,'В учебнике Луна в третьем доме приводится как пример.'],
   [own,'Если у тебя Венера в Весах, это был бы пример такого положения.'],
   [own,'Представь, что у тебя Луна в третьем доме. Это условный пример.'],
   [own,'Без расчёта нельзя сказать, что у тебя Венера в Весах.'],
   [own,'Фраза «Луна у неё в 12 доме» была в твоём примере.'],
   [own,'Сегодня Луна в Деве.'],
   [own,'Сейчас на небе Венера в Весах.'],
   [own,'Тебе сейчас интереснее узнать о работе или отношениях?']
 ])allow(answer,{question});
 clarify('Возможно, тебе удобнее работать в паре, ведь Венера у тебя в Весах.',{question:own});
});

test('reported placements keep their owner, planet and coordinates',()=>{
 const question='У меня Луна в Деве, что это значит?';
 allow('У тебя Луна в Деве.',{question});
 clarify('У тебя Луна в Весах.',{question});
 clarify('У тебя Венера в Деве.',{question});
 clarify('Луна у неё в Деве.',{question});
 clarify('У тебя Луна в Деве, в четвёртом доме.',{question});
 clarify('У тебя Луна в Деве.',{question:'Правда ли, что у меня Луна в Деве?'});
 allow('У тебя Луна в Деве.',{question:'А как это проявляется?',history:[{role:'user',content:'У меня Луна в Деве.'}]});
 clarify('У тебя Луна в Деве.',{question:'А как это проявляется?',history:[{role:'assistant',content:'У тебя Луна в Деве.'}]});
});

test('explicit opt-out survives even a real chart and an earlier reported placement',()=>{
 const context={question:'Давай без моей натальной карты.',chart,history:[{role:'user',content:'У меня Луна в Деве.'}]};
 assert.match(guard('У тебя Луна в Деве.',context),/ситуацию/u);
 allow('В астрологии Луна в Деве связана с привычками.',context);
});
