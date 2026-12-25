// Decides what to save to the account and what to take from it. The device's own copy always comes first.
// On each record, mod is when it last changed and up is the mod that the account is known to have.
const Sync = (() => {
  const body = r => JSON.stringify({ ...r, mod: undefined, up: undefined });
  const seen = new WeakMap();
  const load = list => list.forEach(r => seen.set(r, body(r)));
  function stamp(list, now) { // mark records that changed since the last look
    for (const r of list) {
      const b = body(r);
      if (seen.get(r) === b && r.mod) continue;
      r.mod = Math.max(now, (r.mod ?? 0) + 1);
      seen.set(r, b);
    }
  }
  const unsaved = list => list.filter(r => r.up !== r.mod);
  const outgoing = r => JSON.parse(JSON.stringify({ ...r, up: undefined }));
  function merge(list, remote) { // newest copy wins; a record the account once had and no longer has was erased elsewhere
    const theirs = new Map(remote.map(r => [r.id, r])), out = [];
    for (const r of list) {
      const t = theirs.get(r.id);
      theirs.delete(r.id);
      if (!t) { if (r.up == null) out.push(r); continue; }
      if (t.mod > r.mod) { const n = { ...t, up: t.mod }; load([n]); out.push(n); }
      else { r.up = t.mod; out.push(r); }
    }
    for (const t of theirs.values()) { const n = { ...t, up: t.mod }; load([n]); out.push(n); }
    return out;
  }
  return { load, stamp, unsaved, outgoing, merge };
})();
if (typeof module !== 'undefined') module.exports = Sync;
