'use strict';
const test = require('node:test');
const assert = require('node:assert');
const A = require('../www/acctcore.js');

const open = { id: '1', handle: 'Owl' }, locked = { id: '2', handle: 'Bat', pin: { salt: 's', hash: 'h' } };

test('a locked account and the last one showing cannot be hidden', () => {
  assert.strictEqual(A.canHide([open, locked], locked), false);
  assert.strictEqual(A.canHide([open], open), false);
  assert.strictEqual(A.canHide([open, locked], open), true);
});
test('if every account is hidden they are all listed', () => {
  assert.strictEqual(A.listed([{ ...open, hidden: true }]).length, 1);
});
test('five wrong PINs cause a wait, even for the right one', () => {
  const state = {};
  for (let i = 0; i < 4; i++) assert.deepStrictEqual(A.gate(state, false, 0), { ok: false, wait: 0 });
  assert.strictEqual(A.gate(state, false, 0).wait, 30);
  assert.strictEqual(A.gate(state, true, 1000).ok, false);
  assert.strictEqual(A.gate(state, true, 31000).ok, true);
});
test('export leaves out the PIN, the id and the hidden flag, and reads back', () => {
  const body = JSON.stringify(A.buildExport({ ...locked, hidden: true, bio: 'hi', streams: [{ title: 't', seconds: 5 }] }));
  assert.doesNotMatch(body, /pin|salt|hidden"|"id"/);
  const r = A.parseExport(body);
  assert.ok(r.ok);
  assert.strictEqual(r.account.streams[0].seconds, 5);
});
test('a hostile file is refused or cleaned', () => {
  assert.strictEqual(A.parseExport('nope').ok, false);
  assert.strictEqual(A.parseExport(JSON.stringify({ app: 'screech', format: 1, account: { handle: '<b>' } })).ok, false);
  const r = A.parseExport(JSON.stringify({ app: 'screech', format: 1, account: { handle: 'x', banner: 'url(evil)', pin: { hash: 1 }, streams: [{ viewers: 'many' }] } }));
  assert.strictEqual(r.account.banner, A.BANNERS[0]);
  assert.strictEqual(r.account.pin, undefined);
  assert.strictEqual(r.account.streams[0].viewers, 0);
});
test('a taken name gets a number', () => {
  assert.strictEqual(A.freeHandle([open], 'owl'), 'owl_2');
});
