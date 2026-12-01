import assert from 'node:assert/strict';
import {test} from 'node:test';
import {chartContext} from '../server/chat-grounding.js';
import {lightExampleFor} from '../server/chat-light-examples.js';
import {chatTurnFormat,groundingQuestion} from '../server/chat-topics.js';
import {createLocalChat} from '../server/local-chat.js';

const profile = {birthDate:'2002-10-09',birthTime:'04:02',birthUtc:'2002-10-09T00:02:00Z',birthLatitude:55.7558,birthLongitude:37.6173};
const date = new Date('2026-12-01T12:00:00Z');
const writer = createLocalChat({model:'fixture',fetchImpl:async () => { throw Error('A budget example should come from the conversation'); }});

test('a request for a serious conversation returns two replies about the same budget habit', async () => {
  const topic = 'Какой подход к деньгам мне ближе?';
  const history = [];
  for (const message of [topic, 'А теперь без шуток, на примере разговора']) {
    const turn = chatTurnFormat(message,history,'medium');
    const {chart} = chartContext(profile,turn.message,date,{history});
    const {answer} = await writer.answer({message,history,chart,forecast:null,length:'medium'});
    if (history.length) {
      assert.match(answer,/«[^»]+»\s*—\s*«[^»]+»/u);
      assert.match(answer,/поступлен|отдельно|обязательн/iu);
      assert.doesNotMatch(answer,/попкорн|память отвечает|булочк/iu);
    }
    history.push({role:'user',content:message},{role:'assistant',content:answer});
  }
});

test('both budget examples for a selected profile without houses keep the account holder out of the story', () => {
  const topic = 'Какой подход к деньгам ему ближе?';
  const {chart} = chartContext({...profile,birthTime:null},topic,date,{subject:{relation:'partner',gender:'male'}});
  assert.equal(chart.subject.kind,'selected');
  assert.ok(!chart.calculated.houseRulers?.length);
  const first = lightExampleFor({kind:'moneyStyle',chart});
  const second = lightExampleFor({kind:'moneyStyle',chart,previousExamples:[first]});
  assert.notEqual(first,second);
  for (const text of [first,second]) {
    assert.match(text,/«[^»]+»\s*—\s*«[^»]+»/u);
    assert.doesNotMatch(text.replace(/«[^»]+»/gu,''),/(?<!\p{L})(?:тебе|тво\p{L}*)(?!\p{L})/iu);
  }
});

test('a budget question naming a partner and a request about his money keep that profile', async () => {
  const topic = 'Какой подход к деньгам ближе моему партнёру?';
  const followup = 'А можно ещё один пример про его отношение к деньгам?';
  for (const knownTime of [true,false]) {
    const partner = {...profile,birthDate:'1998-06-01',birthUtc:'1998-06-01T13:45:00Z',birthTime:knownTime?'17:45':null};
    const history = [];
    for (const message of [topic,followup]) {
      const {chart} = chartContext(partner,message,date,{subject:{relation:'partner',gender:'male'},history});
      assert.equal(chart.subject.kind,'selected');
      const {answer,answerSource} = await writer.answer({message,history,chart,forecast:null,length:'medium'});
      assert.equal(answerSource,'context');
      assert.doesNotMatch(answer.replace(/«[^»]+»/gu,''),/(?<!\p{L})(?:тебе|ты|попробуй)(?!\p{L})/iu);
      if (message === topic && knownTime) assert.match(answer,/в выбранной карте второй дом/iu);
      if (message === followup) {
        assert.match(answer,/«[^»]+»\s*—\s*«[^»]+»/u);
        assert.ok(!history[1].content.includes(answer));
      }
      history.push({role:'user',content:message},{role:'assistant',content:answer});
    }
    assert.equal(groundingQuestion('А что с моей работой?',history),'А что с моей работой?');
    assert.equal(groundingQuestion(followup,[{role:'user',content:'Какая работа мне подходит?'},{role:'assistant',content:'Можно присмотреться к дизайну.'}]),followup);
  }
  for(const [message,subject] of [[topic,null],[followup,{relation:'partner',gender:'female'}],[topic,{relation:'sibling',gender:'male'}]]) {
    const {chart}=chartContext(profile,message,date,{subject});
    const {answer}=await writer.answer({message,history:[],chart,forecast:null,length:'medium'});
    assert.match(answer,/выбери.*карту/iu);
    assert.doesNotMatch(answer,/второй дом|конверт/iu);
  }
});

test('a polite example request keeps the named partner across an uncompleted profile switch', async () => {
  const topic='Какой подход к деньгам ближе моему партнёру?';
  const history=[{role:'user',content:topic},{role:'assistant',content:'Выбери карту того человека, о котором спрашиваешь.'}];
  for (const [pronoun,subject,expected] of [
    ['его',{relation:'sibling',gender:'male'},/выбери.*карту/iu],
    ['её',{relation:'partner',gender:'male'},/выбери.*карту/iu],
    ['его',null,/выбери.*карту/iu],
    ['его',{relation:'partner',gender:'male'},/«[^»]+»\s*—\s*«[^»]+»/u],
  ]) {
    const message=`А можно ещё один пример про ${pronoun} отношение к деньгам, пожалуйста?`;
    assert.equal(groundingQuestion(message,history),message);
    const {chart}=chartContext(profile,message,date,{subject,history});
    const {answer}=await writer.answer({message,history,chart,forecast:null,length:'medium'});
    assert.match(answer,expected);
  }
});
