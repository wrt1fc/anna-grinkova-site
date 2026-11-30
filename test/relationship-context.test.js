import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chartContext } from '../server/chat-grounding.js';
import { asksAboutChart, natalChart } from '../server/astro-chart.js';
import { relationshipContext, relationshipAnswerProblems, groundedRelationshipAnswer } from '../server/relationship-context.js';
import { SIGN_PREPOSITIONAL, SIGN_RULERS } from '../server/anna-method.js';
import { createLocalChat, chatForecastContext } from '../server/local-chat.js';
import { forecastForDate } from '../server/daily-forecast.js';

const profile = { birthUtc:'1990-05-15T09:30:00Z', birthTime:'12:30', birthLatitude:55.75, birthLongitude:37.62 };
const forecast = chatForecastContext(forecastForDate('2026-10-31'));
const chart = chartContext(profile,'Какой мужчина мне нужен?').chart;
const stream = (text) => ({ ok:true, body:new ReadableStream({start(c){c.enqueue(new TextEncoder().encode(JSON.stringify({response:text,done:true,done_reason:'stop'})+'\n'));c.close();}}) });

test('everyday partner wording actually sends the calculated natal chart', () => {
  for(const message of ['Какой мужчина мне нужен?','Какая женщина мне подходит?','Как найти своего партнёра?']) {
    assert.ok(asksAboutChart(message),message);
    const result=chartContext(profile,message).chart;
    assert.ok(result.relationship.seventhHouse);
    assert.equal(result.houses.length,12);
  }
  const natal=natalChart({birthUtc:profile.birthUtc,latitude:profile.birthLatitude,longitude:profile.birthLongitude});
  const cusp=natal.cusps.find(c=>c.house===7),r=chart.relationship.seventhHouse;
  assert.equal(r.sign,cusp.sign);assert.equal(r.rulers[0].key,SIGN_RULERS[cusp.sign][0]);
  assert.equal(r.rulers[0].house,natal.planets[r.rulers[0].key].house);
  assert.ok(chart.relationship.aspects.length);
});

test('unknown time never invents house seven or its ruler', () => {
  const result=chartContext({...profile,birthTime:null},'Какой мужчина мне нужен?').chart;
  assert.equal(result.relationship.seventhHouse,null);assert.equal(result.houses,undefined);
  assert.equal(result.relationship.needs[0].house,null);
  assert.match(groundedRelationshipAnswer(result),/Точного времени рождения нет/);
});

test('a colloquial partner question uses this birth date and can be answered with unknown time', async () => {
  const chat = createLocalChat({
    model: 'fixture',
    fetchImpl: async () => stream('Выбирать лучше, исходя из собственных ценностей и общих планов.'),
  });
  const message = 'какой мужик мне нужен?';
  const withTime = chartContext(profile, message).chart;
  assert.ok(withTime?.relationship?.seventhHouse);
  const { answer: timed } = await chat.answer({ message, history: [], forecast, chart: withTime });
  assert.match(timed, new RegExp(`(?:7-й|седьмой) дом[^.!?]{0,40}${SIGN_PREPOSITIONAL[withTime.relationship.seventhHouse.sign]}`, 'iu'));

  const withoutTime = chartContext({ ...profile, birthTime: null }, message).chart;
  assert.equal(withoutTime.relationship.seventhHouse, null);
  const { answer: untimed } = await chat.answer({ message, history: [], forecast, chart: withoutTime });
  assert.match(untimed, /Венер[ауы][^.!?]{0,40}Овне/iu);
  assert.doesNotMatch(untimed, /(?:7-й|седьмой) дом (?:стоит )?в |в \d+(?:-м)? доме/iu);
  assert.notEqual(timed, untimed);
});

test('generic alternatives and contradictory ruler houses fail validation', () => {
  assert.ok(relationshipAnswerProblems('Если Венера в Водолее, тебе нужен свободный человек. Если она в Тельце — надёжный.',chart));
  assert.ok(relationshipAnswerProblems('В отношениях важны уважение и доверие.',chart));
  assert.ok(relationshipAnswerProblems('Марс в Рыбах в 7 доме добавляет чуткости, а Венера и Нептун — воображения.',chart));
  const valid=groundedRelationshipAnswer(chart);
  assert.equal(relationshipAnswerProblems(valid,chart),false);
  assert.equal(relationshipAnswerProblems(valid + ' Карта может подсветить привычные роли, но не выбрать за тебя партнёра.',
    chart, 'medium', { turn: 'portrait' }), true);
  assert.equal(relationshipAnswerProblems(valid + ' Не факт, что такой человек тебе подойдёт.',
    chart, 'medium', { turn: 'portrait' }), true);
  assert.equal(relationshipAnswerProblems(valid.replace('Тебе может быть хорошо с человеком', 'Тебе нужен человек'),
    { ...chart, subject: { kind: 'selected' } }, 'medium', { turn: 'portrait' }), true);
  const reusedParagraph = 'Представь, как вы обсуждаете разные планы на вечер. Для обоих важно предложить своё и спокойно решить, как провести время вместе.';
  const last = valid + '\n\n' + reusedParagraph;
  const next = 'Венера в Овне. ' + 'Когда речь заходит о совместных делах, важны конкретные поступки. '.repeat(4) + '\n\n' + reusedParagraph;
  assert.equal(relationshipAnswerProblems(next, chart, 'medium', { turn: 'partnership', requireOverview: false }), false);
  assert.equal(relationshipAnswerProblems(next, chart, 'medium', { turn: 'partnership', previous: last, requireOverview: false }), true);
  const ruler=chart.relationship.seventhHouse.rulers[0];
  assert.ok(relationshipAnswerProblems(valid+` ${ruler.name} в ${ruler.house===9?8:9}-м доме.`,chart));
  assert.ok(relationshipAnswerProblems(valid+' 7-й дом в '+(chart.relationship.seventhHouse.sign==='Стрелец'?'Овне':'Стрельце')+'.',chart));
  for(const length of ['short','medium','detailed'])assert.ok(groundedRelationshipAnswer(chart,length).length<({short:390,medium:890,detailed:1790})[length]);
});

test('failed relationship generation retries before streaming and falls back to actual placements', async () => {
  let calls=0;const deltas=[],payloads=[];
  const chat=createLocalChat({model:'fixture',fetchImpl:async(url,req)=>{calls++;payloads.push(JSON.parse(req.body));return stream('Привет! Если Венера в Водолее, тебе нужен свободный человек, а если в Тельце — надёжный.');}});
  const result=await chat.answer({message:'Какой мужчина мне нужен?',history:[],forecast,chart,onDelta:d=>deltas.push(d)});
  assert.equal(calls,2);assert.equal(result.groundedFallback,true);
  assert.equal(deltas.join(''),result.answer);assert.equal(relationshipAnswerProblems(result.answer,chart),false);
  assert.ok(JSON.parse(payloads[0].prompt).chart.relationship.seventhHouse);
  assert.match(payloads[0].system,/Основной управитель/);assert.doesNotMatch(result.answer,/Если Венера/);
});

test('the observed malformed opening is repaired before publication', async () => {
  const result=await createLocalChat({model:'fixture',fetchImpl:async()=>stream('Смотр, натальная карта помогает разобрать привычный способ общения.')}).answer({message:'Что такое натальная карта?',history:[],forecast});
  assert.match(result.answer,/Смотри,/);assert.doesNotMatch(result.answer,/Смотр,/);
});

test('needing closeness and showing care use distinct facts, with a grounded follow-up', async () => {
  const chat = createLocalChat({ model: 'fixture', fetchImpl: async () => stream('Отношения для тебя — разговор.') });
  const history = [];
  for (const [index, message] of ['Что для меня важно в отношениях?', 'Как я выражаю заботу?', 'А по карте?'].entries()) {
    const { chart } = chartContext(profile, message, new Date(), { history });
    const result = await chat.answer({ message, history, chart, forecast });
    const point = chart.relationship.needs.find(p => p.key === (index === 0 ? 'venus' : 'moon'));
    assert.ok(result.answer.includes(`${point.name} в ${SIGN_PREPOSITIONAL[point.sign]}`));
    if (index === 1) assert.match(result.answer, /способов показать заботу/iu);
    if (index === 2) assert.ok(result.answer.includes(`в ${point.house}-м доме`));
    assert.notEqual(result.answer, history.at(-1)?.content);
    history.push({ role: 'user', content: message }, { role: 'assistant', content: result.answer });
  }
});

test('care and emotional needs refer to the person in the question', async () => {
  const chat = createLocalChat({ model: 'fixture', fetchImpl: async () => { throw Error('unexpected generation'); } });
  const subject = { relation: 'child', label: 'Сын', gender: 'male' };
  for (const message of ['Как она выражает заботу?', 'Что для неё важно в отношениях?', 'Как он выражает заботу?']) {
    const { chart } = chartContext(profile, message, new Date(), { subject });
    const result = await chat.answer({ message, history: [], chart, forecast: { ...forecast, subject } });
    if (message.includes(' он ')) assert.match(result.answer, /Луна в/iu);
    else {
      assert.match(result.answer, /выбери|профиль/iu);
      assert.doesNotMatch(result.answer, /Венера|Луна/iu);
    }
  }
});

test('relationship chat can go from a brief explanation to a longer answer about the same person', async () => {
  const chat = createLocalChat({ model: 'fixture', fetchImpl: async () => {throw Error('unexpected model call');} });
  for (const topic of ['Кто мне подходит?', 'Как я выражаю заботу?']) {
    const history = [];
    for (const message of [topic, 'Объясни проще', 'Объясни на примере', 'А можешь чуть подробнее?']) {
      const { chart } = chartContext(profile, message, new Date(), { history });
      const result = await chat.answer({ message, history, chart, forecast, length: 'short' });
      if (message === topic) assert.match(result.answer, /дом|Луна|Венера/iu);
      if (message === 'Объясни проще') {
        assert.doesNotMatch(result.answer, /дом в|Луна|Венера|управитель|асцендент/iu);
        assert.ok(result.answer.length < 400);
      }
      if (message === 'Объясни на примере') {
        assert.match(result.answer, /представь/iu);
        assert.notEqual(result.answer, history.at(-1).content);
        assert.doesNotMatch(result.answer, /Луна|Венера|седьмой дом/iu);
      }
      if (message.includes('подробнее')) {
        assert.equal(result.length, 'detailed');
        assert.ok(result.answer.length >= 400 && result.answer.length <= 1800);
        assert.match(result.answer, /дом|Луна|Венера/iu);
        assert.ok(!result.answer.includes(history.at(-1).content));
      }
      history.push({ role: 'user', content: message }, { role: 'assistant', content: result.answer });
    }
  }
});

test('repeated partner clarifications still receive a distinct answer if the model stays generic', async () => {
  const chat = createLocalChat({ model: 'fixture', fetchImpl: async () => stream('Лучше выбрать того, кто разделяет твои ценности.') });
  for (const followup of ['партнёрство', 'а по карте?']) {
    const history = [];
    const questions = ['какой мужик мне нужен?', 'партнёрство', ...(followup === 'а по карте?' ? [followup] : []), followup];
    for (const [index, message] of questions.entries()) {
      const { chart } = chartContext(profile, message, new Date(), { history });
      const result = await chat.answer({ message, forecast, chart, history });
      if (message === 'а по карте?') assert.equal(result.answerSource, 'context');
      if (index === questions.length - 1) {
        assert.notEqual(result.answer, history.at(-1).content);
        assert.match(result.answer, /дом|Венер|Лун|Марс/iu);
      }
      history.push({ role: 'user', content: message }, { role: 'assistant', content: result.answer });
    }
  }
});

test('a partner reading for a sister does not use the visitor’s or the child’s chart', async () => {
  const message = 'Какой партнёр подходит для моей сестры?';
  const chat = createLocalChat({ model: 'fixture', fetchImpl: async () => stream('Лучше искать человека со схожими интересами и целями.') });
  for (const subject of [null, { relation: 'child', label: 'Сын', gender: 'male' }, { relation: 'sibling', label: 'Сестра', gender: 'female' }]) {
    const { chart } = chartContext(profile, message, new Date(), { subject });
    const result = await chat.answer({ message, history: [], forecast: { ...forecast, subject }, chart });
    if (subject?.relation === 'sibling') {
      assert.match(result.answer, /7-й дом|седьмой дом/iu);
      assert.doesNotMatch(result.answer, /у тебя|тебе может быть хорошо/iu);
    } else {
      assert.match(result.answer, /профил|выбер|выбра|карту сестры/iu);
      assert.doesNotMatch(result.answer, /7-й дом|седьмой дом|Венера в/iu);
    }
  }
});
