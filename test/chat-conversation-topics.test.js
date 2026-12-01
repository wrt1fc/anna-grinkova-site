import assert from 'node:assert/strict';
import {test} from 'node:test';
import {chartContext} from '../server/chat-grounding.js';
import {conversationTopicAnswer, incomeConversationAnswer} from '../server/chat-explanation.js';
import {careerReading} from '../server/career-reading.js';
import {careerOptions} from '../server/career-options.js';
import {lightExampleFor} from '../server/chat-light-examples.js';
import {partnerConversationAnswer,relationshipStyleAnswer} from '../server/relationship-context.js';
import {asksForMeaning, chatTurnFormat, groundingQuestion} from '../server/chat-topics.js';

const profile = {birthUtc:'2002-10-09T00:02:00Z',birthTime:'04:02',birthLatitude:55.75,birthLongitude:37.62};
const now = new Date('2026-11-29T16:00:00Z');

test('a neutral dialogue illustrates the calculated job skill and a second playful one stays on that skill',()=>{
  const chart={calculated:{angles:{mc:{sign:'Овен'}},positions:{}}};
  const message='Что поможет мне расти в профессии?\nУточнение: Покажи это на примере разговора';
  const normal=careerReading(chart,message,'medium','growth');
  assert.match(normal,/«[^»]+»\s*—\s*«[^»]+»/u);
  assert.match(normal,/первый этап/iu);
  const first=lightExampleFor({kind:'growth',chart});
  const second=lightExampleFor({kind:'growth',chart,previousExamples:[first]});
  for(const scene of [first,second])assert.match(scene,/первый шаг|с чего начн[её]м/iu);
  assert.notEqual(first,second);
  assert.equal(lightExampleFor({kind:'growth',chart,previousExamples:[first,second]}),'');
});

test('selected partner, needs and care can be illustrated in speech while respecting their distinct placements',()=>{
  const chart={subject:{kind:'selected',gender:'male',relation:'partner'},relationship:{seventhHouse:{sign:'Козерог'},
    needs:[{key:'venus',sign:'Скорпион'},{key:'moon',sign:'Телец'}]}};
  const partner=partnerConversationAnswer(chart,'medium','example','','',true);
  const needs=relationshipStyleAnswer(chart,'needs','Что для него важно в отношениях?','medium',{example:true,conversation:true});
  const care=relationshipStyleAnswer(chart,'care','Как он выражает заботу?','medium',{example:true,conversation:true});
  for(const reply of [partner,needs,care])assert.match(reply,/«[^»]+»\.?\s*—\s*«[^»]+»/u);
  assert.match(partner,/заранее/iu);
  assert.match(needs,/между нами/iu);
  assert.match(care,/ужин/iu);
});
function advance(history, message, subject) {
  const {chart} = chartContext(profile, message, now, {history,subject});
  const topic = groundingQuestion(message,history);
  const length = chatTurnFormat(message,history,'medium').length;
  const answer = conversationTopicAnswer(chart,topic,length,history);
  history.push({role:'user',content:message},{role:'assistant',content:answer ?? ''});
  return {chart,topic,answer};
}

test('choice, chart evidence and difficulties retain the same two occupations across turns',()=>{
  const history=[];
  const roleQuestion='Хочу выбрать между дизайном и аналитикой. Что из этого мне ближе по карте?';
  const first=advance(history,roleQuestion);
  assert.match(first.answer,/дизайн/iu);
  assert.match(first.answer,/аналитик/iu);
  assert.match(first.answer,/MC в Тельце/u);
  const evidence=advance(history,'Что в моей карте на это указывает?');
  assert.match(evidence.answer,/Марс в Деве/u);
  assert.match(evidence.answer,/дизайн/iu);
  assert.doesNotMatch(evidence.answer,/набросать два варианта/iu);
  const hard=advance(history,'А что будет самым сложным в каждой из этих профессий?');
  assert.ok(hard.topic.startsWith(roleQuestion));
  assert.match(hard.answer,/правки/iu);
  assert.match(hard.answer,/данные/iu);
  assert.equal(advance(history,'Почему не работает отопление?').answer,null);
});

test('occupations are recognized in either order, with a personal decision and no named third option',()=>{
  assert.deepEqual(careerOptions('Мне лучше пойти в аналитику или дизайн?')?.map(o=>o.name),['Аналитика','Дизайн']);
  assert.equal(careerOptions('Что такое дизайн для аналитики?'),null);
  assert.equal(careerOptions('Мне предложили дизайн и аналитику в одном проекте. Как их объединить?'),null);
  assert.equal(careerOptions('Дизайн или аналитика сильней востребованы?'),null);
  assert.equal(careerOptions('Что выбрать: дизайн, маркетинг или аналитику? Мне интересно всё.'),null);
  const {chart}=chartContext({...profile,birthTime:null},'Мне лучше пойти в аналитику или дизайн?');
  assert.ok(chart);
  assert.ok(Array.isArray(chart.uncertainPositions));
});

test('earnings after budgeting explains a service and the actual ruler, then gives a new jargon-free example',()=>{
  const history=[{role:'user',content:'Как мне увереннее обращаться с деньгами?'},{role:'assistant',content:'Составь бюджет.'}];
  const first=advance(history,'А как мне нужно зарабатывать?');
  assert.match(first.answer,/Меркурий в 2 доме/u);
  assert.match(first.answer,/памятку/iu);
  const plain=advance(history,'А попроще?');
  assert.match(plain.answer,/инструкцию/iu);
  assert.doesNotMatch(plain.answer,/управител|бюджет|трат|Меркурий|памятку/iu);
  assert.equal(incomeConversationAnswer(first.chart,'Как мне вести бюджет?','medium'),null);
  const another=advance([],'Что помогает этому человеку больше зарабатывать?',{kind:'selected',relation:'other'});
  assert.match(another.answer,/Меркурий/iu);
  assert.doesNotMatch(another.answer,/твой|тебе|твоей/iu);
  const mismatch=advance([],'А как мне нужно зарабатывать?',{kind:'selected',relation:'sibling',gender:'female'});
  assert.match(mismatch.answer,/свой профиль/u);
});

test('colloquial meaning keeps its scope, a named new definition replaces it',()=>{
  const history=[{role:'user',content:'Какой мужик мне нужен?'},{role:'assistant',content:'Можно…'}];
  for(const message of ['А чо это значит?','а чё это значит?','А это чо значит?']) {
    assert.ok(asksForMeaning(message));
    assert.ok(groundingQuestion(message,history).startsWith(history[0].content));
  }
  assert.equal(asksForMeaning('А чо значит Венера в моей карте?'),false);
});

test('a request for a conversation example contains an actual exchange; interview and manager follow-ups add material',()=>{
  const history=[];
  advance(history,'Я постоянно перебиваю партнёра. Как научиться его слушать?');
  const example=advance(history,'А можешь показать на примере разговора?');
  assert.match(example.answer,/^К примеру:\n—[^\n]+\n—/u);
  const initial=advance(history,'Мне тревожно перед собеседованием. Как мне подготовиться?');
  const details=advance(history,'Расскажи подробнее');
  assert.ok(details.answer.length>initial.answer.length);
  assert.match(details.answer,/вопрос к ним/iu);
  assert.doesNotMatch(details.answer,/Венер|квадрат|страх ошибиться/iu);
  const boss=advance(history,'Мне тревожно перед разговором с начальником. Помоги подготовиться.');
  const next=advance(history,'С чего начать?');
  assert.match(boss.answer,/начальником/iu);
  assert.match(next.answer,/договорённостью/iu);
  assert.ok(!boss.answer.includes(next.answer));
  const sample=advance(history,'Покажи на примере разговора');
  assert.match(sample.answer,/Можно начать так.*приоритеты/u);
  const interviewHistory=[];
  advance(interviewHistory,'Мне тревожно перед собеседованием. Как мне подготовиться?');
  assert.match(advance(interviewHistory,'На примере разговора?').answer,/^К примеру:\n— Расскажите/u);
});

test('simplifying career growth does not replay the previous workplace scene',()=>{
  const q='Что поможет мне расти в профессии?';
  const {chart}=chartContext(profile,q);
  const previous=careerReading(chart,q,'medium','growth');
  const simple=careerReading(chart,q+'\nУточнение: А что это хначит?','short','growth');
  assert.match(simple,/коллеги|задач/iu);
  assert.ok(!previous.includes(simple));
  const expanded=careerReading(chart,q+'\nУточнение: Расскажи подробнее','detailed','growth');
  assert.match(expanded,/Марс в Деве/u);
  assert.doesNotMatch(expanded,/Когда коллега просит|Вот по чему это заметно/u);
  assert.doesNotMatch(simple,/MC|Телец|управитель/u);
});


test('asking what suits a selected man keeps his chart while an explicit personal choice requests the owner',()=>{
  const subject={kind:'selected',relation:'partner',gender:'male'};
  const selected=advance([],'Хочу понять, что ему подойдёт: дизайн или аналитика?',subject);
  assert.match(selected.answer,/MC в Тельце/u);
  assert.match(selected.answer,/аналитика/iu);
  assert.doesNotMatch(selected.answer,/переключись|свой профиль|тебе|твоей/iu);
  const own=advance([],'Хочу выбрать между дизайном и аналитикой.',subject);
  assert.match(own.answer,/свой профиль/u);
});

test('wanting to combine two jobs keeps the actual question; a conjunction in the next sentence cannot create a choice',()=>{
  const combined='У меня есть время и на дизайн, и на аналитику. Хочу их совместить или хотя бы попробовать. С чего начать?';
  assert.equal(careerOptions(combined),null);
  assert.equal(advance([],combined).answer,null);
  assert.deepEqual(careerOptions('Выбираю между дизайном и аналитикой. С чего начать?')?.map(o=>o.name),['Дизайн','Аналитика']);
});

test('expanded career answer renders a paragraph break',()=>{
  const topic='Что поможет мне расти в профессии?';
  const {chart}=chartContext(profile,topic);
  const answer=careerReading(chart,topic+'\nУточнение: Расскажи подробнее','detailed','growth');
  assert.match(answer,/\n\nДля роста/u);
  assert.doesNotMatch(answer,/\\n/u);
});

test('moving from a partner portrait to coworkers grounds communication in Mercury and provides actual dialogue on request',()=>{
  const history=[{role:'user',content:'Какой мужик мне нужен?'},{role:'assistant',content:'Важны доверие и близость.'}];
  const turn=advance(history,'А как мне легче договариваться с коллегами?');
  assert.match(turn.answer,/Меркурий в Деве/u);
  assert.match(turn.answer,/кто возьмёт задачу/u);
  assert.doesNotMatch(turn.answer,/партн[её]р|доход|выгод|зараб|отношени/iu);
  const basis=advance(history,'А по карте?');
  assert.match(basis.answer,/Меркурий в Деве/u);
  assert.doesNotMatch(basis.answer,/по-разному понимают слово/u);
  const sample=advance(history,'А как это сформулировать?');
  assert.match(sample.answer,/^—[^\n]+\n—/u);
  assert.doesNotMatch(sample.answer,/Меркурий|партн[её]р|доход/iu);
  const selected=advance([],'Как ему легче договариваться с коллегами?',{kind:'selected',relation:'sibling',gender:'male'});
  assert.match(selected.answer,/Меркурий в Деве/u);
  assert.doesNotMatch(selected.answer,/твоей карте|тебе подойдёт/iu);
});
