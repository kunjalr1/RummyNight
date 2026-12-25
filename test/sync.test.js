const test = require('node:test');
const assert = require('node:assert');
const S = require('../sync.js');

test('only changed records are waiting to be saved', () => {
  const list = [{ id: 'a', n: 1 }, { id: 'b', n: 1 }];
  S.stamp(list, 10);
  assert.strictEqual(S.unsaved(list).length, 2);
  list.forEach(r => { r.up = r.mod; });
  S.stamp(list, 20);
  assert.strictEqual(S.unsaved(list).length, 0);
  list[1].n = 2;
  S.stamp(list, 30);
  assert.deepStrictEqual(S.unsaved(list).map(S.outgoing), [{ id: 'b', n: 2, mod: 30 }]);
});

test('the newest copy wins in both directions', () => {
  const out = S.merge([{ id: 'a', n: 'old', mod: 1, up: 1 }, { id: 'b', n: 'new', mod: 9, up: 1 }],
    [{ id: 'a', n: 'new', mod: 5 }, { id: 'b', n: 'old', mod: 1 }]);
  assert.deepStrictEqual(out.map(r => r.n), ['new', 'new']);
  assert.deepStrictEqual(S.unsaved(out).map(r => r.id), ['b']);
});

test('records erased elsewhere go, records never saved stay, new ones arrive', () => {
  const out = S.merge([{ id: 'erased', mod: 1, up: 1 }, { id: 'local', mod: 2 }], [{ id: 'remote', mod: 3 }]);
  assert.deepStrictEqual(out.map(r => r.id), ['local', 'remote']);
});
