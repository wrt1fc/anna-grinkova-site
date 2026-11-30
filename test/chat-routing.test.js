import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chartContext } from '../server/chat-grounding.js';
import { chatIntent } from '../server/chat-intent.js';
import { asksForMeaning, chatTurnFormat, groundingQuestion, isExampleFollowUp, isSimplificationRequest, partnerReadingTurn, requestsDetailedAnswer } from '../server/chat-topics.js';
import { historyForQuestion } from '../server/local-chat.js';

const positive = [
  'Что означает мой Сатурн?', 'Расскажи о моей Венере', 'Как проявляется моя Луна?', 'В чём мои сильные стороны?',
  'Какие у меня таланты?', 'Какой у меня характер?', 'Что мне мешает реализоваться?', 'Чем мне лучше заниматься?',
  'Почему я всё откладываю?', 'Как мне повысить самооценку?', 'Как мне отстоять личные границы?', 'Почему я тревожусь?',
  'Почему я ревную?', 'Почему мне сложно доверять?', 'Когда я встречу любовь?', 'Почему мы ссоримся?',
  'Как мне пережить расставание?', 'Почему я боюсь близости?', 'Какой мужчина мне нужен?', 'Какая женщина мне подходит?',
  'Какой партнёр мне подходит?', 'Как найти своего партнёра?', 'Что происходит в моей личной жизни?',
  'Почему я влюбляюсь в недоступных людей?', 'А что с работой?', 'Какая работа мне подходит?', 'В чём моё призвание?',
  'Почему мне трудно копить?', 'Как мне увеличить доход?', 'В чём мой денежный потенциал?', 'Какая у меня натальная карта?',
  'Что значит мой асцендент?', 'Какие у меня дирекции в этом году?', 'Что означает мой седьмой дом?',
];
const negative = ['Привет!', 'Спасибо!', 'Сколько стоит подписка?', 'Как сменить пароль?', 'Как установить приложение?',
  'Что означает моя карта дня?', 'Какой прогноз на сегодня?', 'А какой прогноз на неделю?', 'Сколько будет два плюс два?',
  'Почему люди ссорятся в отношениях?', 'Почему мужчины молчат?', 'Что такое Венера?', 'Как утеплить мой дом?'];

test('everyday natal, relationship, career and money questions keep their calculated context', () => {
  for (const question of positive) assert.ok(chartContext(null,question).chart,question);
  for (const question of negative) assert.equal(chartContext(null,question).chart,null,question);
});

test('dependent follow-ups inherit the last user topic; complete questions reset it', () => {
  const history=[{role:'user',content:'Что означает мой Сатурн?'},{role:'assistant',content:'Сатурн...'}];
  for(const text of ['А подробнее?','Почему так?','Что это значит?','И что с этим делать?','Можно пример?','Объясни проще']){
    assert.ok(chartContext(null,text,new Date(),{history}).chart,text);
    assert.match(groundingQuestion(text,history),/мой Сатурн/);
  }
  assert.equal(chartContext(null,'Сколько стоит подписка?',new Date(),{history}).chart,null);
  assert.equal(chartContext(null,'Какой прогноз на сегодня?',new Date(),{history}).chart,null);
  assert.equal(chartContext(null,'А подробнее?',new Date(),{history:[{role:'user',content:'Что означает моя карта дня?'}]}).chart,null);
});

test('casual requests for detail, a simpler answer or an example retain the last subject', () => {
  const turns = [
    ['А можешь чуть подробнее?', 'detail'],
    ['Ну расскажи немного подробнее об этом, пожалуйста.', 'detail'],
    ['Объясни на примере', 'example'],
    ['А можешь объяснить это на простом примере?', 'example'],
    ['Приведи пример из жизни.', 'example'],
    ['Если попроще?', 'simple'],
    ['А можешь сказать чуть проще?', 'simple'],
  ];
  for (const subject of ['Какой человек мне подходит?', 'Как я выражаю заботу?', 'Какие у меня сильные стороны?', 'Какая работа мне подходит?']) {
    const history = [{ role:'user', content:subject }, { role:'assistant', content:'Ответ по теме.' }];
    for (const [ask, kind] of turns) {
      assert.equal(groundingQuestion(ask, history), subject + '\nУточнение: ' + ask);
      assert.equal(requestsDetailedAnswer(ask, history), kind === 'detail', ask);
      assert.equal(isExampleFollowUp(ask), kind === 'example', ask);
      assert.equal(isSimplificationRequest(ask), kind === 'simple', ask);
      if (kind === 'example') assert.ok(asksForMeaning(ask));
    }
    history.push({ role:'user', content:'Если попроще?' }, { role:'assistant', content:'Объяснение.' });
    assert.equal(groundingQuestion('Объясни на примере', history), subject + '\nУточнение: Объясни на примере');
    for (const ask of ['А можешь чуть подробнее про мою работу?', 'Объясни на примере, как я выражаю заботу.', 'Приведи пример квадратуры Луны и Марса.', 'Если попроще, какую работу выбрать?']) {
      assert.equal(groundingQuestion(ask, history), ask);
      assert.equal(isExampleFollowUp(ask), false, ask);
    }
  }
  assert.equal(requestsDetailedAnswer('А можешь чуть подробнее?', []), false);
  assert.equal(requestsDetailedAnswer('А можешь чуть подробнее про мою работу?', []), true);
});

test('length directions preserve a named question and never become its next topic', () => {
  for (const message of ['Коротко: кто мне подходит?', 'Ответь коротко кто мне подходит?', 'Кто мне подходит? Только коротко']) {
    const turn = chatTurnFormat(message, [], 'detailed');
    assert.equal(turn.length, 'short');
    assert.equal(partnerReadingTurn(turn.message), 'portrait');
    const history = [{role:'user', content:message}, {role:'assistant', content:'Ответ о партнёре.'}];
    assert.equal(partnerReadingTurn('Кто мне подходит?', history), 'partnership');
    for (const request of ['Ответь коротко, пожалуйста', 'Только покороче', 'А можешь сказать проще?']) {
      assert.deepEqual(chatTurnFormat(request, history, 'detailed'), {message:request, length:'short'});
      assert.match(groundingQuestion(request, history), /^Кто мне подходит\??\nУточнение:/iu);
    }
    assert.equal(chatTurnFormat('Ответь развёрнуто', history, 'short').length, 'detailed');
    assert.equal(chatTurnFormat('Расскажи подробнее, пожалуйста', history, 'short').message, 'Расскажи подробнее, пожалуйста');
  }
  assert.equal(chatTurnFormat('Почему он отвечает коротко?', [], 'detailed').length, 'detailed');
});

test('a jealousy question is not turned into another ideal-partner overview',()=>{
  const profile={birthUtc:'1990-05-15T09:30:00Z',birthTime:'12:30',birthLatitude:55.75,birthLongitude:37.62};
  assert.equal(chartContext(profile,'Почему я ревную?').chart.relationship.requireOverview,false);
  assert.equal(chartContext(profile,'Какой мужчина мне нужен?').chart.relationship.requireOverview,true);
});

test('partner portraits handle ordinary word order, while hiring and business requests keep their topic', () => {
  const profile = { birthUtc:'2002-10-09T00:02:00Z', birthTime:'04:02', birthLatitude:55.75, birthLongitude:37.62 };
  for (const question of [
    'Какого партнёра мне лучше искать?', 'Мужчина какого характера мне подойдёт?',
    'Какой мне подходит тип мужчин?', 'Какой тип партнёра мне подходит?',
    'Какой партнёр мне может подойти?', 'Какой партнёр мне лучше всего подходит?',
    'Какой мне нужен муж?', 'Какая мне нужна жена?',
  ]) {
    assert.equal(partnerReadingTurn(question), 'portrait', question);
    assert.ok(chartContext(profile, question).chart?.relationship?.requireOverview, question);
  }
  for (const question of [
    'Какой мужчина мне нужен для работы?', 'Какого партнёра мне лучше искать для бизнеса?',
    'Какой мне подходит тип мужчин для проекта?', 'Какой танцевальный партнёр мне подходит?',
    'Мужчина какого характера мне подойдёт на должность бухгалтера?', 'Какой мне нужен муж на час?',
  ]) {
    assert.equal(partnerReadingTurn(question), null, question);
    assert.equal(chartContext(profile, question).chart?.relationship, undefined, question);
  }
});

test('asking who suits me after a career discussion opens a personal relationship reading', () => {
  const profile = { birthUtc:'2002-10-09T00:02:00Z', birthTime:'04:02', birthLatitude:55.75, birthLongitude:37.62 };
  const history = [{role:'user',content:'Какая работа мне подходит?'},{role:'assistant',content:'Посмотри, какие задачи тебе интересны в обычный рабочий день.'}];
  for (const question of ['Кто мне подходит', 'А кто мне подойдёт?', 'Какой человек мне подходит?', 'Какой человек подойдёт мне по натальной карте?']) {
    assert.equal(groundingQuestion(question, history), question);
    assert.equal(partnerReadingTurn(question, history), 'portrait', question);
    assert.deepEqual(historyForQuestion(history, question), []);
    const chain = [...history, {role:'user',content:question}, {role:'assistant',content:'Ответ об отношениях.'}];
    assert.equal(partnerReadingTurn('а по карте?', chain), 'chart', question);
    assert.deepEqual(historyForQuestion(chain, 'а по карте?'), chain.slice(2));
    for (const [message, turns] of [[question,history], ['а по карте?',chain]]) {
      const {chart} = chartContext(profile, message, new Date(), {history:turns});
      assert.equal(chart?.relationship?.seventhHouse.sign, 'Рыбы', message);
      assert.equal(chart.relationship.requireOverview, true, message);
      assert.equal(chart.money, undefined, message);
    }
  }
  for (const question of ['Что мне подойдёт?', 'Кем мне работать?', 'Кто мне подходит для работы?', 'Какой человек мне подходит в команду?', 'Какой человек мне подходит на роль дизайнера?']) {
    assert.equal(partnerReadingTurn(question, history), null, question);
    assert.equal(chartContext(profile, question, new Date(), {history}).chart?.relationship, undefined, question);
  }
  assert.equal(chatIntent(groundingQuestion('А что мне подойдёт?', history)), 'workfit');
  assert.equal(chatIntent(groundingQuestion('Кто мне подходит для работы?', history)), 'workfit');
  const answered = [...history, {role:'user',content:'Кто мне подходит?'},{role:'assistant',content:'Ответ про партнёра.'}];
  assert.equal(partnerReadingTurn('Какой человек мне подходит?', answered), 'partnership');
  assert.deepEqual(historyForQuestion(answered,'Какой человек мне подходит?'), answered.slice(2));
  for (const question of ['Кто из этих двух кандидатов мне подойдёт?', 'Кто мне подходит для работы?', 'Как мне сравнить эти профессии?']) {
    assert.deepEqual(historyForQuestion(history, question), history, question);
  }
});
