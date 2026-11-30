import {test} from 'node:test';
import assert from 'node:assert/strict';
import {everydayDialogueAnswer, everydayNeedsChart} from '../server/everyday-dialogue.js';
import {natalChart} from '../server/astro-chart.js';

function exchange(message, history=[], chart=null, length='medium') {
  const answer=everydayDialogueAnswer({message,history,chart,length});
  if(answer) history.push({role:'user',content:message},{role:'assistant',content:answer});
  return answer;
}

test('affection at a distance gives a sendable message without inventing gender or a grievance',()=>{
  const history=[];
  const first=exchange('Мы редко видимся. Как показать, что она мне дорога?',history);
  assert.match(first,/знак внимания/u);
  const second=exchange('Можно прямо фразу, которую ей написать?',history);
  assert.match(second,/^«.+»[.]?$/u);
  assert.doesNotMatch(second,/заслужил|не хватает тепла|обиж|винов/iu);
  assert.ok(!first.includes(second));
});

test('a meeting closes with a usable line; one sentence stays one sentence',()=>{
  const history=[];
  const first=exchange('На планёрке все кивают, а потом каждый понимает по-своему. Что сказать?',history);
  assert.match(first,/кто.{0,20}задачу.{0,24}когда/iu);
  const answer=exchange('А одной фразой, чтобы не звучать начальником?',history);
  assert.match(answer,/^«[^?!\.]+\?»$/u);
  assert.ok(!first.includes(answer));
});

test('a warmer message preserves the saving goal and does not offer to pay for everyone',()=>{
  const history=[];
  const first=exchange('Коплю на отпуск, а друзья всё время приглашают в ресторан. Как с ними поговорить?',history);
  assert.match(first,/на отпуск.{0,30}пропущу/iu);
  const second=exchange('Дай вариант потеплее, без оправданий.',history);
  assert.match(second,/^«.*увидеть.*вместе\?»$/u);
  assert.doesNotMatch(second,/оплат|угощ|бюджет|подарок|оправд/iu);
});

test('household objection gets an answer to the objection plus a reversible agreement',()=>{
  const history=[];
  assert.match(exchange('Как поговорить с мужем, если мы постоянно ссоримся из-за уборки?',history),/недел/u);
  assert.match(exchange('А если он скажет «и так чисто»?',history),/«Понимаю.*раковин.*на неделю.*по очереди\?»/u);
  assert.equal(exchange('А если он ответит «мне и так чисто»?',[]),null);
  assert.equal(exchange('Какие чистые аспекты в моей карте?',history),null);
});

test('a repeat discount request can be answered in two concise, different messages',()=>{
  const history=[];
  const first=exchange('Заказчик опять просит скидку. Как спокойно назвать цену?',history);
  assert.match(first,/цена остаётся прежней/iu);
  const two=exchange('Два коротких варианта сообщения клиенту, пожалуйста.',history);
  assert.match(two,/^1\. «[^\n]+»\.\n2\. «[^\n]+»$/u);
  assert.doesNotMatch(two,/из-за давления|в рассрочку|материал/iu);
  assert.equal(exchange('Я покупатель, сам прошу скидку. Как ответить?',[]),null);
});

test('chart of the speaker is used for introductions and a topic change to concentration',()=>{
  const natal=natalChart({birthUtc:'2002-10-09T00:02:00Z',latitude:55.75,longitude:37.62,timeKnown:true});
  const chart={calculated:{positions:natal.planets},subject:{kind:'visitor'}};
  const history=[];
  const intro='Теряюсь при знакомстве с новыми людьми. Что в моей карте про общение?';
  const focus='Теперь про другое. Как у меня с концентрацией, когда вокруг шумно?';
  assert.ok(everydayNeedsChart(intro,history));
  assert.match(exchange(intro,history,chart),/деталь.+Меркурий в Деве/su);
  assert.ok(everydayNeedsChart(focus,history));
  const a=exchange(focus,history,chart);
  assert.match(a,/шумно.{0,200}Меркурий в Деве/su);
  assert.doesNotMatch(a,/знакомств/iu);
  assert.match(exchange('А по карте?',history,chart),/удерживать.*задачу/iu);
  assert.match(exchange(focus,[],{...chart,subject:{kind:'selected',relation:'sibling'}}),/Моя карта/u);
  const uncertain=exchange(focus,[],{...chart,uncertainPositions:['mercury']});
  assert.doesNotMatch(uncertain,/Меркурий в Деве/u);
  const second=natalChart({birthUtc:'1998-06-01T13:45:00Z',latitude:55.75,longitude:37.62,timeKnown:true});
  assert.match(exchange(intro,[],{...chart,calculated:{positions:second.planets}}),/открытый вопрос.+Меркурий в Близнецах/su);
  assert.equal(everydayNeedsChart('Как выбрать беруши для концерта?',history),false);
});

test('sharing good news is acknowledged; unrelated messages break old drafting context',()=>{
  const history=[];
  assert.match(exchange('Я сегодня сдала экзамен!',history),/Поздравляю/u);
  assert.match(exchange('Спасибо, мне сейчас просто хотелось поделиться.',history),/^Спасибо, что рассказываешь\.$/u);
  assert.equal(exchange('Я не сдала экзамен!',[]),null);
  assert.equal(exchange('Может быть, я сдам экзамен?',[]),null);
  const old=[{role:'user',content:'Клиент просит скидку. Как ответить?'},{role:'assistant',content:'Ответ клиенту.'},{role:'user',content:'Теперь расскажи о моей Луне.'},{role:'assistant',content:'Ответ о Луне.'}];
  assert.equal(exchange('Можно помягче?',old),null);
  assert.equal(exchange('Расскажи о Венере подробнее',old),null);
});

test('the site returns exactly the requested drafts and keeps unrelated menu or arithmetic questions out',async()=>{
  const {createLocalChat}=await import('../server/local-chat.js');
  const {chartContext}=await import('../server/chat-grounding.js');
  const writer=createLocalChat({model:'fixture',fetchImpl:async()=>{throw Error('Unexpected model generation');}});
  const history=[];
  for (const message of ['Коплю на поездку, приятели приглашают в ресторан. Как отказаться?', 'А можно ту же мысль, но теплее?']) {
    const {chart}=chartContext(null,message,new Date(),{history});
    const r=await writer.answer({message,history,chart,forecast:null});
    assert.equal(r.answerSource,'context');
    if(history.length)assert.match(r.answer,/^«.*вместе\?»$/u);
    history.push({role:'user',content:message},{role:'assistant',content:r.answer});
  }
  const drafts='Заказчик просит скидку. Напиши два коротких варианта ответа.';
  const {chart}=chartContext(null,drafts);
  const two=await writer.answer({message:drafts,history:[],chart,forecast:null});
  assert.match(two.answer,/^1\. «[^\n]+»\.\n2\. «[^\n]+»$/u);
  const three=exchange('Три коротких варианта ответа, пожалуйста.',[{role:'user',content:drafts},{role:'assistant',content:two.answer}]);
  assert.equal(three?.split('\n').length,3);
  for(const q of ['Коплю на отпуск, встречаемся с друзьями в кафе. Где найти меню?', 'Клиент просит скидку, сколько будет 10% от двух тысяч?', 'В кафе сегодня скидка. Что такое ретроградность?']) {
    assert.equal(exchange(q,[]),null,q);
  }
});

test('the question being asked takes precedence over an earlier offer, discount or meeting',()=>{
  const invite=exchange('Я больше не коплю на отпуск. Друзья зовут меня в кафе, и я хочу согласиться. Что им сказать?');
  assert.match(invite,/присоединюсь/u);
  assert.doesNotMatch(invite,/отказ|бюджет|кафе.*пропущу/iu);
  const meeting=exchange('Скидку мне клиент не просил, мы оба согласовали цену. Как ему предложить время встречи?');
  assert.match(meeting,/удобно встретиться/iu);
  assert.doesNotMatch(meeting,/скидк|цен[ау]|стоимость/u);
  const delivery=exchange('Что ответить клиенту, который НЕ просит скидку, а хочет узнать срок доставки?',[]);
  assert.match(delivery,/уточню срок доставки/u);
  assert.doesNotMatch(delivery,/скидк|цен[ау]|завтра|через неделю/iu);
  for (const q of [
    'На созвоне все кивают. А кстати, какого я знака?', 'На собрании все кивают. Как рассчитать асцендент?',
    'Клиент просит скидку. Что ему написать про доставку?', 'Я не коплю на поездку, друзья зовут в кафе. Что им сказать?']) {
    assert.equal(exchange(q,[]),null,q);
  }
  assert.match(exchange('Клиент опять просит скидку. Как ему вежливо отказать?',[]),/цена остаётся прежней/u);
});

test('tone and format can be combined without swallowing a new question; an affectionate draft stays about that person',async()=>{
  const {createLocalChat}=await import('../server/local-chat.js');
  const {chartContext}=await import('../server/chat-grounding.js');
  const writer=createLocalChat({model:'fixture',fetchImpl:async()=>{throw Error('Unexpected generation');}});
  async function turn(message, history) {
    const {chart}=chartContext(null,message,new Date(),{history});
    const r=await writer.answer({message,history,chart,forecast:null});
    assert.equal(r.answerSource,'context');
    history.push({role:'user',content:message},{role:'assistant',content:r.answer});
    return r.answer;
  }
  for(const softer of ['Скажи помягче, одной фразой.', 'Можно немного мягче?', 'Одной фразой помягче.', 'Перефразируй это по-дружески, но в одном предложении.']){
    const h=[];
    await turn('Я коплю на поездку, а приятели зовут в ресторан. Как вежливо отказаться?',h);
    const r=await turn(softer,h);
    assert.match(r,/^«[^.?!]+вместе\?»$/u);
    assert.equal(exchange('А одной фразой, как оформить доставку?',h),null);
  }
  const h=[];
  assert.match(await turn('А как мне выразить симпатию человеку, с которым мы пока далеко друг от друга?',h),/интересно с тобой/iu);
  assert.match(await turn('Подскажи одну фразу для сообщения.',h),/^«Даже на расстоянии[^.!?]+поближе»\.$/u);
});
