'use strict';
const test = require('node:test');
const assert = require('node:assert');
const Crowd = require('../www/crowd.js');

test('the same seed gives the same yes man', () => {
  assert.deepStrictEqual(Crowd.message('s', 3), Crowd.message('s', 3));
});
test('echo messages repeat a word from the take', () => {
  for (let n = 0; n < 50; n++) assert.match(Crowd.message('s', n, 'echo', 'pineapple').line, /pineapple/);
});
test('echo with nothing to repeat still agrees', () => {
  assert.ok(Crowd.message('s', 1, 'echo', 'no').line);
});
test('viewer count never goes down', () => {
  let last = 0;
  for (let s = 0; s < 100; s++) { const v = Crowd.viewers('seed', s, 0, 0); assert.ok(v >= last); last = v; }
});
test('clock formats hours, minutes, seconds', () => {
  assert.strictEqual(Crowd.clock(3725.9), '1:02:05');
});
test('replies agree, mention you and arrive in order', () => {
  const out = Crowd.replies('s', 1, 'Owl', 'this is wrong');
  assert.ok(out.length >= 1 && out.every((r, i) => r.line.startsWith('@Owl ') && r.delay > (i ? out[i - 1].delay : 0)));
});
test('chat rate is repeatable and never negative', () => {
  for (let s = 0; s < 200; s++) { const n = Crowd.linesAt('s', s); assert.ok(n >= 0 && n === Crowd.linesAt('s', s)); }
});
test('a yes man keeps the same name on their channel', () => {
  assert.strictEqual(Crowd.profile('s', 4).name, Crowd.viewer('s', 4).name);
});
