import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { createStore } from '../server/store.js';
import { createHistorySigner } from '../server/chat-safety.js';
import { tarotCardByNumber } from '../server/daily-forecast.js';
import { renderDayCardReceipt } from '../server/day-card-chat.js';
import { completeDayCard } from '../server/day-card-receipt.js';

test('edition one can still reconstruct every published answer for an outstanding receipt', () => {
  const hash = createHash('sha256');
  for (let number = 0; number < 22; number++) {
    for (let stage = 0; stage < 3; stage++) {
      for (const length of ['short', 'medium', 'detailed']) {
        hash.update(renderDayCardReceipt(1, number, length, stage) + '\n');
      }
    }
  }
  hash.update(renderDayCardReceipt(1, 0, 'short', 0, true));
  assert.equal(hash.digest('hex'), '0d27c76d13d4b3e6e2f12883c2ba95f2eec82d8412cb5f2620b50a26bbeed476');
});

test('a failed optional history write leaves no partial transcript and does not lose the charged answer', async () => {
  const store = await createStore('pglite:memory');
  try {
    const user = await store.createUser('card-write@example.test', 'test-hash', 1, 1);
    await store.setChatConsent(user.id, true);
    await store.q.run("ALTER TABLE chat_messages ADD CONSTRAINT fixture_history_unavailable CHECK (role != 'assistant')");
    const input = { store, user, chart: { profileId: null, subject: null }, requestId: randomUUID(), message: 'Что значит карта «Зеркало»?',
      dayCard: { card: tarotCardByNumber(4), length: 'detailed' }, day: '2026-12-01', signer: createHistorySigner('test-key') };
    const first = await completeDayCard(input);
    assert.ok(first.payload.answer.includes('«Зеркало»'));
    assert.equal(first.payload.historySaved, false);
    assert.deepEqual(await store.listChatMessages(user.id), []);
    assert.equal((await store.welcomeBonus(user.id)).remainingQuestions, 2);
    const second = await completeDayCard(input);
    assert.equal(second.replay, true);
    assert.deepEqual(second.payload, first.payload);
    assert.equal((await store.welcomeBonus(user.id)).remainingQuestions, 2);
  } finally { await store.close(); }
});
