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
