import test from 'node:test';
import assert from 'node:assert/strict';
import {natalChart} from '../server/astro-chart.js';
import {careerOptions,choiceFollowUp,personalChoiceKind} from '../server/career-options.js';
import {careerComparisonAnswer} from '../server/career-reading.js';
import {comparativeReading,ungroundedComparison} from '../server/choice-reading.js';
import {wrongCalculatedClaim} from '../server/chart-answer-check.js';
import {chartContext} from '../server/chat-grounding.js';
import {createLocalChat} from '../server/local-chat.js';
import {groundingQuestion} from '../server/chat-topics.js';

const own={birthUtc:'2002-10-09T00:02:00Z',latitude:55.7558,longitude:37.6173,timeKnown:true};
const other={...own,birthUtc:'1998-06-01T13:45:00Z'};
function chartOf(profile) {
  const natal=natalChart(profile);
  return {calculated:{positions:natal.planets,angles:natal.angles},subject:{kind:'visitor'}};
}
const myChart=chartOf(own), otherChart=chartOf(other);
const compareRole='По моей карте мне комфортнее вести проект или работать над задачей в одиночку?';
const compareProjects='У меня две идеи для проекта: подкаст и занятия с учениками. Как сравнить их по моей карте?';
const compareDiscussion='Как понять по карте, что мне проще — спорить вслух или сначала всё обдумать?';
const follow=(topic,message)=>topic+'\nУточнение: '+message;

test('явный отказ от личной карты сохраняет два названных варианта и даёт их практическое сравнение',()=>{
  const cases=[
    ['Не используй мою карту. Что мне лучше — вести проект или работать над задачей в одиночку?',/команде/u,/самостоятельной работе/u],
    ['Мне ближе делать подкаст или вести уроки? Без моей карты.',/записать объяснение/u,/ученик сразу задаст вопрос/u],
    ['Без моей карты. Хочу выбрать между дизайном и аналитикой.',/Дизайн — набросать/u,/Аналитика — разобрать/u],
    ['Сравни дизайн и аналитику без моей карты.',/Дизайн/u,/Аналитика/u],
  ];
  for(const [question,first,second] of cases) {
    const answer=ungroundedComparison(question,'medium');
    assert.match(answer,first);assert.match(answer,second);
    assert.doesNotMatch(answer,/карт|рождени|Меркурий|Марс|MC|данн\p{L}* в профиле/iu);
  }
  assert.equal(ungroundedComparison('Без карты. Как приготовить ужин?'),null);
});

test('сравнения рабочих ролей, двух занятий и способов разговора сохраняют названную пару',()=>{
  for (const [topic,key] of [
    [compareRole,'projectRole'],['Ему ближе руководить командой или выполнять задачи самостоятельно?','projectRole'],
    [compareProjects,'creativeProject'],['Мне интереснее преподавать или вести подкаст?','creativeProject'],
    [compareDiscussion,'discussionStyle'],['Что мне ближе: ответить сразу или взять паузу?','discussionStyle'],
  ]) assert.equal(personalChoiceKind(topic),key,topic);
  for (const topic of ['Мы записываем подкаст про занятия с учениками. Я хочу улучшить звук.',
    'В статье сравнивают преподавание и подкаст. Как её скачать?',
    'Я хочу вести проект и работать в одиночку. Как объединить эти задачи или хотя бы начать?']) assert.equal(personalChoiceKind(topic),null);
  assert.equal(choiceFollowUp('Что может утомлять именно в подкасте?',compareProjects),true);
  assert.equal(choiceFollowUp('Что может утомлять именно в подкасте?',compareDiscussion),false);
  assert.equal(choiceFollowUp('Что может утомлять именно в самолёте?',compareProjects),false);
});

test('один показатель относится к конкретному выбору и меняется вместе с картой',()=>{
  const evidence='А какой один показатель в моей карте на это указывает?';
  assert.equal(choiceFollowUp(evidence,compareRole),true);
  for (const [chart,expected] of [[myChart,/Марс в Деве/u],[otherChart,/Марс в Близнецах/u]]) {
    const initial=comparativeReading(chart,compareRole,'medium','projectRole');
    const answer=comparativeReading(chart,follow(compareRole,evidence),'medium','projectRole');
    assert.match(initial,/самостоятельн/iu);assert.match(initial,/команд|проект/iu);
    assert.match(answer,expected);assert.doesNotMatch(answer,/MC|Солнце|Меркурий|Венера/u);
    assert.doesNotMatch(answer,/стул|дизайн/u);
    assert.equal(wrongCalculatedClaim(answer,chart),false);
  }
  const jobs='Мне лучше пойти в аналитику или дизайн?';
  const answer=careerComparisonAnswer(myChart,follow(jobs,evidence),'medium',careerOptions(jobs));
  assert.match(answer,/MC в Тельце/u);assert.doesNotMatch(answer,/Марс/u);
});

test('сравнение творческих проектов даёт две разные пробы, уточнение разбирает нагрузку только названного занятия',()=>{
  const initial=comparativeReading(myChart,compareProjects,'medium','creativeProject');
  assert.match(initial,/подкаст/iu);assert.match(initial,/учени/iu);assert.match(initial,/Меркурий в Деве/u);
  const text=comparativeReading(myChart,follow(compareProjects,'Что может утомлять именно в подкасте?'),'medium','creativeProject');
  assert.match(text,/дубл|пауз/iu);assert.doesNotMatch(text,/ученик|ученикам|дом карьеры/iu);
  const unknown={...myChart,uncertainPositions:['mercury']};
  assert.doesNotMatch(comparativeReading(unknown,compareProjects,'medium','creativeProject'),/Меркурий в Деве/u);
});

test('уточнение о разговоре даёт полноценный диалог, привязанный к выбранному положению',()=>{
  const request='А теперь объясни подробнее на примере разговора с другом.';
  assert.equal(choiceFollowUp(request,compareDiscussion),true);
  const initial=comparativeReading(myChart,compareDiscussion,'medium','discussionStyle');
  assert.match(initial,/сначала всё обдумать/iu);
  const expanded=comparativeReading(myChart,follow(compareDiscussion,request),'detailed','discussionStyle');
  assert.ok(expanded.length>=400 && expanded.length<=1800);
  assert.ok((expanded.match(/«/gu)??[]).length>=2);
  assert.match(expanded,/Меркурий в Деве/u);
  assert.ok(!expanded.includes(initial));
  assert.equal(wrongCalculatedClaim(expanded,myChart),false);
  const plain=comparativeReading(myChart,follow(compareDiscussion,'Объясни простыми словами без терминов.'),'short','discussionStyle');
  assert.doesNotMatch(plain,/Меркурий|Деве|планет/iu);
});

test('в живом обработчике сравнение и уточнения используют одну карту, новая тема начинает свой диалог',async()=>{
  const chat=createLocalChat({model:'fixture',fetchImpl:async()=>{throw Error('Unexpected generation for known comparison');}});
  const profile={birthUtc:own.birthUtc,birthLatitude:own.latitude,birthLongitude:own.longitude,birthTime:'04:02'};
  const history=[];
  async function ask(message,p=profile) {
    const {chart}=chartContext(p,message,new Date('2026-11-30T12:00:00Z'),{history});
    assert.ok(chart?.calculated);
    const result=await chat.answer({message,chart,history,forecast:null,length:'medium'});
    history.push({role:'user',content:message},{role:'assistant',content:result.answer});
    return result;
  }
  assert.match((await ask(compareRole)).answer,/самостоятельная задача/iu);
  assert.match((await ask('А какой один показатель в моей карте на это указывает?')).answer,/Марс в Деве/u);
  assert.match((await ask(compareProjects)).answer,/начал[аи] с занятий/u);
  assert.match((await ask('Что может утомлять именно в подкасте?')).answer,/дубл/iu);
  const lessons=(await ask('А что насчёт уроков?')).answer;
  assert.match(lessons,/утомлять необходимость менять объяснение/iu);
  assert.doesNotMatch(lessons,/монтаж|подкаст/iu);
  const expanded=await ask(compareDiscussion);
  const example=await ask('А теперь объясни подробнее на примере разговора с другом.');
  assert.equal(example.length,'detailed');assert.match(example.answer,/Давай позовём всех/u);
  assert.notEqual(example.answer,expanded.answer);
  const unrelated='Сколько минут запекать кабачки?';
  assert.equal(groundingQuestion(unrelated,history),unrelated);
  const switchTopic=[...history,{role:'user',content:unrelated},{role:'assistant',content:'Могу помочь с вопросом по карте.'}];
  assert.equal(groundingQuestion('А что насчёт уроков?',switchTopic),'А что насчёт уроков?');
  const different=(await ask(compareProjects,{...profile,birthUtc:other.birthUtc})).answer;
  assert.match(different,/начать с подкаста/iu);assert.match(different,/Меркурий в Близнецах/u);
});

test('свободный порядок вариантов и пояснение «об этом подробнее» сохраняют полный расчёт',async()=>{
  const project='По моей натальной карте что мне ближе: координировать команду или самому делать задачу?';
  const dispute='На карте видно, почему я медлю перед тем, как вступить в спор, или проще начать говорить сразу?';
  assert.equal(personalChoiceKind('Мне лучше браться за задачу одному или руководить командой?'),'projectRole');
  assert.equal(personalChoiceKind('Мне проще не сразу отвечать в споре или сразу высказаться?'),'discussionStyle');
  const chat=createLocalChat({model:'fixture',fetchImpl:async()=>{throw Error('Unexpected model call');}});
  for (const [first,second,point] of [[project,'Какой один показатель это объясняет?',/Марс в Деве/u],
    [dispute,'Теперь расскажи об этом подробнее на примере разговора с другом.',/Меркурий в Деве/u]]) {
    const history=[];
    for(const message of [first,second]) {
      const profile={birthUtc:own.birthUtc,birthLatitude:own.latitude,birthLongitude:own.longitude,birthTime:'04:02'};
      const {chart}=chartContext(profile,message,new Date('2026-11-30T12:00:00Z'),{history});
      assert.ok(chart?.calculated,message);
      if (message===second) assert.ok(groundingQuestion(message,history).startsWith(first));
      const result=await chat.answer({message,chart,history,forecast:null,length:'medium'});
      assert.match(result.answer,point);
      if (message===second && first===project) assert.doesNotMatch(result.answer,/Солнце|Меркурий|MC/u);
      if (message===second && first===dispute) {
        assert.equal(result.length,'detailed');
        assert.match(result.answer,/Друг говорит:/u);assert.ok(result.answer.length>400);
      }
      history.push({role:'user',content:message},{role:'assistant',content:result.answer});
    }
  }
});
