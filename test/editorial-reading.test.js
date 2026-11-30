import assert from 'node:assert/strict';
import {test} from 'node:test';
import {chatSuggestions, editorialSuggestion} from '../server/chat-suggestions.js';
import {chartContext} from '../server/chat-grounding.js';
import {editorialReading} from '../server/editorial-reading.js';
import {wrongCalculatedClaim} from '../server/chart-answer-check.js';
import {createLocalChat} from '../server/local-chat.js';

const own = {birthDate:'2002-10-09',birthTime:'04:02',birthUtc:'2002-10-09T00:02:00Z',birthLatitude:55.7558,birthLongitude:37.6173};
const close = {...own,birthDate:'1998-06-01',birthTime:'17:45',birthUtc:'1998-06-01T13:45:00Z'};
const now = new Date('2026-11-30T12:00:00Z');
const writer = createLocalChat({model:'editorial-test',fetchImpl:async () => { throw new Error('Unexpected generation for a suggested natal question'); }});

test('every published question has a relevant reading for the active profile, including unspecified gender', async () => {
  for (const gender of ['visitor','male','female',null]) {
    const isOwn = gender === 'visitor';
    const profile = isOwn ? own : {...close,gender};
    const subject = isOwn ? null : {relation:'partner',gender};
    const prompts = new Set();
    for (let d=0; d<32; d++) {
      const suggestions = chatSuggestions({profile,userId:2,profileId:isOwn?null:3,now:new Date(now.getTime()+d*86_400_000)});
      prompts.add(suggestions.dailyQuestion.text);
      for (const group of suggestions.groups) for (const text of group.questions) prompts.add(text);
    }
    for (const message of prompts) {
      assert.equal(editorialSuggestion(message).owner,isOwn?'visitor':'selected',message);
      const {chart} = chartContext(profile,message,now,{subject});
      assert.ok(chart?.calculated,message);
      const {answer} = await writer.answer({message,history:[],chart,forecast:null,length:'medium'});
      const context = gender + ' ' + message + ' → ' + answer;
      assert.doesNotMatch(answer,/выбери.*карту|добавь.*дату|уточнить данные рождения|важно время рождения|нужно время рождения|не указаны|undefined|\{action\}|почему не работает/iu,context);
      assert.doesNotMatch(answer,/может помочь возможность|может возможность|договориться обычно проще, если договориться/iu,context);
      assert.equal(wrongCalculatedClaim(answer,chart),false,context);
      assert.ok(answer.length > 65,context);
    }
  }
});

test('editorial elaboration, simplification and a specific example keep the topic and omit unstable placements', () => {
  const message = 'Какой способ учиться мне ближе?';
  const {chart} = chartContext(own,message,now);
  const first = editorialReading({chart,question:message,message}).text;
  const history = [{role:'user',content:message},{role:'assistant',content:first}];
  const read = (follow,length) => editorialReading({chart,question:message+'\nУточнение: '+follow,message:follow,length,history}).text;
  assert.match(first,/Меркурий в Деве/iu);
  const detail = read('Расскажи подробнее','detailed');
  assert.notEqual(detail,first);
  assert.match(detail,/дом/iu);
  assert.match(read('На примере?','short'),/конспект|кафе/iu);
  assert.doesNotMatch(read('Что это значит?','short'),/Меркурий|дом|гороскоп/iu);
  assert.equal(editorialReading({chart,question:message+'\nУточнение: А в отношениях?',message:'А в отношениях?',history}),null);
  const uncertain = {...chart,calculated:chart.calculated,uncertainPositions:['mercury']};
  assert.doesNotMatch(editorialReading({chart:uncertain,question:message,message}).text,/Меркурий|Деве/iu);
});

test('a selected-person question about behaviour or support answers the wording shown on that button', async () => {
  const cases = [
    ['Как поддержать его, когда он слишком требователен к себе?', /назови конкретную деталь и предложи/iu],
    ['Как он обычно выражает раздражение?', /первая реакция.*(?:сказать|вернуться|спорить|замолчать)/iu],
    ['Какие сценарии у него могут повторяться?', /повторяющийся сюжет.*(?:браться|держаться|обсуждению|переживания)/iu],
    ['Что его по-настоящему увлекает?', /клубе|турнир|мастерить|музыку/iu],
    ['Как он проживает эмоции?', /прожить сильное чувство/iu],
    ['Как он выражает свои мысли?', /в разговоре этому человеку/iu],
    ['Как он отстаивает свои границы?', /этот человек может.*(?:сказать|назвать|предложить|попросить)/iu],
    ['Что ему интересно развивать?', /направление.*(?:организатора|прикладное|области|творческий)/iu],
    ['Как он справляется со страхом не справиться?', /когда есть страх ошибиться/iu],
    ['Как он отпускает то, что уже не подходит?', /прежнее занятие.*теряет смысл/iu],
  ];
  for (const profile of [own,close]) {
    for (const [message,pattern] of cases) {
      const {chart} = chartContext(profile,message,now,{subject:{relation:'partner',gender:'male'}});
      const {answer} = await writer.answer({message,history:[],chart,length:'short',forecast:null});
      assert.match(answer,pattern,message);
      assert.match(answer,/в выбранной карте/iu,message);
      assert.equal(wrongCalculatedClaim(answer,chart),false,message);
    }
  }
});

test('editorial money, study and requests about a different owner use the right chart', () => {
  for (const message of ['Какой способ учиться мне ближе?', 'Какой подход к деньгам мне ближе?']) {
    const readings = [own,close].map(profile=>editorialReading({chart:chartContext(profile,message,now).chart,question:message,message}).text);
    assert.notEqual(...readings);
    assert.notEqual(...readings.map(text=>text.split('В твоей карте')[0].split('В денежной части')[0]));
  }
  for (const [message,subject] of [['Какой подход к деньгам ему ближе?',null],['Что помогает мне восстановить силы?',{relation:'sibling',gender:'female'}],['Какой способ учиться ему ближе?',{relation:'sibling',gender:'female'}]]) {
    const {chart} = chartContext(close,message,now,{subject});
    assert.match(editorialReading({chart,question:message,message}).text,/выбери/iu);
  }
  assert.equal(editorialSuggestion('Как он принимаю важные решения?').id,'general-3');
});

test('a request for the chart explains the actual indicator behind each everyday suggestion', async () => {
  for (const [topic,fact,explanation] of [
    ['Какой способ учиться мне ближе?', /Меркурий в Деве/iu, /усвоить новое/iu],
    ['Как мне проще договариваться с людьми?', /Меркурий в Деве/iu, /уточняют условия/iu],
    ['Что помогает мне яснее выражать мысли?', /Меркурий в Деве/iu, /мысль превращается/iu],
    ['Какой подход к деньгам мне ближе?', /второй дом начинается в Деве/iu, /распоряжаться тем, что уже есть/iu],
    ['Как мне увереннее обращаться с деньгами?', /второй дом начинается в Деве/iu, /решить, тратить ли деньги/iu],
  ]) {
    const {chart} = chartContext(own,topic,now);
    const {answer:first} = await writer.answer({message:topic,history:[],chart,length:'medium',forecast:null});
    const message = 'А по карте?';
    const history = [{role:'user',content:topic},{role:'assistant',content:first}];
    const follow = chartContext(own,message,now,{history}).chart;
    const {answer:second} = await writer.answer({message,history,chart:follow,length:'medium',forecast:null});
    assert.notEqual(first,second,topic);
    assert.match(second,fact,second);
    assert.match(second,explanation,second);
    assert.match(second,/знаком связывают/iu,second);
    assert.equal(wrongCalculatedClaim(second,follow),false,second);
  }
});

test('advice for the same Mercury differs with the task and money confidence gets a purchase example', async () => {
  for (const [message,match] of [
    ['Как мне проще договариваться с людьми?', /договориться об одной конкретной вещи/iu],
    ['Какой способ учиться мне ближе?', /повторить без подсказки/iu],
    ['Что помогает мне яснее выражать мысли?', /описать знакомый случай по порядку/iu],
    ['Какой подход к деньгам мне ближе?', /в день поступления отметить обязательные расходы/iu],
    ['Как мне увереннее обращаться с деньгами?', /перед покупкой наушников.*сравнить цену/iu],
  ]) {
    const {chart} = chartContext(own,message,now);
    const {answer} = await writer.answer({message,chart,history:[],length:'medium',forecast:null});
    assert.match(answer,match,message);
    if (message.includes('увереннее')) assert.doesNotMatch(answer,/по понятным статьям|в день поступления/iu);
  }
});

test('criteria for choosing a vacancy and a reading of suitable work answer different questions', async () => {
  for (const [profile,subject,choice,fit] of [
    [own,null,'Что помогает мне выбирать работу?','Какая работа мне подходит?'],
    [close,{relation:'partner',gender:'male'},'Что помогает ему выбирать работу?','Какая работа ему подходит?'],
  ]) {
    const get = async (message,history=[]) => {
      const {chart} = chartContext(profile,message,now,{history,subject});
      const {answer} = await writer.answer({message,history,chart,length:'medium',forecast:null});
      assert.equal(wrongCalculatedClaim(answer,chart),false,message);
      return answer;
    };
    const first = await get(choice);
    const second = await get(fit);
    assert.match(first,/сравнить вакансии/iu);
    assert.match(first,/на собеседовании можно спросить/iu);
    assert.doesNotMatch(second,/сравнить вакансии|на собеседовании можно спросить/iu);
    assert.match(await get('А по карте?',[{role:'user',content:choice},{role:'assistant',content:first}]),/при сравнении вакансий здесь важен Марс/iu);
  }
});
