import assert from 'node:assert/strict';
import {test} from 'node:test';
import {natalChart} from '../server/astro-chart.js';
import {foreignChartClarification,selectedPositionAnswer} from '../server/chat-answer-contract.js';
import {explicitThirdPersonGender,foreignChartReference} from '../server/chat-subject.js';
import {natalFactReply,natalFactTurn} from '../server/natal-fact-dialogue.js';

const own={kind:'visitor'};
const sister={kind:'selected',relation:'sibling',gender:'female',label:'Сестра'};
const partner={kind:'selected',relation:'partner',gender:'male',label:'Партнёр'};
function chart(birthUtc,subject=own,timeKnown=true) {
 const n=natalChart({birthUtc,latitude:55.7558,longitude:37.6173,timeKnown});
 return {subject,calculated:{positions:n.planets,angles:n.angles}};
}
const mine=chart('2002-10-09T00:02:00Z');
const sisters=chart('2000-12-25T11:30:00Z',sister);
const partners=chart('1998-06-01T13:45:00Z',partner);
const noTime=chart('2002-10-09T08:00:00Z',own,false);
const history=(...messages)=>messages.flatMap(content=>[{role:'user',content},{role:'assistant',content:'Ответ на предыдущий вопрос.'}]);
const answer=(message,c,prior=[])=>natalFactReply(natalFactTurn(message,prior),c,c?.subject?.kind==='selected'?{subject:c.subject}:null);

test('planet ownership does not depend on where the visitor puts the question word',()=>{
 for(const q of ['А Луна у неё где?','Луна где у неё?', 'А у неё где Луна?', 'Где её Луна?', 'У неё Луна в каком доме?', 'А Луна-то у неё в каком доме?', 'Хорошо, а в каком у неё доме Луна?']){
   assert.equal(foreignChartReference(q),true,q);
   assert.match(foreignChartClarification(q,{subject:partner},partners),/О ком|Выбери/u,q);
   assert.match(foreignChartClarification(q,null,mine),/О ком|Выбери/u,q);
   assert.match(foreignChartClarification(q,{subject:{relation:'other'}},null),/Уточни/u,q);
   assert.equal(foreignChartClarification(q,{subject:sister},sisters),null,q);
   assert.match(selectedPositionAnswer(q,{subject:sister},sisters),/Луна.{0,30}8-м доме/u,q);
 }
 assert.equal(foreignChartReference('Что означает Луна в его истории?'),false);
 const now='Где у неё в карте сейчас расположена Луна?';
 assert.equal(foreignChartReference(now),true);
 assert.match(foreignChartClarification(now,{subject:partner},partners),/О ком/u);
 assert.match(selectedPositionAnswer(now,{subject:sister},sisters),/при рождении или.{1,38}сегодня/u);
 assert.equal(selectedPositionAnswer('Где у неё сейчас транзитная Луна?',{subject:sister},sisters),null);
 assert.equal(explicitThirdPersonGender('Как ей легче восстановиться?'),'female');
 assert.equal(explicitThirdPersonGender('Что подойдёт ему и ей?'),'mixed');
});

test('one-word sign uses the last relevant question and the current calculated owner',()=>{
 const prior=history('Где у моей сестры Меркурий?');
 for(const ask of ['Мне нужен только знак, одним словом.','Только название знака, пожалуйста.','Одним словом?']){
   assert.equal(answer(ask,sisters,prior),'Козерог',ask);
   assert.match(answer(ask,partners,prior),/Выбери/u);
 }
 assert.equal(answer('Назови только знак',mine,history('Где моя Венера?')),'Скорпион');
 assert.equal(answer('Назови только знак моей Луны, одним словом.',mine),'Скорпион');
 assert.equal(answer('Одним словом?',mine,history('Как выбрать работу?')),null);
 assert.doesNotMatch(answer('Только знак',mine,history('Где моя Венера?','А что с карьерой?')),/Скорпион|Близнецы/u);
 assert.match(answer('Только знак',partners,history('Где моя Венера?')),/себе|свой профиль/u);
});

test('an explicit planet sign question returns its calculated sign for the named owner',()=>{
 const mars='Après? Нет, давай по-русски. На какой знак указывает мой Марс?';
 for(const q of [mars,'На какой знак зодиака указывает у меня Марс?', 'Скажи, пожалуйста, Марс у меня в каком знаке?']){
   assert.equal(answer(q,mine),'Дева',q);
 }
 const her='Уточню один момент. На какой знак указывает её Венера?';
 assert.equal(answer(her,sisters),sisters.calculated.positions.venus.sign);
 assert.match(answer(her,partners),/О ком|Выбери/u);
 assert.equal(answer('На какой знак указывает его Марс?',partners),'Близнецы');
 assert.match(answer('Марс у него в каком знаке?',sisters),/О ком|Выбери/u);
 assert.match(answer(mars,sisters),/себе|свой профиль/u);
 assert.match(answer(mars,{...mine,uncertainPositions:['mars']}),/время рождения/u);
 assert.equal(answer('Одним словом?',mine,history(mars)),'Дева');
 for(const q of ['На какой знак указывает мой 7 дом?', 'На какой знак указывает мой Марс как управитель 7 дома?', 'На какой знак указывает мой транзитный Марс?', 'Рассмотрим гипотетическую карту. На какой знак указывает мой Марс?', 'На какой знак указывает мой Марс и что это значит?'])
   assert.equal(natalFactTurn(q),null,q);
});

test('R is explained generally and a personal motion question uses the actual flag',()=>{
 const topic='На карте рядом с Меркурием стоит буква R. Это про что?';
 const definition=answer(topic,null);
 assert.match(definition,/кажется|кажет/u);
 assert.doesNotMatch(definition,/памят|плох|партнё/u);
 const follow='И у меня он такой или обычный?';
 assert.match(answer(follow,mine,history(topic)),/Меркурий.{0,30}прямо/u);
 assert.match(answer('А у меня он тоже ретроградный?',mine,history(topic)),/Меркурий.{0,30}прямо/u);
 const retro=chart('2002-09-25T00:02:00Z');
 assert.equal(retro.calculated.positions.mercury.retrograde,true);
 assert.match(answer(follow,retro,history(topic)),/пометку R|ретроградное/u);
 assert.match(answer(follow,{...retro,uncertainRetrograde:['mercury']},history(topic)),/время/u);
 assert.equal(answer(follow,mine,history(topic,'Как говорить с начальником?')),null);
 assert.equal(answer('Как ретроградный Марс в моём 2 доме влияет на доход?',mine),null);
 assert.match(answer('Мой Марс ретроградный?',partners),/себе|свой профиль/u);
});

test('combined signs use one sentence when requested and do not guess an uncertain Moon',()=>{
 const topic='Чем отличается мой лунный знак от солнечного?';
 const follow='Назови оба моих знака в одном предложении.';
 assert.match(answer(topic,mine),/Лунный знак — Скорпион, солнечный — Весы\..+чувств/u);
 assert.equal(answer(follow,mine,history(topic)),'Лунный знак — Скорпион, солнечный — Весы.');
 assert.match(answer(follow,{...noTime,uncertainPositions:['moon']},history(topic)),/Лунный знак может меняться в течение суток, солнечный — Весы\./u);
 assert.match(answer(follow,sisters,history(topic)),/себе|свой профиль/u);
});

test('unknown times still allow stable placements, and an informational question can leave a missing chart',()=>{
 const q='Дату рождения знаю, а время только примерно. Ты точно можешь назвать мой восходящий знак?';
 assert.match(answer(q,noTime),/Приблизительного времени может не хватить/u);
 for(const ask of ['Без времени рождения можно точно сказать, какой у меня асцендент?', 'Не знаю время рождения. Как определить мой асцендент?'])
   assert.match(answer(ask,noTime),/^Без времени рождения точно определить асцендент нельзя\./u,ask);
 const next='А что в моей карте можно посмотреть и без часов?';
 const a=answer(next,{...noTime,uncertainPositions:['moon']},history(q));
 assert.match(a,/Солнце в Весах/u);assert.doesNotMatch(a,/Луна|куспид/u);
 const missing='Я ещё не вводила дату рождения. Ты уже знаешь, где у меня Венера?';
 assert.match(answer(missing,{missing:true}),/дата и город/u);
 assert.match(answer('А вообще за что Венера отвечает?',null,history(missing)),/симпатию/u);
 assert.doesNotMatch(answer('За что отвечает Венера в астрологии?',null),/потер|не гарантирует|нет партн/u);
});

test('a return from an unrelated topic gives the requested position without a personality label',()=>{
 const prior=history('Как распаковать файл?');
 assert.equal(answer('Ладно, вернёмся к карте. В каком знаке у меня Марс?',mine,prior),'Марс в Деве.');
 assert.equal(answer('Тогда про меня: в каком доме у меня Луна?',mine,prior),'Луна в 3-м доме.');
});

test('switching from a client conversation to a planet house gives the requested personal fact',()=>{
 const prior=history('Как ответить клиенту, который просит скидку?', 'Можно чуть мягче?');
 for(const ask of ['Теперь другой вопрос: в каком доме моя Венера?', 'А теперь сменим тему. В каком доме у меня Венера?']){
   assert.equal(answer(ask,mine,prior),'Венера в 3-м доме.');
   assert.match(answer(ask,noTime,prior),/дом не определён без точного времени рождения/u);
   assert.match(answer(ask,sisters,prior),/себе|свой профиль/u);
 }
 for(const ask of ['Теперь другой вопрос: в каком доме Венера у моей сестры?', 'Теперь другой вопрос: в каком доме моя транзитная Венера?', 'Теперь другой вопрос: в каком доме моя Венера? Объясни простыми словами.', 'Предположим, что это моя карта. В каком доме моя Венера?'])
   assert.equal(natalFactTurn(ask,prior),null,ask);
});
