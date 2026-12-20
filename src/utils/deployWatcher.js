// A tab that stays open across a deploy still runs the old build, and the old build's lazy chunks
// (Curriculum, Schedule, ...) no longer exist on the server: opening a section then fails with
// "Importing a module script failed" (2026-12-10, teacher iPad). Detect that a newer build is live
// (index.html now points at a different entry script) so the app can refresh BEFORE the user opens a
// section, instead of after a crash. Best effort; never throws.

const ENTRY_RE = /\/assets\/index-[\w-]+\.js/;

const loadedEntry = () => {
  try {
    const el = [...document.querySelectorAll('script[type="module"][src]')].find((s) => ENTRY_RE.test(s.src));
    return el ? el.src.match(ENTRY_RE)[0] : null;
  } catch { return null; }
};

let stale = false;
let started = false;

export const isDeployStale = () => stale;

export const checkDeploy = async () => {
  const mine = loadedEntry();
  if (!mine || stale) return stale;
  try {
    const res = await fetch(`/index.html?_v=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return stale;
    const live = (await res.text()).match(ENTRY_RE)?.[0];
    if (live && live !== mine) stale = true;
  } catch { /* offline: keep going with what we have */ }
  return stale;
};

export const startDeployWatcher = () => {
  if (started || typeof window === 'undefined') return;
  started = true;
  setTimeout(checkDeploy, 15_000);
  setInterval(checkDeploy, 5 * 60_000);
  try {
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkDeploy(); });
  } catch { /* ignore */ }
};

export const reloadForNewDeploy = () => {
  const sep = window.location.search ? '&' : '?';
  window.location.replace(`${window.location.href}${sep}_cb=${Date.now()}`);
};
