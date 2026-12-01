import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { webcrypto } from 'node:crypto';
import vm from 'node:vm';
import { test } from 'node:test';

function harness() {
  const elements = new Map();
  function element() {
    return { hidden: false, disabled: false, value: '', textContent: '', children: [], style: {}, scrollHeight: 20,
      classList: { add() {}, remove() {} }, handlers: {},
      setAttribute() {}, addEventListener(name, fn) { this.handlers[name] = fn; },
      append(...items) { for (const item of items) item.parent = this; this.children.push(...items); }, replaceChildren(...items) { this.children = items; },
      querySelectorAll() { return this.children.filter((item) => item.className?.startsWith('msg ')); },
      remove() { if (this.parent) this.parent.children = this.parent.children.filter((item) => item !== this); },
      focus() {}, scrollIntoView(options) { this.scrolls ??= []; this.scrolls.push(options); }, closest() { return this.parent ?? this; } };
  }
  const $ = (selector) => { if (!elements.has(selector)) elements.set(selector, element()); return elements.get(selector); };
  const requests = [], storage = new Map();
  const app = { me: { user: { id: 1 } }, go() {} };
  const context = vm.createContext({ $, app, node: (_tag, _cls, text = '') => Object.assign(element(), { textContent: text, className: _cls }),
    document: { querySelectorAll: () => [] },
    api: (path, options) => new Promise((resolve, reject) => requests.push({ path, options, resolve, reject })),
    readEvents: async function* () {}, planLine: () => '', visitorName: () => 'Я',
    bindIdeas(_context, select) { context.selectIdea = select; }, refreshIdeas() {}, resetIdeas() {}, setIdeasBusy() {}, activeIdeaDraw: () => null,
    requestAnimationFrame: (callback) => { frames.push(callback); },
    closeSheet() {}, openSheet: (_title, body) => { context.sheet = body; },
    localStorage: { getItem: (key) => storage.get(key), setItem: (key, value) => storage.set(key, value) },
    AbortController, Intl, Date, crypto: webcrypto, fetch: async () => { throw new Error('network'); },
  });
  const frames = [];
  context.flushFrames = () => { while (frames.length) frames.shift()(); };
  const source = readFileSync(new URL('../prototype/miniapp/screens-chat.js', import.meta.url), 'utf8')
    .replace(/^import .*;\r?\n/gm, '').replace(/export /g, '');
  vm.runInContext(source + '\n globalThis.chat = { enterChat, resetChat, loadSaved, consentSheet, send, bindChat, peopleSheet, prepareCardQuestion };', context);
  return { ...context, context, $, requests, storage, app };
}
const tick = () => new Promise((resolve) => setImmediate(resolve));

test('retrying a failed daily-card question renders one exchange and saves it once in the conversation', async () => {
  const h = harness();
  const question = 'Что для меня может значить сегодняшняя карта «Зеркало»? Помоги разобраться в её образе.';
  const answer = 'Что первым бросилось тебе в глаза в отражении?';
  const requests = [];
  h.context.fetch = async (path, options) => {
    assert.equal(path, '/api/chat');
    requests.push(JSON.parse(options.body));
    return { headers: { get: () => 'text/event-stream' } };
  };
  h.context.readEvents = async function* () {
    if (requests.length < 3) yield { event: 'error', data: { message: 'Сейчас не удалось получить ответ.' } };
    else yield { event: 'done', data: { answer, signature: 'sig' } };
  };
  const rows = () => h.$('#transcript').children;
  const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Moscow' }).format(new Date());
  h.chat.prepareCardQuestion({ position: 2, date, card: { name: 'Зеркало' } });
  await h.chat.enterChat();
  assert.equal(h.$('#chat-input').value, question);
  await h.chat.send(h.$('#chat-input').value);
  for (let attempt = 0; attempt < 2; attempt++) {
    assert.equal(rows().length, 2);
    const retry = rows().at(-1).children[1].children[0].children[0];
    assert.equal(retry.textContent, 'Повторить');
    retry.handlers.click();
    await tick();
  }
  assert.deepEqual(rows().map((row) => row.children.at(-1).textContent), [question, answer]);
  assert.ok(requests.every((payload) => payload.message === question && payload.draw === 2 && payload.history.length === 0));
  assert.match(requests[0].requestId, /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/);
  assert.ok(requests.every((payload) => payload.requestId === requests[0].requestId));
  await h.chat.send('Расскажи подробнее');
  assert.notEqual(requests.at(-1).requestId, requests[0].requestId);
  assert.deepEqual(requests.at(-1).history, [{ role: 'user', content: question }, { role: 'assistant', content: answer, signature: 'sig' }]);
});

test('retry after a newer question keeps the successful exchange and the unsent draft', async () => {
  const h = harness();
  h.context.crypto = { getRandomValues: (buffer) => webcrypto.getRandomValues(buffer) };
  const requests = [];
  let finishNewQuestion;
  h.context.fetch = async (_path, options) => {
    requests.push(JSON.parse(options.body));
    if (requests.length === 2) await new Promise((resolve) => { finishNewQuestion = resolve; });
    return { headers: { get: () => 'text/event-stream' } };
  };
  h.context.readEvents = async function* () {
    if (requests.length === 1) yield { event: 'error', data: { message: 'Не удалось получить ответ.' } };
    else yield { event: 'done', data: { answer: 'Ответ ' + requests.length, signature: 'sig' } };
  };
  const rows = () => h.$('#transcript').children;
  await h.chat.send('Первый вопрос');
  const retry = rows()[1].children[1].children[0].children[0];
  const pending = h.chat.send('Второй вопрос');
  retry.handlers.click();
  assert.equal(requests.length, 2);
  assert.equal(rows().length, 4);
  finishNewQuestion();
  await pending;
  h.$('#chat-input').value = 'Пишу третий вопрос';
  await retry.handlers.click();
  assert.deepEqual(rows().map((row) => row.children.at(-1).textContent), ['Второй вопрос', 'Ответ 2', 'Первый вопрос', 'Ответ 3']);
  assert.deepEqual(requests[2].history, [{ role: 'user', content: 'Второй вопрос' }, { role: 'assistant', content: 'Ответ 2', signature: 'sig' }]);
  assert.match(requests[0].requestId, /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/);
  assert.notEqual(requests[1].requestId, requests[0].requestId);
  assert.equal(requests[2].requestId, requests[0].requestId);
  assert.equal(h.$('#chat-input').value, 'Пишу третий вопрос');
});

test('long final answer scrolls after layout with composer visible', async () => {
  const h = harness();
  h.context.fetch = async () => ({ headers: { get: () => 'text/event-stream' } });
  h.context.readEvents = async function* () {
    yield { event: 'delta', data: { text: 'Начало' } }; h.context.flushFrames();
    h.$('#chat-end').scrolls = [];
    yield { event: 'done', data: { answer: 'Длинный ответ. '.repeat(500) } };
  };
  await h.chat.send('Вопрос'); h.context.flushFrames();
  assert.ok(h.$('#chat-end').scrolls.length > 0);
  assert.equal(h.$('#chat-end').scrolls.at(-1).block, 'end');
});

test('selecting an idea collapses suggestions and scrolls to resized composer', () => {
  const h = harness(); h.chat.bindChat();
  h.$('#chat-suggestions').open = true;
  h.context.selectIdea('Как выбирать работу?'); h.context.flushFrames();
  assert.equal(h.$('#chat-input').value, 'Как выбирать работу?');
  assert.equal(h.$('#chat-suggestions').open, false);
  assert.ok(h.$('#chat-end').scrolls?.length > 0);
});

test('opening suggestions scrolls their bottom and composer into view', () => {
  const h = harness(); h.chat.bindChat();
  h.$('#chat-suggestions').open = true;
  h.$('#chat-suggestions').handlers.toggle?.(); h.context.flushFrames();
  assert.ok(h.$('#chat-end').scrolls?.length > 0);
});

test('late saved history cannot replace a message just sent', async () => {
  const h = harness();
  const load = h.chat.loadSaved();
  await h.chat.send('Как выбрать работу?');
  const rows = h.$('#transcript').children.length;
  h.requests.find((r) => r.path.startsWith('/api/chat/history')).resolve({ ok: true, data: { consent: true, messages: [{ role: 'user', content: 'старое' }] } });
  await load;
  assert.equal(h.$('#transcript').children.length, rows);
});

test('account transition ignores late saved history and errors are visible', async () => {
  const h = harness();
  const load = h.chat.loadSaved();
  h.app.me = { user: { id: 2 } };
  h.requests[0].resolve({ ok: true, data: { consent: true, messages: [{ role: 'user', content: 'чужое' }] } });
  await load;
  assert.equal(h.$('#transcript').children.length, 0);
  const again = h.chat.loadSaved();
  h.requests[1].reject(new Error('network'));
  await again;
  assert.match(h.$('#chat-history-status').textContent, /не удалось/i);
});

test('consent failure is visible and does not mark prompt answered on device', async () => {
  const h = harness();
  h.chat.consentSheet();
  const keep = h.context.sheet.children.find((n) => n.textContent === 'Сохранять переписку');
  const pending = keep.handlers.click();
  assert.equal(h.storage.size, 0);
  h.requests[0].resolve({ ok: false, data: {} });
  await pending;
  assert.equal(h.storage.size, 0);
  assert.match(h.$('#chat-history-status').textContent, /не удалось/i);
});

test('history setting is saved on server before account scoped prompt marker', async () => {
  const h = harness();
  h.chat.consentSheet();
  const keep = h.context.sheet.children.find((n) => n.textContent === 'Сохранять переписку');
  const pending = keep.handlers.click();
  h.requests[0].resolve({ ok: true, data: { consent: true } });
  await tick();
  assert.equal(h.storage.get('fortuna-chat-consent-asked:1'), '1');
  if (h.requests[1]) h.requests[1].resolve({ ok: true, data: { consent: true, messages: [] } });
  await pending;
});


test('profile change requests its own history and ignores an earlier response', async () => {
  const h = harness();
  const initial = h.chat.loadSaved();
  const people = h.chat.peopleSheet();
  h.requests.find((r) => r.path === '/api/profiles').resolve({ ok: true, data: { profiles: [{ id: 3, label: 'Близкий' }] } });
  await people;
  h.context.sheet.children[1].handlers.click();
  assert.ok(h.requests.some((r) => r.path === '/api/chat/history?profileId=3'));
  h.requests[0].resolve({ ok: true, data: { consent: true, messages: [{ role: 'user', content: 'своя история' }] } });
  await initial;
  assert.equal(h.$('#transcript').children.length, 0);
});

test('late profiles request does not open a sheet after account reset', async () => {
  const h = harness();
  const pending = h.chat.peopleSheet();
  h.app.me = null; h.chat.resetChat();
  h.requests[0].resolve({ ok: true, data: { profiles: [{ id: 3, label: 'Чужой' }] } });
  await pending;
  assert.equal(h.context.sheet, undefined);
});

test('save failure remains visible while successful reply is retained', async () => {
  const h = harness();
  h.context.fetch = async () => ({ headers: { get: () => 'text/event-stream' } });
  h.context.readEvents = async function* () { yield { event: 'done', data: { answer: 'Ответ', historySaved: false } }; };
  await h.chat.send('Как выбрать работу?');
  assert.match(h.$('#chat-history-status').textContent, /не удалось сохранить/i);
  const rows = h.$('#transcript').children;
  assert.equal(rows[1].children[1].textContent, 'Ответ');
});

test('withdrawal requires confirmation, cancel makes no request, confirm deletes displayed history', async () => {
  const h = harness(); h.chat.bindChat();
  const load = h.chat.loadSaved();
  h.requests[0].resolve({ ok: true, data: { consent: true, messages: [{ role: 'user', content: 'Сохранено' }] } });
  await load;
  h.$('#chat-history-toggle').handlers.click();
  assert.match(h.context.sheet.children[0].textContent, /удалить всю сохранённую переписку, включая близких/i);
  assert.equal(h.requests.length, 1);
  h.context.sheet.children.find((n) => n.textContent === 'Отмена').handlers.click();
  assert.equal(h.requests.length, 1);
  assert.equal(h.$('#transcript').children.length, 1);
  h.$('#chat-history-toggle').handlers.click();
  const confirm = h.context.sheet.children.find((n) => n.textContent === 'Выключить и удалить историю');
  const pending = confirm.handlers.click();
  assert.deepEqual(JSON.parse(JSON.stringify(h.requests[1].options.body)), { consent: false });
  h.requests[1].resolve({ ok: true, data: { consent: false } }); await pending;
  assert.match(h.$('#chat-history-toggle').textContent, /Включить/);
  assert.match(h.$('#chat-history-status').textContent, /вся сохранённая история удалена/i);
  assert.equal(h.$('#transcript').children.length, 0);
  assert.equal(h.$('#transcript').hidden, true);
});

test('delete failure does not clear displayed history', async () => {
  const h = harness(); h.chat.bindChat();
  const load = h.chat.loadSaved();
  h.requests[0].resolve({ ok: true, data: { consent: true, messages: [{ role: 'user', content: 'Сохранено' }] } });
  await load;
  h.$('#chat-history-delete').handlers.click();
  const remove = h.context.sheet.children.find((n) => n.textContent === 'Удалить всю историю');
  const pending = remove.handlers.click();
  assert.equal(h.requests[1].options.method, 'DELETE');
  h.requests[1].resolve({ ok: false, data: {} }); await pending;
  assert.equal(h.$('#transcript').children.length, 1);
  assert.match(h.$('#chat-history-status').textContent, /не удалось удалить/i);
});

test('a final event received before logout cannot update the next account after stream closes', async () => {
  const h = harness(); let finish;
  h.context.fetch = async () => ({ headers: { get: () => 'text/event-stream' } });
  h.context.readEvents = async function* () {
    yield { event: 'done', data: { answer: 'Чужой ответ', historySaved: false } };
    await new Promise((resolve) => { finish = resolve; });
  };
  const pending = h.chat.send('Вопрос'); await tick();
  h.app.me = { user: { id: 2 } }; h.chat.resetChat();
  finish(); await pending;
  assert.equal(h.$('#chat-history-status').textContent, '');
});


test('explicit refresh restores saved history after failed initial load and a sent message, with confirmation', async () => {
  const h = harness(); h.chat.bindChat();
  const initial = h.chat.loadSaved();
  h.requests[0].reject(new Error('network')); await initial;
  h.context.fetch = async () => ({ headers: { get: () => 'text/event-stream' } });
  h.context.readEvents = async function* () { yield { event: 'done', data: { answer: 'Новый ответ' } }; };
  await h.chat.send('Новый вопрос');
  h.$('#chat-history-retry').handlers.click();
  const confirm = h.context.sheet.children.find((n) => n.textContent === 'Загрузить сохранённую историю');
  assert.match(h.context.sheet.children[0].textContent, /несохранённые сообщения/i);
  assert.equal(h.requests.filter((r) => r.path.startsWith('/api/chat/history')).length, 1);
  const refreshed = confirm.handlers.click();
  h.requests.findLast((r) => r.path.startsWith('/api/chat/history')).resolve({ ok: true, data: { consent: true,
    messages: [{ role: 'user', content: 'Старый вопрос' }, { role: 'assistant', content: 'Старый ответ' }] } });
  await refreshed;
  assert.equal(h.$('#transcript').children.length, 2);
  assert.equal(h.$('#transcript').children[0].children[0].textContent, 'Старый вопрос');
});

test('new send after an explicit refresh request prevents replacement by its late response', async () => {
  const h = harness(); h.chat.bindChat();
  h.context.fetch = async () => ({ headers: { get: () => 'text/event-stream' } });
  h.context.readEvents = async function* () { yield { event: 'done', data: { answer: 'Ответ' } }; };
  await h.chat.send('Первый вопрос');
  h.$('#chat-history-retry').handlers.click();
  const refreshed = h.context.sheet.children.find((n) => n.textContent === 'Загрузить сохранённую историю').handlers.click();
  await h.chat.send('Вопрос во время загрузки');
  const rows = h.$('#transcript').children.length;
  h.requests.findLast((r) => r.path.startsWith('/api/chat/history')).resolve({ ok: true, data: { consent: true,
    messages: [{ role: 'user', content: 'Старое' }] } });
  await refreshed;
  assert.equal(h.$('#transcript').children.length, rows);
  assert.equal(h.$('#transcript').children[2].children[0].textContent, 'Вопрос во время загрузки');
});


function ideasHarness(owner = null) {
  const elements = new Map();
  const makeNode = (_tag, _cls, textContent = '') => ({ textContent, children: [], handlers: {}, attributes: {}, dataset: {},
    addEventListener(name, fn) { this.handlers[name] = fn; },
    setAttribute(name, value) { this.attributes[name] = value; },
    append(...items) { this.children.push(...items); }, replaceChildren(...items) { this.children = items; },
    querySelectorAll() { return [...tabs, ...$('#chat-question-list').children]; },
  });
  const $ = (selector) => { if (!elements.has(selector)) elements.set(selector, makeNode()); return elements.get(selector); };
  const tabs = ['work', 'money', 'relationships'].map((questionTopic) => Object.assign(makeNode(), { dataset: { questionTopic } }));
  const context = vm.createContext({ $, app: {}, node: makeNode, savedPosition: () => null,
    document: { querySelectorAll: () => tabs, addEventListener() {} },
    closeSheet() {}, openSheet() {}, AbortController, performance, setTimeout, clearTimeout,
    api: async () => { throw new Error('network'); },
  });
  const source = readFileSync(new URL('../prototype/miniapp/chat-ideas.js', import.meta.url), 'utf8')
    .replace(/^import .*;\r?\n/gm, '').replace(/export /g, '');
  vm.runInContext(source + '\n globalThis.ideas = { bindIdeas, refreshIdeas };', context);
  const selected = [];
  context.ideas.bindIdeas(() => ({ owner, profileId: null }), (question) => selected.push(question));
  return { $, tabs, selected, ideas: context.ideas };
}

for (const [label, owner] of [['guest', null], ['failed API', 1]]) test(`${label} ideas tabs show matching fallback questions`, async () => {
  const h = ideasHarness(owner); await h.ideas.refreshIdeas();
  for (const [topic, firstQuestion] of [
    ['money', 'Какой подход к деньгам мне ближе?'], ['relationships', 'Что для меня важно в отношениях?'],
  ]) {
    const tab = h.tabs.find((item) => item.dataset.questionTopic === topic);
    tab.handlers.click();
    assert.equal(tab.attributes['aria-pressed'], 'true');
    assert.equal(h.tabs.filter((item) => item.attributes['aria-pressed'] === 'true').length, 1);
    const questions = h.$('#chat-question-list').children;
    assert.equal(questions.length, 3);
    assert.equal(questions[0].textContent, firstQuestion);
    questions[0].handlers.click();
    assert.equal(h.selected.at(-1), firstQuestion);
  }
});

test('the composer restores reply length and sends the current choice with each message', async () => {
  const h = harness();
  const radios = ['short', 'medium', 'detailed'].map((value) => Object.assign(h.$(`#radio-${value}`), { value }));
  h.context.document.querySelectorAll = (selector) => selector === '#chat-reply-length input' ? radios : [];
  h.context.$ = (selector) => selector === '#chat-reply-length input:checked'
    ? radios.find((radio) => radio.checked) : h.$(selector);
  const lengths = [];
  h.context.fetch = async (_url, options) => {
    lengths.push(JSON.parse(options.body).length);
    return { headers: { get: () => 'text/event-stream' } };
  };
  h.context.readEvents = async function* () { yield { event: 'done', data: { answer: 'Ответ' } }; };
  h.storage.set('fortuna-chat-reply-length', 'short');
  h.chat.bindChat();
  assert.ok(radios[0].checked);
  await h.chat.send('Первый вопрос');
  radios[0].checked = false;
  radios[2].checked = true;
  radios[2].handlers.change();
  assert.equal(h.storage.get('fortuna-chat-reply-length'), 'detailed');
  await h.chat.send('Следующий вопрос');
  assert.deepEqual(lengths, ['short', 'detailed']);
});
