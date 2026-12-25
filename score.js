// Scoring and dealer rotation. No screens in here, so the design can change without touching the math.
const Rummy = (() => {
  const CAP = 8, PACK = { early: 2, mid: 4 };
  // Repeat joker and hand rummy each double points. Both together make 4x (to be confirmed).
  const mult = g => (g.repeat ? 2 : 1) * (g.hand ? 2 : 1);
  const packPoints = g => p => g.pack[p] === 'early' ? PACK.early : PACK.mid * mult(g);
  // What a player pays the winner. Mid-pack doubles with the game; early pack stays 2 (to be confirmed).
  const points = (g, p) => p === g.winner ? 0
    : g.pack[p] ? (g.pts[p] ?? packPoints(g)(p))
    : (g.pts[p] ?? 0) * mult(g);
  const value = (g, p) => g.pack[p] === 'early' ? 0 : (g.val[p] ?? 0);

  // A funter turned up as the joker acts as the ace of spades
  const repeats = (joker, prev) => { const rank = c => c === 'Jok' ? 'A' : c; return !!joker && rank(joker) === rank(prev); };

  function score(g) {
    const out = {};
    for (const p of g.players) {
      const pts = p === g.winner ? g.players.reduce((t, q) => t + points(g, q), 0) : -points(g, p);
      out[p] = g.players.reduce((t, q) => t + value(g, p) - value(g, q), pts);
    }
    return out;
  }
  function problem(g) {
    if (g.players.length < 2) return { why: 'players' };
    if (!g.players.includes(g.winner)) return { why: 'winner' };
    if (g.pack[g.winner]) return { why: 'packed winner' };
    for (const p of g.players) {
      const n = g.pts[p], v = g.val[p];
      if (p !== g.winner && !g.pack[p] && n == null) return { why: 'points', p };
      if (n != null && !(Number.isInteger(n) && n >= 0 && n <= (g.pack[p] ? CAP * mult(g) : CAP))) return { why: 'points', p };
      if (v != null && !(Number.isInteger(v) && v >= 0)) return { why: 'values', p };
    }
    return null;
  }
  function totals(s) {
    const t = {};
    for (const p of s.seats) t[p] = 0;
    for (const g of s.games) { const r = score(g); for (const p in r) t[p] = (t[p] ?? 0) + r[p]; }
    return t;
  }

  const active = s => s.seats.filter(p => !s.out.includes(p));
  const toDeal = s => active(s).filter(p => !s.dealt.includes(p));
  const isLast = s => !s.brk && toDeal(s).length === 1;
  // Next player clockwise from p who passes the test
  function after(s, p, ok) {
    const i = s.seats.indexOf(p);
    for (let k = 1; k <= s.seats.length; k++) { const q = s.seats[(i + k) % s.seats.length]; if (q !== p && ok(q)) return q; }
    return null;
  }
  const playsFirst = s => after(s, s.dealer, q => active(s).includes(q));

  // seats: clockwise from the highest card, so the lowest card sits last and deals first
  const create = (id, seats, now, dealer) => ({ id, start: now, end: null, seats: [...seats], out: [], dealer: dealer ?? seats.at(-1),
    dealt: [], round: 1, brk: false, games: [], gameStart: now, joker: '' });

  function pass(s) { // move the deal on, or stop for a round break
    const left = toDeal(s), from = s.dealer;
    s.brk = !left.length;
    s.dealer = after(s, from, q => s.brk ? active(s).includes(q) : left.includes(q)) ?? from;
  }
  function save(s, g, now) {
    if (problem(g)) throw Error('incomplete game');
    s.games.push({ ...g, dealer: s.dealer, round: s.round, start: s.gameStart, end: now, before: [...s.dealt] });
    s.dealt.push(s.dealer); s.joker = ''; s.gameStart = now; pass(s);
  }
  function nextRound(s, now) { s.round++; s.dealt = []; s.brk = false; s.gameStart = now; }
  function undo(s, now) {
    const g = s.games.pop(); if (!g) return;
    s.round = g.round; s.dealt = [...g.before]; s.brk = false; s.joker = g.joker || ''; s.gameStart = g.start ?? now;
    if (active(s).includes(g.dealer)) s.dealer = g.dealer;
    else { const l = toDeal(s); if (l.length) s.dealer = l[0]; else s.brk = true; }
  }
  function drop(s, p, remove) { // leave, or sit out
    const others = active(s).filter(q => q !== p);
    if (others.length < 2) return false;
    if (s.dealer === p) {
      const left = others.filter(q => !s.dealt.includes(q));
      if (!s.brk && !left.length) s.brk = true;
      s.dealer = after(s, p, q => (s.brk ? others : left).includes(q));
    }
    if (remove) { s.seats = s.seats.filter(q => q !== p); s.out = s.out.filter(q => q !== p); }
    else if (!s.out.includes(p)) s.out.push(p);
    if (!s.brk && !toDeal(s).length) { s.brk = true; }
    return true;
  }
  const leave = (s, p) => s.out.includes(p) ? (s.seats = s.seats.filter(q => q !== p), s.out = s.out.filter(q => q !== p), true) : drop(s, p, true);
  const sitOut = (s, p) => drop(s, p, false);
  const comeBack = (s, p) => { s.out = s.out.filter(q => q !== p); };
  function join(s, p) { // sits just before the round's first dealer, so they deal last
    if (s.seats.includes(p)) return;
    const first = (s.brk ? [] : s.dealt).find(q => s.seats.includes(q)) ?? s.dealer;
    s.seats.splice(s.seats.indexOf(first), 0, p);
  }
  function reseat(s, order, dealer) { s.seats = [...order, ...s.seats.filter(p => !order.includes(p))]; s.dealer = dealer ?? order.at(-1); }

  return { CAP, PACK, mult, repeats, points, value, score, problem, totals, active, toDeal, isLast, playsFirst, create, save, nextRound, undo, leave, sitOut, comeBack, join, reseat };
})();
if (typeof module !== 'undefined') module.exports = Rummy;
