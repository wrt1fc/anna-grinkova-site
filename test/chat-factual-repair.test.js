import assert from 'node:assert/strict';
import {test} from 'node:test';
import {natalOverviewAnswer, wrongCalculatedClaim} from '../server/chart-answer-check.js';
import {answerContractProblems, foreignChartClarification, selectedPositionAnswer} from '../server/chat-answer-contract.js';
import {chartContext} from '../server/chat-grounding.js';
import {SIGN_PREPOSITIONAL} from '../server/anna-method.js';

const chart={calculated:{
  positions:{sun:{sign:'Весы',house:2},venus:{sign:'Скорпион',house:3},moon:{sign:'Скорпион',house:3}},
  aspects:[{first:'sun',second:'pluto',aspect:'sextile'}],
  houseRulers:[{house:10,rulers:[{planet:'venus',house:3}]}],
}};

test('planet positions remain attached to their named planet across ruler appositions',()=>{
  for(const text of [
    'Управитель 10 дома, Венера, стоит в Весах в 3 доме.',
    'Венера, управитель 10 дома, находится в Весах.',
    'Венера — в Весах.',
    'Венера, управитель 10 дома, стоит в Скорпионе, в шестом доме.',
  ]) assert.equal(wrongCalculatedClaim(text,chart),true,text);
  for(const text of [
    'Управитель 10 дома, Венера, стоит в Скорпионе в 3 доме.',
    'Венера, управитель 10 дома, находится в Скорпионе.',
    'Транзитная Венера находится в Весах.',
    'Если Венера в Весах, как выглядел бы такой пример?',
    'Формулировка «Венера — в Весах» здесь неверна.',
  ]) assert.equal(wrongCalculatedClaim(text,chart),false,text);
  assert.equal(wrongCalculatedClaim('Венера, управитель 10 дома, стоит в неизвестном знаке.',chart),false);
});

test('unnamed types of natal aspects must still exist between the two named points',()=>{
  for(const text of [
    'Аспект Солнца к Урану может вызывать резкие сдвиги.',
    'В карте есть аспект между Ураном и Солнцем.',
    'Солнце в аспекте с Ураном.',
    'Между Ураном и Солнцем есть аспект.',
  ]) assert.equal(wrongCalculatedClaim(text,chart),true,text);
  for(const text of [
    'Аспект Плутона к Солнцу помогает замечать перемены.',
    'В карте нет аспекта Солнца к Урану.',
    'Аспект Солнца к Урану не подтверждён.',
    'Есть ли аспект Солнца к Урану?',
    'Если между Солнцем и Ураном есть аспект, разберём его.',
    'Транзитный аспект Солнца к Урану относится к другой дате.',
  ]) assert.equal(wrongCalculatedClaim(text,chart),false,text);
  assert.equal(wrongCalculatedClaim('Аспект Солнца к Урану.',{...chart,partner:{}}),false);
});

test('qualifying an interpretation does not make its supporting natal facts hypothetical',()=>{
  const profile={birthUtc:'2002-10-09T00:02:00Z',birthTime:'04:02',birthLatitude:55.7558,birthLongitude:37.6173};
  const {chart:personal}=chartContext(profile,'Что главное в моей натальной карте?');
  assert.equal(personal.calculated.positions.venus.sign,'Скорпион');
  const interpretation='Возможно, тебе легче работать с людьми, ведь управитель 10 дома, Венера, стоит в ';
  const conditional='Если устаёшь от споров, попробуй взять паузу, ведь управитель 10 дома, Венера, стоит в ';
  for(const lead of [interpretation,conditional]){
    assert.equal(wrongCalculatedClaim(lead+'Весах в 3 доме.',personal),true,lead);
    assert.equal(wrongCalculatedClaim(lead+'Скорпионе в 3 доме.',personal),false,lead);
  }
  assert.equal(wrongCalculatedClaim('Возможно, тебе поможет аспект Солнца к Урану.',personal),true);
  for(const text of [
    'Возможно, Венера в Весах; уточним, какая карта выбрана.',
    'Если в твоей натальной карте управитель 10 дома, Венера, стоит в Весах, это был бы другой разбор.',
    'Допустим, что в этой карте есть аспект Солнца к Урану. Как его обычно трактуют?',
    'Если бы после уточнения времени выяснилось, что Венера в Весах, мы бы пересмотрели трактовку.',
    'Нельзя утверждать, что Венера в Весах.',
  ]) assert.equal(wrongCalculatedClaim(text,personal),false,text);
});

test('a third-person factual question uses the selected chart and the requested detail',()=>{
  const forecast={subject:{relation:'sibling',label:'Брат',gender:'male'}};
  const message='В каком знаке у него Солнце?';
  const profile={birthUtc:'2002-10-09T00:02:00Z',birthTime:'04:02',birthLatitude:55.75,birthLongitude:37.62};
  const context=chartContext(profile,message,new Date(),{subject:forecast.subject});
  assert.ok(context.chart);
  assert.equal(foreignChartClarification(message,forecast,context.chart),null);
  assert.equal(selectedPositionAnswer(message,forecast,context.chart),'В выбранной карте: Солнце в Весах.');
  assert.match(selectedPositionAnswer('В каком доме его Солнце?',forecast,context.chart),/Солнце в \d+-м доме\.$/u);
  assert.match(foreignChartClarification(message,null,chart),/Выбери/u);
  assert.match(foreignChartClarification('В каком знаке её Солнце?',forecast,chart),/Выбери/u);
  assert.match(foreignChartClarification('Что главное в моей натальной карте?',forecast,chart),/свой профиль/u);
  assert.equal(selectedPositionAnswer('В каком доме у него Солнце и как это поможет мне?',forecast,context.chart),null);
  const unknown={...chart,calculated:{...chart.calculated,positions:{sun:{sign:'Весы'}}}};
  assert.match(selectedPositionAnswer('В каком доме у него Солнце?',forecast,unknown),/дом не определён/u);
});

test('an overview starts from a real-life interpretation and simplifies it with a distinct example',()=>{
  const root='Что главное в моей натальной карте?';
  const basic=natalOverviewAnswer(chart,root,root);
  assert.match(basic,/^Возможно.*искать договорённость\. В твоей карте Солнце в Весах/u);
  assert.equal(wrongCalculatedClaim(basic,chart),false);
  for(const message of ['А попроще?','А что это значит?','Можно пример?']){
    const reply=natalOverviewAnswer(chart,root+'\nУточнение: '+message,message);
    assert.match(reply,message==='Можно пример?'?/концерт/u:/когда двое хотят разного/iu);
    assert.doesNotMatch(reply,/Лун|Солнц|Весах|дом[ае]|искать договорённость/u);
  }
  const detail=natalOverviewAnswer(chart,root+'\nУточнение: Расскажи подробнее','Расскажи подробнее','detailed');
  assert.ok(detail.length>=400);
  assert.match(detail,/Луна в Скорпионе/u);
  assert.equal(wrongCalculatedClaim(detail,chart),false);
  assert.equal(natalOverviewAnswer({...chart,solarSignUncertain:true},root,root),null);
  assert.equal(natalOverviewAnswer(chart,root+'\nУточнение: А как это проявляется в работе?','А как это проявляется в работе?'),null);
  assert.ok(answerContractProblems('Главное — что в ней показывается. Солнце в Весах.',{message:root}).length);
});

test('each calculated solar sign has its own plain explanation and example',()=>{
  const topic='Что главное в моей натальной карте?';
  const all=new Set();
  for(const sign of Object.keys(SIGN_PREPOSITIONAL)){
    const c={calculated:{positions:{sun:{sign},moon:{sign}}}};
    const simple=natalOverviewAnswer(c,topic+'\nУточнение: А попроще?','А попроще?');
    const example=natalOverviewAnswer(c,topic+'\nУточнение: Можно пример?','Можно пример?');
    assert.ok(simple?.length<300 && example?.length<360,sign);
    assert.doesNotMatch(simple,/(?<!\p{L})(?:сам|сама|самый|самая|готов[а]?|долж(?:ен|на))(?!\p{L})/iu,sign);
    assert.deepEqual(answerContractProblems(simple,{message:'Без терминов'}),[],sign);
    assert.notEqual(simple,example,sign);
    all.add(simple);
  }
  assert.equal(all.size,12);
});
