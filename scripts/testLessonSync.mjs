import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { syncChanged } from '../src/utils/changedSince.js';

// ── 1. Every write to a lesson carries lessonChanged() ──
const files = readdirSync('src', { recursive: true }).filter((f) => /\.jsx?$/.test(f)).map((f) => `src/${f}`);
const callAt = (s, open) => { let d = 0; for (let i = open; i < s.length; i += 1) { if (s[i] === '(') d += 1; else if (s[i] === ')') { d -= 1; if (!d) return s.slice(open, i + 1); } } return s.slice(open); };
const missing = []; let writes = 0;
for (const f of files) {
  const s = readFileSync(f, 'utf8');
  if (!/['"]sessions['"]/.test(s)) continue;
  for (const m of s.matchAll(/(?:\b(?:updateDoc|setDoc|addDoc)|\.(?:update|set))\(/g)) {
    const call = callAt(s, m.index + m[0].length - 1);
    const direct = /^\(\s*(?:doc|collection)\((?:collection\()?\s*db,\s*['"]sessions['"]/.test(call);
    // `d.ref` of a lesson query, or a bare `ref` where the file makes it from the sessions collection (elsewhere it is a user document).
    const viaRef = /^\(\s*\w+\.ref\s*,/.test(call) || (/^\(\s*ref\s*,/.test(call) && /const ref = doc\(collection\(db, 'sessions'\)\)/.test(s));
    if (!direct && !viaRef) continue;
    if (viaRef && /onlineLink:/.test(call)) continue;                                                  // a user document
    if (/homeworkStatus: 'submitted',\s*homeworkSubmittedAt: serverTimestamp\(\),\s*\}\)$/.test(call)) { writes += 1; continue; }   // the student: rules allow only these
    writes += 1;
    if (!/lessonChanged\(\)/.test(call)) missing.push(`${f}:${s.slice(0, m.index).split('\n').length}`);
  }
}
assert.deepEqual(missing, [], 'writes to sessions without ...lessonChanged()');
assert.ok(writes >= 25, `only ${writes} writes found: has the way lessons are saved changed?`);

// ── 2. Reading only what changed ──
const at = (ms) => ({ toMillis: () => ms });
const make = (server) => {
  const saved = new Map(); const log = [];
  const keep = (l) => { l.forEach((d) => saved.set(d.id, { ...d })); return l; };
  const io = {
    readAll: async () => { log.push(`all:${server.size}`); saved.clear(); return keep([...server.values()]); },
    readSaved: async () => [...saved.values()],
    readChanged: async (field, since) => { const l = [...server.values()].filter((d) => (d[field]?.toMillis() || 0) > since); log.push(`${field}:${l.length}`); return keep(l); },
    count: async () => server.size,
  };
  return { io, saved, log };
};
const server = new Map(['a', 'b', 'c'].map((id) => [id, { id, v: 1 }]));
const dev = make(server); let state = null;
const go = async (today = 'd1') => { dev.log.length = 0; const r = await syncChanged({ state, today, io: dev.io }); state = r.state || state; return Object.fromEntries(r.docs.map((d) => [d.id, d.v])); };

assert.deepEqual(await go(), { a: 1, b: 1, c: 1 }); assert.deepEqual(dev.log, ['all:3']);
await go(); assert.deepEqual(dev.log, ['changedAt:0', 'homeworkSubmittedAt:0']);                       // nothing changed
server.set('b', { id: 'b', v: 2, changedAt: at(100000) });
assert.equal((await go()).b, 2); assert.deepEqual(dev.log, ['changedAt:1', 'homeworkSubmittedAt:0']);
server.set('c', { id: 'c', v: 3, homeworkSubmittedAt: at(50000) });                                     // handed in by a student, older than the last change
assert.equal((await go()).c, 3);
server.set('d', { id: 'd', v: 1, changedAt: at(200000) }); assert.equal((await go()).d, 1);             // new lesson
server.delete('a'); assert.ok(!('a' in await go())); assert.ok(dev.log.includes('all:3'));              // deleted
server.delete('b'); server.set('e', { id: 'e', v: 1, changedAt: at(300000) });                          // deleted and added together
assert.deepEqual(Object.keys(await go()).sort(), ['c', 'd', 'e']);
// Another screen saved a newer change; an older one from another device must still be found.
server.set('c', { id: 'c', v: 9, changedAt: at(400000) }); server.set('d', { id: 'd', v: 9, changedAt: at(500000) }); dev.saved.set('d', server.get('d'));
assert.equal((await go()).c, 9);
await go('d2'); assert.deepEqual(dev.log, ['all:3']);                                                    // once a day everything
// Offline: the saved copy, and the state stays as it was.
const before = state; for (const k of ['readAll', 'readChanged', 'count']) dev.io[k] = async () => { throw new Error('offline'); };
assert.equal(Object.keys(await go('d2')).length, 3); assert.equal(state, before);
dev.saved.clear(); await assert.rejects(go('d2'));
console.log(`lesson sync: ok (${writes} writes checked)`);
