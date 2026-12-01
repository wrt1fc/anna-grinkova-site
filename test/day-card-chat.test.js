import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CARD_NAMES, tarotCardByNumber } from '../server/daily-forecast.js';
import { cardFromDayCardAnswer, dayCardAnswer } from '../server/day-card-chat.js';

test('every illustrated day card has its own reading and everyday example at the selected length', () => {
  const examples = new Set();
  for (const [number, name] of CARD_NAMES.entries()) {
    const card = tarotCardByNumber(number);
    const short = dayCardAnswer(card, 'short');
    const medium = dayCardAnswer(card);
    const detailed = dayCardAnswer(card, 'detailed');
    for (const text of [short, medium, detailed]) assert.ok(text.includes(`«${name}»`), name);
    assert.ok(short.length <= 300 && short.length < medium.length, name);
    assert.ok(medium.length <= 700 && medium.length < detailed.length, name);
    assert.ok(detailed.length >= 400 && detailed.length <= 1500, name);
    const example = medium.split('\n\n').find(paragraph => paragraph.startsWith('К примеру, '));
    assert.ok(example && detailed.includes(example), name);
    examples.add(example);
  }
  assert.equal(examples.size, CARD_NAMES.length);
});

test('Mirror connects the reaction to being interrupted with a wish to be heard and words to use', () => {
  const mirror = tarotCardByNumber(CARD_NAMES.indexOf('Зеркало'));
  const text = dayCardAnswer(mirror, 'detailed');
  assert.match(text, /реакци/iu);
  assert.match(text, /перебивает/iu);
  assert.match(text, /чтобы тебя выслушали/iu);
  assert.match(text, /дай мне ещё минутку договорить/iu);
});

test('asking for detail after a reading explores the selected card without retelling the same scene', () => {
  for (const [number, name] of CARD_NAMES.entries()) {
    const card = tarotCardByNumber(number);
    for (const length of ['medium', 'detailed']) {
      const previous = dayCardAnswer(card, length);
      const followup = dayCardAnswer(card, 'detailed', previous);
      assert.ok(followup.includes(`«${name}»`), name);
      assert.ok(!followup.includes(previous.split('\n\n')[1]), name);
      if (name === 'Зеркало') assert.match(followup, /[Вв]осхищение/);
      else assert.ok(followup.includes(card.question), name);
    }
  }
});

test('successive clarifications keep their card, change the answer and honor the length setting', () => {
  for (const [number, name] of CARD_NAMES.entries()) {
    const card = tarotCardByNumber(number);
    for (const length of ['short', 'medium', 'detailed']) {
      let previous = dayCardAnswer(card, 'medium');
      const seen = new Set([previous]);
      for (let turn = 0; turn < 2; turn++) {
        const answer = dayCardAnswer(card, length, previous);
        assert.ok(!seen.has(answer), `${name}, ${length}, turn ${turn + 1}`);
        assert.equal(cardFromDayCardAnswer(answer)?.name, name);
        if (length === 'short') assert.ok(answer.length <= 300);
        if (length === 'medium') assert.ok(answer.length <= 700);
        if (length === 'detailed') assert.ok(answer.length >= 400 && answer.length <= 1500, name);
        seen.add(answer);
        previous = answer;
      }
    }
  }
});

test('only an exact published reading restores its card from history', () => {
  for (const [number, name] of CARD_NAMES.entries()) {
    const card = tarotCardByNumber(number);
    for (const length of ['short', 'medium', 'detailed']) {
      const text = dayCardAnswer(card, length);
      assert.equal(cardFromDayCardAnswer(text)?.name, name);
      assert.equal(cardFromDayCardAnswer(text.slice(0, -4)), null);
      assert.equal(cardFromDayCardAnswer(text + ' И ещё о работе.'), null);
    }
  }
  for (const other of [null, '', 'Мне выпала карта «Зеркало».', 'Какая работа мне подходит?']) {
    assert.equal(cardFromDayCardAnswer(other), null);
  }
});
