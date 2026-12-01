import assert from 'node:assert/strict';
import { test } from 'node:test';
import { tarotForDate } from '../server/daily-forecast.js';
import { chatTurnFormat } from '../server/chat-topics.js';
import { dayCardAnswer } from '../server/day-card-chat.js';
import { dayCardForQuestion } from '../server/day-card-question.js';

const day = '2026-12-01', owner = 42, draw = 3;
const discuss = (message, history = []) => dayCardForQuestion(chatTurnFormat(message, history, 'medium'), history, day, owner, draw);

test('a named card stays the subject even when the draw changes, and an unnamed daily card uses the selected slot', () => {
  const prompt = 'Что для меня может значить сегодняшняя карта «Зеркало»? Помоги разобраться в её образе.';
  assert.equal(discuss(prompt).card.name, 'Зеркало');
  for (const typed of ['Что означает для меня сегодняшняя карта „Зеркало“?', 'Мне выпала карта «Зеркало». Что она означает?', 'Карта дня «Зеркало» — как её понять?']) {
    assert.equal(discuss(typed).card.name, 'Зеркало', typed);
  }
  assert.equal(discuss('Что означает карта дня?').card.name, tarotForDate(day, owner, draw).name);
  for (const other of ['Что значит моя карта?', 'Что означает моя натальная карта?', 'Что означает карта «Мир»?',
    'Расскажи про карту «Мост» и карту «Дом»', 'Почему разбилось зеркало?', 'Что значит банковская карта?']) {
    assert.equal(discuss(other), null, other);
  }
});

test('a clarification continues the same image in a limited history window, but a new topic or stray quotation does not', () => {
  const first = 'Что значит сегодняшняя карта «Зеркало»?';
  const card = discuss(first).card;
  const history = [];
  function exchange(question, answer) {
    history.push({ role: 'user', content: question }, { role: 'assistant', content: answer });
    if (history.length > 6) history.splice(0, 2);
  }
  exchange(first, dayCardAnswer(card, 'medium'));
  for (const question of ['А что это значит?', 'Объясни её образ попроще', 'Расскажи подробнее, что это значит для меня?', 'Объясни проще']) {
    const turn = discuss(question, history);
    assert.equal(turn.card.name, card.name);
    const answer = dayCardAnswer(turn.card, turn.length, turn.previousAnswer);
    assert.notEqual(answer, history.at(-1).content);
    exchange(question, answer);
  }
  assert.equal(discuss('Какая работа мне подходит?', history), null);
  exchange('Какая работа мне подходит?', '«Зеркало» упомянули в разговоре о работе.');
  assert.equal(discuss('А что это значит?', history), null);
  assert.equal(discuss('Подробнее', [{ role: 'user', content: 'Подробнее' }, { role: 'assistant', content: 'Туман и «Зеркало».' }]), null);
});
