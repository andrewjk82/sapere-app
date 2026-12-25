import assert from 'node:assert/strict';
import { createSavedLists } from '../src/utils/savedLists.js';

// A small stand-in for the server and the device copy. `reads` counts documents downloaded.
const at = (ms) => ({ toMillis: () => ms });
const tick = () => new Promise((r) => { setTimeout(r, 0); });
const make = ({ copy = true } = {}) => {
  const server = new Map(); const saved = new Map(); const savedWatch = new Set(); const states = new Map();
  const t = { server, saved, states, reads: 0, full: 0, hidden: false, online: true, day: 'd1', live: null, since: null };
  const touched = () => savedWatch.forEach((f) => f());
  const store = (l) => { if (copy) l.forEach((d) => saved.set(d.id, { ...d })); touched(); return l; };
  const need = () => { if (!t.online) throw new Error('offline'); };
  const newer = (field, ms) => [...server.values()].filter((d) => (d[field]?.toMillis() || 0) > ms);
  const time = (l, f) => Math.max(0, ...l.map((d) => d[f]?.toMillis() || 0));
  // the change listener: everything after `since` is downloaded each time it (re)connects
  t.connect = () => { if (!t.live || !t.online) return; const l = [...new Set([...newer('changedAt', t.since.changed), ...newer('homeworkSubmittedAt', t.since.submitted)])]; t.reads += l.length; store(l); t.live({ changed: time(l, 'changedAt'), submitted: time(l, 'homeworkSubmittedAt') }); };
  t.lists = createSavedLists({
    ioFor: (_k, q) => ({
      readAll: async () => { need(); const l = [...server.values()].filter(q()); t.reads += l.length; t.full += 1; [...saved.values()].filter(q()).forEach((d) => saved.delete(d.id)); return store(l); },
      readSaved: async () => [...saved.values()].filter(q()),
      readChanged: async (f, since) => { need(); const l = newer(f, since); t.reads += l.length; return store(l); },
      count: async () => { need(); return [...server.values()].filter(q()).length; },
      baseline: async () => { need(); return { changed: time([...server.values()], 'changedAt'), submitted: time([...server.values()], 'homeworkSubmittedAt') }; },
    }),
    watchSaved: (q, onDocs) => { const f = () => onDocs([...saved.values()].filter(q())); savedWatch.add(f); f(); return () => savedWatch.delete(f); },
    watchChanges: (since, onSeen) => { t.live = onSeen; t.since = { ...since }; t.connect(); return () => { t.live = null; }; },
    getState: (k) => states.get(k) || null, setState: (k, v) => states.set(k, v), today: () => t.day, isHidden: () => t.hidden,
  });
  t.touched = touched;
  return t;
};
const fill = (t) => { for (let i = 0; i < 161; i += 1) t.server.set(`s${i}`, { id: `s${i}`, who: i % 7, v: 1, changedAt: i % 7 === 3 ? undefined : at(100_000 + i * 10_000) }); };
const all = () => () => true; const who = (n) => () => (d) => d.who === n;
const open = (t, key, q) => { const o = { n: 0 }; o.stop = t.lists.subscribe(key, q, (r) => { o.last = r; o.n += 1; }, (e) => { o.err = e; }); return o; };
const v = (o, id) => o.last.docs.find((d) => d.id === id)?.v;

{
  const t = make(); fill(t);
  const a = open(t, 'window', all); await tick();
  assert.equal(a.last.docs.length, 161); assert.equal(a.last.fresh, true); assert.equal(t.full, 1);
  // The night of 25 December: the connection drops and comes back 600 times, nothing changed.
  t.reads = 0; for (let i = 0; i < 600; i += 1) t.connect();
  assert.equal(t.reads, 0, 'reconnecting must not download anything');
  // Another device changes a lesson; a student hands in homework.
  t.server.set('s5', { ...t.server.get('s5'), v: 2, changedAt: at(5_000_000) }); t.connect(); assert.equal(v(a, 's5'), 2); assert.equal(t.reads, 1);
  t.server.set('s6', { ...t.server.get('s6'), v: 3, homeworkSubmittedAt: at(6_000_000) }); t.connect(); assert.equal(v(a, 's6'), 3);
  // This device deletes one: gone at once.
  t.server.delete('s7'); t.saved.delete('s7'); t.touched(); assert.equal(v(a, 's7'), undefined);
  // Hidden: not connected. Back after a change: that change only.
  t.hidden = true; t.lists.visibilityChanged(); assert.equal(t.live, null);
  t.server.set('s8', { ...t.server.get('s8'), v: 4, changedAt: at(9_000_000) }); const real = Date.now; Date.now = () => real() + 60_000;
  t.reads = 0; t.hidden = false; t.lists.visibilityChanged(); await tick(); assert.equal(v(a, 's8'), 4); assert.ok(t.reads < 8, `read ${t.reads}`); assert.equal(t.full, 1);
  // Deleted on another device: found on the next return.
  Date.now = () => real() + 120_000; t.server.delete('s9'); t.lists.visibilityChanged(); await tick(); assert.equal(v(a, 's9'), undefined); assert.equal(t.full, 2);
  // One student whose lessons never had a change time: the other students' changes are not read again and again.
  const b = open(t, 'studentId:3', who(3)); await tick(); assert.equal(b.last.docs.length, 23); b.stop();
  Date.now = () => real() + 240_000; t.reads = 0; const c = open(t, 'studentId:3', who(3)); await tick(); assert.equal(c.last.docs.length, 23); assert.ok(t.reads <= 2, `read ${t.reads}`);
  Date.now = real;
}
{ // App opened again the same day: saved copy at once, then only changes.
  const t = make(); fill(t); const first = open(t, 'w', all); await tick(); first.stop(); t.lists.reset('w');
  t.reads = 0; const o = open(t, 'w', all); await tick(); assert.equal(o.last.docs.length, 161); assert.ok(t.reads <= 2); assert.equal(t.full, 1);
  // Offline later: still shown, marked not fresh.
  t.lists.reset('w'); t.online = false; const p = open(t, 'w', all); await tick(); assert.equal(p.last.docs.length, 161); assert.equal(p.last.fresh, false);
}
{ // Offline with nothing saved: an error, so the screen can offer Retry.
  const t = make(); t.online = false; const o = open(t, 'w', all); await tick(); assert.ok(o.err); assert.equal(o.last, undefined);
}
{ // Private window: nothing is kept on the device, the list must still show.
  const t = make({ copy: false }); fill(t); const o = open(t, 'w', all); await tick(); assert.equal(o.last.docs.length, 161);
}
console.log('saved lists: ok');
