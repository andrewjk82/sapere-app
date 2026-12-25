import { syncChanged } from './changedSince.js';

/**
 * Lists shown from the copy on the device, with only the changes read from the server. No Firestore in here, so it can
 * be tested (scripts/testSavedLists.mjs); services/teacherSessions.js connects it.
 *
 * Why not a normal live listener: when its connection drops and comes back the whole list can be downloaded again. A
 * tablet left on overnight did that all night (25 Dec 2026: about 50,000 reads with nothing changed).
 *
 * deps:
 *   ioFor(key, makeQuery)                 → the io of syncChanged
 *   watchSaved(makeQuery, onDocs)         → calls onDocs on every change of the device copy (no server reads); returns stop
 *   watchChanges(since, onSeen, onError)  → listens for lessons changed after `since`; the SDK puts them in the device
 *                                           copy; onSeen({ changed, submitted }); returns stop
 *   getState(key) / setState(key, state), today(), isHidden()
 */
const LINGER_MS = 10 * 60_000;
const RESYNC_MS = 30_000;   // opening the same list again within this time does not ask the server again

export function createSavedLists(deps) {
  const entries = new Map();
  let stopChanges = null;
  let seen = null;   // { changed, submitted }: where the change listener starts

  const emit = (entry) => entry.listeners.forEach((l) => l.onData(entry.last));

  const startChanges = () => {
    if (stopChanges || !seen || deps.isHidden() || !entries.size) return;
    stopChanges = deps.watchChanges(seen, (s) => {
      seen = { changed: Math.max(seen.changed, s.changed || 0), submitted: Math.max(seen.submitted, s.submitted || 0) };
    }, () => { stopChanges?.(); stopChanges = null; });   // started again by the next sync
  };
  const endChanges = () => { stopChanges?.(); stopChanges = null; };

  const watch = (entry, docs) => {
    entry.stopSaved?.();
    let first = true;
    entry.stopSaved = deps.watchSaved(entry.makeQuery, (list) => {
      // A browser that keeps no copy (private window): stay with what the server sent.
      if (first && list.length < docs.length) { first = false; entry.noCopy = true; return; }
      first = false;
      if (entry.noCopy) return;
      entry.last = { docs: list, fresh: entry.last?.fresh ?? false };
      emit(entry);
    });
  };

  const sync = (entry) => {
    if (entry.running) return entry.running;
    entry.running = (async () => {
      const io = deps.ioFor(entry.key, entry.makeQuery);
      const before = deps.getState(entry.key);
      if (before && !entry.last) {   // seen before on this device: show that at once
        const saved = await io.readSaved().catch(() => []);
        if (saved.length && !entry.last && entries.get(entry.key) === entry) { entry.last = { docs: saved, fresh: false }; emit(entry); }
      }
      try {
        const { docs, state } = await syncChanged({ state: before, today: deps.today(), io });
        if (state) deps.setState(entry.key, state);
        if (entries.get(entry.key) !== entry) return;
        entry.last = { docs, fresh: Boolean(state) };
        entry.syncedAt = state ? Date.now() : 0;
        emit(entry);
        if (!entry.stopSaved || entry.noCopy) { entry.noCopy = false; watch(entry, docs); }
        if (state) {
          // The earliest point any list has reached, so no change is missed by one that is behind.
          if (!seen) seen = { changed: state.changed, submitted: state.submitted };
          startChanges();
        }
      } catch (err) {
        if (entries.get(entry.key) === entry) entry.listeners.forEach((l) => l.onError?.(err));
      }
    })().finally(() => { entry.running = null; });
    return entry.running;
  };

  const drop = (entry) => {
    clearTimeout(entry.linger);
    entry.stopSaved?.();
    entry.stopSaved = null;
    if (entries.get(entry.key) === entry) entries.delete(entry.key);
    if (!entries.size) endChanges();
  };

  return {
    /** onData({ docs, fresh }) on every change. Returns unsubscribe. */
    subscribe(key, makeQuery, onData, onError) {
      let entry = entries.get(key);
      if (!entry) {
        entry = { key, makeQuery, listeners: new Set(), last: null, syncedAt: 0, running: null, stopSaved: null, noCopy: false, linger: 0 };
        entries.set(key, entry);
      }
      clearTimeout(entry.linger);
      const listener = { onData, onError };
      entry.listeners.add(listener);
      if (entry.last) onData(entry.last);
      if (Date.now() - entry.syncedAt > RESYNC_MS) sync(entry);
      return () => {
        entry.listeners.delete(listener);
        clearTimeout(entry.linger);
        if (!entry.listeners.size) { entry.linger = setTimeout(() => drop(entry), LINGER_MS); entry.linger.unref?.(); }
      };
    },
    /** For a Retry button: the next subscribe starts afresh. */
    reset(key) { const entry = entries.get(key); if (entry) drop(entry); },
    /** The app was hidden or is back on screen. Hidden: nothing is connected. Back: only what changed is read. */
    visibilityChanged() {
      if (deps.isHidden()) { endChanges(); return; }
      entries.forEach((entry) => {
        if (Date.now() - entry.syncedAt <= RESYNC_MS) return;   // the change listener covers a short absence
        if (entry.listeners.size) sync(entry); else entry.syncedAt = 0;
      });
      startChanges();
    },
  };
}
