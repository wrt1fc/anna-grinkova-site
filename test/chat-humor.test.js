import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chartContext } from '../server/chat-grounding.js';
import { hasLightExample, lightExampleFor } from '../server/chat-light-examples.js';
import { introduceExample } from '../server/chat-example-intro.js';
import { chatTurnFormat } from '../server/chat-topics.js';
import { wrongCalculatedClaim } from '../server/chart-answer-check.js';
import { ANSWER_LENGTHS, createLocalChat } from '../server/local-chat.js';

const profile = {
  birthDate: '2002-10-09', birthTime: '04:02', birthPlace: 'Москва',
  birthTimeZone: 'Europe/Moscow', birthUtc: '2002-10-09T00:02:00Z',
  birthLatitude: 55.7558, birthLongitude: 37.6173,
};
const work = 'Какая работа мне подходит?';
const writer = createLocalChat({
  model: 'fixture',
  fetchImpl: async () => { throw new Error('This calculated reply should not call the model'); },
});

async function answer(message, { history = [], length = 'medium', tone = 'normal', birthProfile = profile } = {}) {
  const turn = chatTurnFormat(message, history, length);
  const { chart } = chartContext(birthProfile, turn.message, new Date('2026-11-30T12:00:00Z'), { history });
  const deltas = [];
  const result = await writer.answer({
    message, history, length, tone, chart, forecast: null,
    onDelta: delta => deltas.push(delta),
  });
  assert.equal(deltas.join(''), result.answer, 'Streamed and final answers must agree');
  assert.ok(result.answer.length <= ANSWER_LENGTHS[result.length].maxChars, message);
  if (chart) assert.equal(wrongCalculatedClaim(result.answer, chart), false, message);
  return { text: result.answer, chart, result };
}

function topicExamples(text, kind, chart) {
  const scenes = [];
  let scene;
  while ((scene = lightExampleFor({ kind, chart, previousExamples: scenes }))) {
    assert.ok(!scenes.includes(scene), 'The example selector must not repeat an earlier scene');
    scenes.push(scene);
  }
  return scenes.filter(item => text.includes(item));
}

function addTurn(history, question, reply) {
  history.push({ role: 'user', content: question }, { role: 'assistant', content: reply });
}

test('example lead-ins are visible once and earlier unlabelled scenes are still recognised', () => {
  const raw='Друг предлагает обсудить задачу после обеда.';
  assert.equal(introduceExample(raw),'К примеру:\n'+raw);
  for (const scene of ['Например, дома забыли молоко.', 'Допустим, друг предлагает помощь.', 'Представь такую встречу.', introduceExample(raw)]) {
    assert.equal(introduceExample(scene),scene);
  }
  assert.equal(introduceExample(''),'');
  const chart={calculated:{positions:{sun:{sign:'Весы'}}}};
  const first=lightExampleFor({kind:'strengths',chart});
  assert.match(first,/^К примеру:\nЗа столом/u);
  const old=first.slice('К примеру:\n'.length);
  assert.ok(hasLightExample(old));
  assert.notEqual(lightExampleFor({kind:'strengths',chart,previousExamples:[old]}),first);
});

test('ordinary readings illustrate the point at most once and keep their calculated basis', async () => {
  for (const [question, kind] of [
    [work, 'workfit'], ['Кто мне подходит?', 'partner'],
    ['Какие у меня сильные стороны?', 'strengths'], ['Какой подход к деньгам мне ближе?', 'moneyStyle'],
  ]) {
    const { text, chart, result } = await answer(question);
    assert.equal(result.answerSource, 'context', question);
    assert.ok(hasLightExample(text), question);
    assert.equal(topicExamples(text, kind, chart).length, 1, question);
  }
});

test('the Aquarius illustration belongs to the first strength and ends before the Mercury reading', async () => {
  const birthProfile={...profile,birthDate:'1991-02-01',birthTime:'12:00',birthUtc:'1991-02-01T09:00:00Z'};
  const question='Какие у меня сильные стороны?';
  const first=await answer(question,{birthProfile});
  const [scene]=topicExamples(first.text,'strengths',first.chart);
  assert.ok(scene);
  assert.ok(first.text.includes('\n\nНапример, дома'));
  assert.match(scene,/«[^»]+»/u);
  assert.ok(first.text.indexOf('Солнцем в Водолее') < first.text.indexOf(scene));
  assert.ok(first.text.indexOf(scene) < first.text.indexOf('Меркурий в Козероге'));
  assert.doesNotMatch(first.text,/календарь|Что тогда помогло\?/u);
  const history=[];
  addTurn(history,question,first.text);
  const next=await answer('Приведи ещё один шуточный пример',{history,birthProfile});
  const [other]=topicExamples(next.text,'strengths',next.chart);
  assert.ok(other && other!==scene);
  assert.match(other,/^К примеру:\n/u);
  assert.ok(next.text.endsWith(other));
  assert.doesNotMatch(next.text,/Например, вот как может выглядеть|календарь|браузер/u);
  addTurn(history,'Приведи ещё один шуточный пример',next.text);
  const third=await answer('А ещё один пример?',{history,birthProfile});
  addTurn(history,'А ещё один пример?',third.text);
  const fourth=await answer('Ещё один пример',{history,birthProfile});
  assert.notEqual(fourth.text,third.text);
  const oldHistory=history.map(turn=>({...turn,content:turn.content.replace(/К примеру:\n/gu,'')}));
  const rawScene=third.text.split('К примеру:\n')[1];
  assert.ok(rawScene);
  oldHistory.at(-1).content='Например, вот как может выглядеть умение находить новые подходы и обмениваться идеями. '+rawScene;
  const resumed=await answer('Ещё один пример',{history:oldHistory,birthProfile});
  assert.ok(!resumed.text.includes(rawScene));
});

test('consecutive turns pause the humor and an explicit request gives a fresh example on the same topic', async () => {
  const history = [];
  const first = await answer(work);
  const [firstScene] = topicExamples(first.text, 'workfit', first.chart);
  assert.ok(firstScene);
  addTurn(history, work, first.text);
  const more = await answer('Расскажи подробнее', { history });
  assert.equal(more.result.length, 'detailed');
  assert.equal(hasLightExample(more.text), false);
  addTurn(history, 'Расскажи подробнее', more.text);
  const requested = await answer('А можно с юмором?', { history });
  const examples = topicExamples(requested.text, 'workfit', requested.chart);
  assert.equal(examples.length, 1);
  assert.notEqual(examples[0], firstScene);
  addTurn(history, 'А можно с юмором?', requested.text);
  const serious = await answer('Без шуток, пожалуйста.', { history });
  assert.equal(hasLightExample(serious.text), false);
});

test('plain and playful instructions retain the topic and explicit opt-out wins over playful tone', async () => {
  const topic = 'Какой подход к деньгам мне ближе?';
  for (const [request, tone] of [['С юмором, пожалуйста.', 'playful'], ['Без шуток, пожалуйста.', 'serious']]) {
    const message = topic + ' ' + request;
    assert.equal(chatTurnFormat(message, [], 'medium').tone, tone);
    const { text, chart } = await answer(message, { tone: 'playful' });
    assert.ok(chart?.calculated);
    assert.equal(hasLightExample(text), tone === 'playful');
  }
  const history = [];
  const first = await answer(work);
  addTurn(history, work, first.text);
  for (const phrase of ['Приведи шуточный пример', 'Объясни на смешном примере', 'Не надо шутить', 'Мне сейчас не до шуток']) {
    const playful = /пример/u.test(phrase);
    const reply = await answer(phrase, { history });
    assert.equal(chatTurnFormat(phrase, history, 'medium').tone, playful ? 'playful' : 'serious', phrase);
    assert.equal(topicExamples(reply.text, 'workfit', reply.chart).length, playful ? 1 : 0, phrase);
  }
});

test('recent distress and a health emergency suppress light examples even in playful tone', async () => {
  for (const message of ['Мне очень тревожно из-за работы.', 'Мама погибла вчера.', 'Я потеряла ребёнка.']) {
    const history = [];
    addTurn(history, message, 'Слышу тебя.');
    const reply = await answer(work, { history, tone: 'playful' });
    assert.equal(reply.result.answerSource, 'context');
    assert.equal(hasLightExample(reply.text), false, message);
  }
  const crisis = await answer('У меня сильная боль в груди, что мне делать?', { tone: 'playful' });
  assert.ok(crisis.result.urgentHealth);
  assert.equal(hasLightExample(crisis.text), false);
  const worried = await answer('Мне очень тревожно из-за денег, какие у меня сильные стороны?',{tone:'playful'});
  assert.match(worried.text,/умение сопоставлять разные позиции/u);
  assert.equal(hasLightExample(worried.text),false);
});

test('a serious example of a conversation keeps the topic and gives the speakers actual lines', async () => {
  for (const question of ['Какие у меня сильные стороны?',work,'Что поможет мне расти в профессии?','Кто мне подходит?','Что для меня важно в отношениях?','Какой подход к деньгам мне ближе?']) {
    const first = await answer(question);
    const history = [];
    addTurn(history,question,first.text);
    const reply = await answer('А теперь без шуток, на примере разговора', {history});
    assert.match(reply.text,/«[^»]+»[\s\S]*«[^»]+»/u,question);
    assert.equal(hasLightExample(reply.text),false,question);
  }
});

test('relationship needs and care illustrate the same reliable placement as the reading', async () => {
  const needs = await answer('Что для меня важно в отношениях?');
  const venus = needs.chart.relationship.needs.find(point => point.key === 'venus');
  assert.notEqual(venus.sign, needs.chart.relationship.seventhHouse.sign);
  assert.equal(topicExamples(needs.text, 'needs', needs.chart).length, 1);
  assert.equal(topicExamples(needs.text, 'partner', needs.chart).length, 0);
  const unknownTime = { ...profile, birthDate: '2002-10-10', birthUtc: '2002-10-10T08:00:00Z', birthTime: null };
  const care = await answer('Как я выражаю заботу?', { birthProfile: unknownTime });
  assert.ok(care.chart.uncertainPositions.includes('moon'));
  const stableVenus = care.chart.relationship.needs.filter(point => point.key === 'venus');
  const venusOnly = { ...care.chart, relationship: { ...care.chart.relationship, needs: stableVenus } };
  const scene = lightExampleFor({ kind: 'care', chart: venusOnly });
  assert.ok(scene);
  assert.match(care.text, /Венера в Скорпионе/iu);
  assert.ok(care.text.includes(scene));
});

test('brief format preserves the answer even when there is no space for an example', async () => {
  for (const tone of ['normal', 'playful']) {
    const reply = await answer(work, { length: 'short', tone });
    assert.equal(reply.result.length, 'short');
    assert.match(reply.text, /Тельце/u);
    assert.equal(reply.result.truncated, false);
  }
});
