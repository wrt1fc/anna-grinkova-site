import assert from 'node:assert/strict';
import {test} from 'node:test';
import {chartContext} from '../server/chat-grounding.js';
import {lightExampleFor} from '../server/chat-light-examples.js';
import {chatTurnFormat} from '../server/chat-topics.js';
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
