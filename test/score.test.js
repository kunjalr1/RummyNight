const test = require('node:test');
const assert = require('node:assert');
const R = require('../score.js');

const game = o => ({ players: ['a', 'b', 'c', 'd'], winner: 'a', pts: {}, val: {}, pack: {}, joker: '', repeat: false, hand: false, ...o });

test('winner collects points and values settle between every pair', () => {
  const r = R.score(game({ pts: { b: 7, c: 7, d: 7 }, val: { a: 10, b: 3 } }));
  assert.deepStrictEqual(r, { a: 48, b: -8, c: -20, d: -20 });
});

test('early pack earns no values, mid-pack does', () => {
  const g = game({ pts: { d: 0 }, pack: { b: 'early', c: 'mid' }, val: { b: 5, c: 1 } });
  assert.strictEqual(R.points(g, 'b'), 2);
  assert.strictEqual(R.points(g, 'c'), 4);
  assert.deepStrictEqual(R.score(g), { a: 5, b: -3, c: -1, d: -1 });
});

test('a repeat joker doubles points and mid-pack, not early pack', () => {
  const g = game({ repeat: true, pts: { d: 8 }, pack: { b: 'early', c: 'mid' } });
  assert.deepStrictEqual(['b', 'c', 'd'].map(p => R.points(g, p)), [2, 8, 16]);
});

test('lowest card deals first, then clockwise, and a round is one deal each', () => {
  const s = R.create('s', ['a', 'b', 'c', 'd'], 0), dealers = [];
  assert.strictEqual(R.playsFirst(s), 'a');
  while (!s.brk) { dealers.push(s.dealer); R.save(s, game({ pts: { b: 1, c: 1, d: 1 } }), 1); }
  assert.deepStrictEqual(dealers, ['d', 'a', 'b', 'c']);
  assert.ok(Object.values(R.totals(s)).reduce((x, y) => x + y) === 0);
});

test('a joker repeats on rank, and a funter does not repeat an ace', () => {
  assert.ok(R.repeats('4', '4') && R.repeats('Jok', 'Jok'));
  assert.ok(!R.repeats('Jok', 'A') && !R.repeats('A', 'Jok') && !R.repeats('4', '5') && !R.repeats('', '') && !R.repeats('A', undefined));
});
