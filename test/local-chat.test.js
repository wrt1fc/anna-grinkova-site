import assert from 'node:assert/strict';
import { test } from 'node:test';
import { forecastForDate } from '../server/daily-forecast.js';
import { chatForecastContext, createLocalChat } from '../server/local-chat.js';

// Mimics Ollama's streaming body: one JSON object per line, split into the given text chunks.
function ollamaStream(chunks, { doneReason = 'stop', done = true } = {}) {
  const lines = chunks.map((text) => JSON.stringify({ response: text, done: false }));
  if (done) lines.push(JSON.stringify({ response: '', done: true, done_reason: doneReason }));
  const bytes = new TextEncoder().encode(lines.join('\n') + '\n');
  // Split mid-line on purpose so the reader has to buffer partial JSON.
  const parts = [bytes.slice(0, 7), bytes.slice(7)];
  return { ok: true, body: new ReadableStream({ start(controller) { parts.forEach((part) => controller.enqueue(part)); controller.close(); } }) };
}

const forecast = chatForecastContext(forecastForDate('2026-10-07'));

test('a detailed comparison of house boundaries explains the same chart under two systems', async () => {
  const message = 'Почему в разных системах домов границы домов отличаются?';
  const incorrect = 'В одной системе отсчёт начинают по восходу Солнца, в другой — по асценденту. Положение планет при этом не меняется.';
  for (const raw of [incorrect, incorrect + ' ' + Array.from({length: 7}, (_, i) => `На схеме под номером ${i + 1} проведена другая линия внутри круга.`).join(' ')]) {
    let calls = 0;
    const writer = createLocalChat({ model: 'fixture', fetchImpl: async () => { calls++; return ollamaStream([raw]); } });
    const result = await writer.answer({ message, history: [], forecast, length: 'detailed' });
    assert.ok(calls <= 2 && result.answer.length >= 400);
    assert.match(result.answer, /К примеру,.*асцендент/iu);
    assert.match(result.answer, /целых знаков/u);
    assert.match(result.answer, /двенадцатом/u);
    assert.doesNotMatch(result.answer, /восход\p{L}* солнца/iu);
  }
});

test('a fresh relationship question drops only day history, while a follow-up keeps it', async () => {
  const {historyForQuestion}=await import('../server/local-chat.js');
  const history=[{role:'user',content:'Что означает моя карта дня?'},{role:'assistant',content:'Карта предлагает остановиться.'},{role:'user',content:'Мы давно вместе.'},{role:'assistant',content:'Важно слышать друг друга.'}];
  assert.deepEqual(historyForQuestion(history,'как у меня будут обстоять дела с отношениями?'),history.slice(2));
  assert.deepEqual(historyForQuestion(history,'Что это значит для отношений?'),history);
  assert.deepEqual(historyForQuestion(history,'А какой прогноз на сегодня?'),history);
});

test('missing natal data produces a useful relationship clarification without invented planets', async () => {
  const deltas=[];
  const chat=createLocalChat({model:'test-model',fetchImpl:async()=>{throw Error('must not invent a chart')}});
  const reply=await chat.answer({message:'Как у меня будут обстоять дела с отношениями?',history:[],forecast,chart:{missing:'Нет данных рождения'},onDelta:d=>deltas.push(d)});
  assert.match(reply.answer,/дату, время и город рождения/);
  assert.match(reply.answer,/сейчас в паре/);
  assert.doesNotMatch(reply.answer,/карт[ае] дня|Венер|Сатурн|не могу предсказывать/iu);
  assert.deepEqual(deltas,[reply.answer]);
});

test('a repeated long sentence split across chunks never reaches the visitor or final answer', async () => {
  const sentence = 'Сатурн в Скорпионе в восьмом доме связан со страхом не выдержать давления.';
  const next = '\n\nПопробуй выбрать одну небольшую задачу на сегодня.';
  const deltas = [];
  const reply = await chatReturning([sentence, ' ' + sentence.slice(0, 30), sentence.slice(30), ' ' + sentence, next], {})
    .answer({ message: 'Что значит Сатурн?', history: [], forecast, onDelta: (delta) => deltas.push(delta) });
  assert.equal(reply.answer, 'Привет! ' + sentence + next);
  assert.equal(deltas.join(''), reply.answer);
});

test('different sentences about the same planet are preserved', async () => {
  const text = 'Луна в Водолее связана с потребностью в свободе и общении. Луна в седьмом доме подчёркивает важность партнёрских отношений.';
  const reply = await chatReturning([text], {}).answer({ message: 'Что значит Луна?', history: [], forecast });
  assert.equal(reply.answer, 'Привет! ' + text);
});

function chatReturning(chunks, options, capture = {}) {
  return createLocalChat({ model: 'qwen3.5:4b', fetchImpl: async (url, request) => {
    Object.assign(capture, { url, request, payload: JSON.parse(request.body) });
    return ollamaStream(chunks, options);
  } });
}

test('a wrong natal sign is retried before any text reaches the visitor', async () => {
  const chart = { planets: ['Луна 12°00′ Водолей, 7 дом'] };
  let calls = 0;
  const deltas = [];
  const chat = createLocalChat({ model: 'anna-v4', fetchImpl: async () => ollamaStream([
    ++calls === 1 ? 'Луна в Льве подчёркивает желание признания и внимания.' : 'Луна в Водолее связана с потребностью в свободе и общении.',
  ]) });
  const reply = await chat.answer({ message: 'Расскажите про Луну', history: [], forecast, chart, onDelta: (delta) => deltas.push(delta) });
  assert.equal(calls, 2);
  assert.equal(deltas.join(''), reply.answer);
  assert.equal(reply.answer.includes('Льве'), false);
});

test('a second wrong natal sign fails without streaming the false claim', async () => {
  const deltas = [];
  await assert.rejects(chatReturning(['Луна в Льве подчёркивает желание признания и внимания.'], {}).answer({
    message: 'Расскажите про Луну', history: [], forecast, chart: { planets: ['Луна 12°00′ Водолей, 7 дом'] }, onDelta: (delta) => deltas.push(delta),
  }), /contradicted/);
  assert.deepEqual(deltas, []);
});

test('chat returns validated conversational text built from calculated facts and the approved project context', async () => {
  const capture = {};
  const deltas = [];
  const reply = await chatReturning(['Карта поднимает ', 'тему выбора. ', 'Сначала проверь факты.'], {}, capture)
    .answer({ message: 'На что обратить внимание сегодня?', history: [], forecast, visitorName: 'Мария', onDelta: (delta) => deltas.push(delta) });
  assert.equal(reply.answer, 'Привет! Карта поднимает тему выбора. Сначала проверь факты.');
  assert.deepEqual(deltas, [reply.answer]);
  assert.equal(reply.truncated, false);
  assert.equal(capture.url, 'http://127.0.0.1:11434/api/generate');
  assert.equal(capture.payload.stream, true);
  assert.equal(capture.payload.format, undefined);
  const prompt = JSON.parse(capture.payload.prompt);
  assert.deepEqual(prompt.forecast.sky, forecast.sky);
  assert.equal(prompt.forecast.reading.theme, forecast.reading.theme);
  assert.equal(prompt.forecast.card, undefined);
  assert.equal(prompt.visitorName, 'Мария');
  assert.deepEqual(prompt.materials, []);
  assert.ok(prompt.facts.some((fact) => fact.includes('Фортуна')));
  assert.equal(JSON.stringify(prompt).includes('birthTime'), false);
  assert.match(capture.payload.system, /не выдавай себя за живого специалиста/i);
});

test('chat passes retrieved materials and the profile subject into the prompt', async () => {
  const capture = {};
  const subjectForecast = chatForecastContext(forecastForDate('2026-10-07'), { relation: 'partner', label: 'Партнёр' });
  await chatReturning(['Ответ про партнёра по расчёту.'], {}, capture)
    .answer({ message: 'Что у партнёра?', history: [], forecast: subjectForecast, materials: [{ text: 'Луна показывает заботу.' }] });
  const prompt = JSON.parse(capture.payload.prompt);
  assert.deepEqual(prompt.forecast.subject, { relation: 'partner', label: 'Партнёр' });
  assert.equal(prompt.materials[0].text, 'Луна показывает заботу.');
});

test('chat rejects a stream that ends early or leaves no usable sentence', async () => {
  await assert.rejects(chatReturning(['Достаточно длинный ответ'], { done: false }).answer({ message: 'Тест', history: [], forecast }));
  await assert.rejects(chatReturning(['Слишком кратко'], {}).answer({ message: 'Тест', history: [], forecast }));
  await assert.rejects(chatReturning(['обрыв без точки и без конца'], { doneReason: 'length' }).answer({ message: 'Тест', history: [], forecast }));
});

test('a reply cut by the length budget ends at its last full sentence', async () => {
  const reply = await chatReturning(['Луна показывает заботу. Венера показывает притяжение. А дальше обры'], { doneReason: 'length' })
    .answer({ message: 'Тест', history: [], forecast });
  assert.equal(reply.truncated, true);
  assert.equal(reply.answer, 'Привет! Луна показывает заботу. Венера показывает притяжение.');
});

test('chat passes the visitor abort signal to the model request', async () => {
  const capture = {};
  const controller = new AbortController();
  await chatReturning(['Карта поднимает тему выбора и паузы.'], {}, capture)
    .answer({ message: 'Тест', history: [], forecast, signal: controller.signal });
  assert.equal(capture.request.signal.aborted, false);
  controller.abort();
  assert.equal(capture.request.signal.aborted, true);
});

test('chat prompt carries the length instruction and keeps answers within its size', async () => {
  const capture = {};
  const short = await chatReturning(['Луна показывает, через что ты чувствуешь заботу.'], {}, capture)
    .answer({ message: 'Тест', history: [], forecast, length: 'short' });
  assert.equal(short.length, 'short');
  const prompt = JSON.parse(capture.payload.prompt);
  assert.equal(prompt.length, 'short');
  assert.match(prompt.lengthInstruction, /1–2 предложения/);
  assert.ok(capture.payload.options.num_predict < 300);
  const tooLong = await chatReturning(Array(80).fill('Слово. ')).answer({ message: 'Тест', history: [], forecast, length: 'short' });
  assert.equal(tooLong.truncated, true);
  assert.ok(tooLong.answer.length <= 400 && tooLong.answer.endsWith('.'));
  const detailed = await chatReturning(Array.from({length:8},(_,i)=>`Пояснение ${i}: разные ожидания стоит обсуждать, чтобы понимать потребности друг друга. `)).answer({ message: 'Тест', history: [], forecast, length: 'detailed' });
  assert.equal(detailed.truncated, false);
  await assert.rejects(chatReturning(['Тест']).answer({ message: 'Тест', history: [], forecast, length: 'huge' }));
});

test('a vague relationship answer after style and length retries develops a concrete conflict in everyday language',async()=>{
  let calls=0;const deltas=[];const payloads=[];
  const writer=createLocalChat({model:'fixture',fetchImpl:async(_url,request)=>{
    payloads.push(JSON.parse(request.body)); calls++;
    return ollamaStream([calls===1
      ? Array.from({length:8},(_,i)=>`Пояснение ${i}: в отношениях важно говорить о том, что каждый ждёт от другого. `).join(' ')+'Вы можете обсудить это спокойно.'
      : 'Ссоры часто начинаются с разных ожиданий. Один хочет спокойствия, другой активности. Ожидания нужно уточнять друг у друга.']);
  }});
  const result=await writer.answer({message:'Почему мы с партнёром часто ссоримся?',history:[],forecast,length:'detailed',onDelta:d=>deltas.push(d)});
  assert.equal(calls,3);
  assert.match(payloads.at(-1).system,/бытовом примере/);
  assert.equal(result.answerSource,'server-fallback');
  assert.ok(result.answer.length>=400);
  assert.match(result.answer,/К примеру,.*совет/iu);
  assert.match(result.answer,/последнюю ссору/iu);
  assert.doesNotMatch(result.answer,/ожидания нужно уточнять/iu);
  assert.deepEqual(deltas,[result.answer]);
});

test('two completed short detailed generations keep a checked explanation and never publish an intermediate draft',async()=>{
  const first='Транзит — это положение планеты в выбранный день относительно натальной карты. Например, можно сравнить координату Луны сегодня с положением Солнца при рождении.';
  const second='Транзит — это движение планеты относительно точек натальной карты. Например, по расчёту можно найти день, когда Луна проходит через градус натального Солнца.';
  for (const retry of [second, 'Да.']) {
    const prompts=[], deltas=[];
    const writer=createLocalChat({model:'fixture',fetchImpl:async(_url,request)=>{
      prompts.push(JSON.parse(JSON.parse(request.body).prompt));
      return ollamaStream([prompts.length===1?first:retry]);
    }});
    const reply=await writer.answer({message:'Как распознать влияние транзита?',history:[],forecast,length:'detailed',onDelta:d=>deltas.push(d)});
    assert.equal(prompts.length,2);
    assert.ok(prompts[1].draft?.includes(first));
    assert.equal(reply.answerSource,'server-fallback');
    assert.ok(reply.answer.length>=400);
    assert.match(reply.answer,/положение планеты.*картой рождения/iu);
    assert.match(reply.answer,/К примеру,.*недел/iu);
    assert.deepEqual(deltas,[reply.answer]);
  }
});

test('completed empty, minimal, unsafe, or irrelevant short outputs get a developed explanation of the actual topic',async()=>{
  for(const raw of ['Да.', '', 'Транзит — это подсказка. Например, подробности смотри на https://example.net.', 'К примеру, поливай цветы утром. Если земля подсохла, добавь воды.', 'Влияние кофе легко заметить. Например, горячая чашка согревает руки в холодное утро.', 'Транзит — это фиксированное положение планеты в момент рождения, которое больше не меняется. Например, Луна в транзитной карте всю жизнь остаётся в том же градусе.']){
    const prompts=[], deltas=[];
    const writer=createLocalChat({model:'fixture',fetchImpl:async(_url,request)=>{
      prompts.push(JSON.parse(JSON.parse(request.body).prompt));
      return ollamaStream([raw]);
    }});
    const result=await writer.answer({message:'Как распознать влияние транзита?',history:[],forecast,length:'detailed',onDelta:d=>deltas.push(d)});
    assert.equal(prompts.length,2);
    assert.equal(prompts[1].draft,undefined);
    assert.equal(result.answerSource,'server-fallback');
    assert.ok(result.answer.length>=400);
    assert.match(result.answer,/транзит[а-я]*.*положени/iu);
    assert.match(result.answer,/К примеру,/u);
    assert.doesNotMatch(result.answer,/кофе|цветы|фиксированное|всю жизнь|example\.net|Да\./iu);
    assert.deepEqual(deltas,[result.answer]);
  }
});

test('a network failure during a detailed rewrite still fails as a transport error',async()=>{
  let calls=0;
  const writer=createLocalChat({model:'fixture',fetchImpl:async()=>{
    if(++calls===1) return ollamaStream(['Да.']);
    throw new Error('test connection reset');
  }});
  await assert.rejects(writer.answer({message:'Как распознать влияние транзита?',history:[],forecast,length:'detailed'}),/test connection reset/);
  assert.equal(calls,2);
});

test('a topic outside the prepared readings can develop one claim with genuinely different examples',async()=>{
  const first='Дневник наблюдений помогает отделить событие от впечатления. Например, после прогулки можно записать, где удалось отдохнуть и что вокруг помогло расслабиться.';
  const second='Дневник наблюдений помогает отделить событие от впечатления. Например, после встречи с коллегой полезно отдельно отметить его слова и собственную реакцию на них.';
  let calls=0;
  const writer=createLocalChat({model:'fixture',fetchImpl:async()=>ollamaStream([++calls===1?first:second])});
  const result=await writer.answer({message:'Как вести дневник наблюдений?',history:[],forecast,length:'detailed'});
  assert.equal(calls,2);
  assert.match(result.answer,/после прогулки/iu);
  assert.match(result.answer,/встречи с коллегой/iu);
  assert.equal(result.answer.split('отделить событие от впечатления').length,2);
});

test('square and trine recovery connect the actual angle to distinct lived situations',async()=>{
  for (const [name,angle,example] of [['квадратура','90°','сохранить хорошие отношения'],['тригон','120°','рассказывать их вслух']]) {
    let calls=0;
    const writer=createLocalChat({model:'fixture',fetchImpl:async()=>{calls++;return ollamaStream(['Да.']);}});
    const result=await writer.answer({message:`Что такое ${name} в астрологии?`,history:[],forecast,length:'detailed'});
    assert.equal(calls,2);
    assert.ok(result.answer.includes(angle) && result.answer.includes(example));
    assert.match(result.answer,/К примеру,/u);
  }
});

test('a checked first draft can support a developed explanation when the rewrite fails or invents a position',async()=>{
  const first='Транзит показывает текущее положение планеты относительно натальной карты. Например, можно сравнить координату Луны сегодня с положением Солнца при рождении.';
  for(const retry of ['disconnect', 'У тебя Луна в Близнецах, поэтому ты чувствуешь беспокойство.']){
    let calls=0;
    const writer=createLocalChat({model:'fixture',fetchImpl:async()=>{
      if(++calls===1) return ollamaStream([first]);
      if(retry==='disconnect') throw new Error('test connection reset');
      return ollamaStream([retry]);
    }});
    const result=await writer.answer({message:'Как распознать влияние транзита?',history:[],forecast,length:'detailed'});
    assert.match(result.answer,/положение планеты.*картой рождения/iu);
    assert.match(result.answer,/К примеру,/u);
    assert.doesNotMatch(result.answer,/Луна в Близнецах|положение проверить/iu);
    assert.equal(calls,2);
  }
  const controller=new AbortController();
  let calls=0;
  const writer=createLocalChat({model:'fixture',fetchImpl:async()=>{
    if(++calls===1) return ollamaStream([first]);
    controller.abort(); throw controller.signal.reason;
  }});
  await assert.rejects(writer.answer({message:'Как распознать влияние транзита?',history:[],forecast,length:'detailed',signal:controller.signal}),{name:'AbortError'});
});

test('both short and long verbatim methodic drafts are excluded from the final reading',async(t)=>{
  const {mkdtempSync,writeFileSync,rmSync}=await import('node:fs');
  const {tmpdir}=await import('node:os');
  const {join}=await import('node:path');
  const {createHash}=await import('node:crypto');
  const dir=mkdtempSync(join(tmpdir(),'anna-detail-recovery-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const question='Как распознать влияние транзита?';
  const reference='Транзит отмечают на прозрачном круге из старого учебного кабинета при свете настольной лампы. Например, можно совместить две схемы и провести линию карандашом.';
  const bytes=JSON.stringify({version:19,entries:[{id:'sample',sourceId:'synthetic',question,evalQuestion:question,answer:'Сверь две схемы.',reference,status:'reviewed-adaptation-draft-not-Anna-approved'}]});
  const file=join(dir,'fixture.json');
  writeFileSync(file,bytes);
  for(const [key,value] of Object.entries({ANNA_REFERENCE_KNOWLEDGE:'19',ANNA_METHODICS_FILE:file,ANNA_METHODICS_SHA256:createHash('sha256').update(bytes).digest('hex')})){
    const previous=process.env[key]; process.env[key]=value;
    t.after(()=>{if(previous===undefined)delete process.env[key];else process.env[key]=previous;});
  }
  for(const extra of ['', Array.from({length:9},(_,i)=>' Дополнительная запись '+i+' остаётся открытой до конца разговора.').join('')]){
    const prompts=[];
    const writer=createLocalChat({model:'fixture',fetchImpl:async(_url,request)=>{
      prompts.push(JSON.parse(JSON.parse(request.body).prompt));
      return ollamaStream([reference+extra]);
    }});
    const result=await writer.answer({message:question,history:[],forecast,length:'detailed'});
    assert.equal(prompts[0].methodics.entries[0].text,reference);
    assert.equal(prompts.length,extra ? 1 : 2);
    assert.ok(prompts.every(prompt=>prompt.draft===undefined));
    assert.doesNotMatch(result.answer,/прозрачном круге|настольной лампы/iu);
    assert.match(result.answer,/транзит/iu);
  }
});

test('detailed retry can publish a developed answer without a fallback',async()=>{
  let calls=0;const deltas=[];
  const full='Ссоры часто начинаются с разных ожиданий. Один ждёт поддержки словами, другому важнее поступки и помощь в быту. Если ожидания остаются невысказанными, обычная задержка ответа может восприниматься как равнодушие. Это возможное объяснение, а не вывод о твоей паре: без примера ссоры нельзя определить причину. Можно обсудить один конкретный эпизод и сказать, какая поддержка тогда была нужна. В таком разговоре проще заметить различие потребностей, чем искать виноватого.';
  const writer=createLocalChat({model:'fixture',fetchImpl:async()=>ollamaStream([++calls===1?'Причины ссор бывают разными.':full])});
  const result=await writer.answer({message:'Почему мы часто ссоримся?',history:[],forecast,length:'detailed',onDelta:d=>deltas.push(d)});
  assert.equal(calls,2);assert.equal(result.answer,'Привет! '+full);assert.deepEqual(deltas,[result.answer]);
});

test('the calculated day context reaches the model only for questions about the day', async () => {
  const { asksAboutDay, forecastForQuestion } = await import('../server/local-chat.js');
  for (const q of ['Что означает моя карта дня?', 'На что обратить внимание сегодня?', 'Какой прогноз на неделю?']) assert.equal(asksAboutDay(q), true, q);
  for (const q of ['Почему мы часто ссоримся?', 'Как понять, что отношения созависимые?', 'Что делать с бывшим?']) assert.equal(asksAboutDay(q), false, q);
  const trimmed = forecastForQuestion(forecast, 'Почему мы часто ссоримся?');
  assert.deepEqual(Object.keys(trimmed).sort(), ['date', 'scope', 'subject']);
  assert.deepEqual(forecastForQuestion(forecast, 'На что обратить внимание сегодня?').reading, forecast.reading);
  assert.equal(forecastForQuestion(forecast, 'Что значит натальная карта?').reading, undefined);
});

test('the model address comes from OLLAMA_URL and must be http(s)', async () => {
  const { ollamaGenerateUrl } = await import('../server/ollama.js');
  assert.equal(ollamaGenerateUrl('http://10.0.0.2:11434'), 'http://10.0.0.2:11434/api/generate');
  assert.equal(ollamaGenerateUrl('http://127.0.0.1:11434'), 'http://127.0.0.1:11434/api/generate');
  assert.throws(() => ollamaGenerateUrl('file:///etc/passwd'), /http/);
});

test('a card reading adds its own rules and mode, and ordinary chat keeps the trained prompt shape', async () => {
  const { tarotForDate } = await import('../server/daily-forecast.js');
  const { tarotReadingContext } = await import('../server/local-chat.js');
  const reading = tarotReadingContext('2026-10-07', tarotForDate('2026-10-07', 5, 2));
  const tarotCapture = {};
  await chatReturning(['Карта показывает возможную линию. Присмотрись к одному шагу.'], {}, tarotCapture)
    .answer({ message: 'Что со мной будет в работе?', history: [], forecast: reading, mode: 'tarot', length: 'medium' });
  const prompt = JSON.parse(tarotCapture.payload.prompt);
  assert.equal(prompt.mode, 'tarot');
  assert.equal(prompt.question, 'Что со мной будет в работе?');
  assert.equal(prompt.forecast.card.position, 3);
  assert.equal(JSON.stringify(prompt).includes('sky'), false);
  assert.match(tarotCapture.payload.system, /Метафорическая карта/);
  assert.match(tarotCapture.payload.system, /Не обещай исход/);
  assert.match(tarotCapture.payload.system, /не выдавай себя за живого специалиста/i);

  const chatCapture = {};
  await chatReturning(['Карта поднимает тему выбора. Сначала проверь факты.'], {}, chatCapture)
    .answer({ message: 'Что значит карта?', history: [], forecast });
  assert.equal('mode' in JSON.parse(chatCapture.payload.prompt), false);
  assert.equal(/Метафорическая карта/.test(chatCapture.payload.system), false);
});

test('a reading has its own answer size, ordinary chat keeps the length of its mode', async () => {
  const { tarotForDate } = await import('../server/daily-forecast.js');
  const { tarotReadingContext, TAROT_ANSWER } = await import('../server/local-chat.js');
  const reading = tarotReadingContext('2026-10-07', tarotForDate('2026-10-07', 5, 1));
  const tarotCapture = {};
  await chatReturning(['Карта показывает возможную линию. Присмотрись к одному шагу.'], {}, tarotCapture)
    .answer({ message: 'Что со мной будет?', history: [], forecast: reading, mode: 'tarot', length: 'short' });
  assert.equal(JSON.parse(tarotCapture.payload.prompt).lengthInstruction, TAROT_ANSWER.instruction);
  assert.match(TAROT_ANSWER.instruction, /абзац/);
  assert.equal(tarotCapture.payload.options.num_predict, TAROT_ANSWER.numPredict);
  const chatCapture = {};
  await chatReturning(['Карта поднимает тему выбора. Сначала проверь факты.'], {}, chatCapture)
    .answer({ message: 'Что значит карта?', history: [], forecast, length: 'short' });
  assert.notEqual(chatCapture.payload.options.num_predict, TAROT_ANSWER.numPredict);
  assert.match(JSON.parse(chatCapture.payload.prompt).lengthInstruction, /1–2 предложения/);
});
