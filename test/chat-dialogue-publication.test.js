import test from 'node:test';
import assert from 'node:assert/strict';
import {answerContractProblems} from '../server/chat-answer-contract.js';
import {plainAscendantDefinition} from '../server/basic-fact-explanation.js';

test('неизвестный пол и домыслы о семье не появляются в личном разборе',()=>{
  const opts={message:'Что помогает чувствовать себя увереннее?'};
  for(const answer of ['Ты сама принимаешь решение.','Важно, что ты ценна.','Спроси себя, от чего устал.',
    'Потребность в одобрении возникла из-за контроля в детстве.']) {
    assert.ok(answerContractProblems(answer,opts).length,answer);
  }
  assert.deepEqual(answerContractProblems('Если в детстве тебя критиковали, этот вопрос можно обсудить отдельно.',opts),[]);
  for(const content of ['Как контролировать бюджет?', 'Разве в детстве меня контролировали?', 'Родители меня не контролировали.','В детстве меня часто критиковали.'])
    assert.ok(answerContractProblems('В детстве тебя постоянно контролировали родители.',{...opts,history:[{role:'user',content}]}).length);
  assert.deepEqual(answerContractProblems('Ты пишешь, что родители часто критиковали тебя в детстве.',
    {...opts,history:[{role:'user',content:'В детстве меня постоянно критиковали родители.'}]}),[]);
  const selected={...opts,chart:{subject:{kind:'selected',relation:'sibling'}}};
  assert.ok(answerContractProblems('В твоей карте Луна в Тельце.',selected).length);
  assert.deepEqual(answerContractProblems('В его карте Луна в Тельце. Можешь спросить, как ему удобнее обсудить планы.',selected),[]);
});

test('пояснение термина приводит сцену знакомства, отдельный вопрос о своём положении остаётся личным',()=>{
  const q='Что такое асцендент?';
  assert.match(plainAscendantDefinition(q,q,'medium'),/восходил на востоке/u);
  const follow='А что это значит простыми словами?';
  const simple=plainAscendantDefinition(q+'\nУточнение: '+follow,follow,'medium');
  assert.match(simple,/знакомится/u);
  assert.doesNotMatch(simple,/асцендент|эклиптик|дом[ае]/iu);
  assert.equal(plainAscendantDefinition('Что означает мой асцендент?','Что означает мой асцендент?','medium'),null);
});
