import KEY_CONCEPTS from '../data/keyConceptsData';
import GLOSSARY_EXTRA from '../data/glossaryExtra';

// Glossary built from KEY_CONCEPTS ("Term — definition — example"). Client-only, zero Firebase.
let INDEX = null;
function build() {
  const seen = new Set();
  INDEX = [];
  // Hand-written glossary first; it wins over generic key-concept entries with the same term + level.
  const sources = [...Object.entries(GLOSSARY_EXTRA), ...Object.entries(KEY_CONCEPTS)];
  for (const [level, list] of sources) {
    for (const raw of list) {
      const [term, def, ...ex] = String(raw).split(' — ');
      if (!term || !def) continue;
      const key = `${level}|${term.toLowerCase().replace(/['’]/g, '')}`;
      if (seen.has(key)) continue;
      seen.add(key);
      INDEX.push({ term, def, example: ex.join(' — '), level, t: term.toLowerCase(), d: def.toLowerCase() });
    }
  }
  return INDEX;
}

export function cleanQuery(q) {
  return String(q || '')
    .toLowerCase()
    .replace(/[?!.]/g, ' ')
    .replace(/\b(what|whats|what's|is|are|does|do|mean|means|meaning|of|define|definition|explain|tell|me|about|a|an|the)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Returns up to `limit` glossary hits, best first; entries from the student's own year rank higher. */
export function searchConcepts(query, yearLevel = '', limit = 5) {
  const q = cleanQuery(query);
  if (q.length < 2) return [];
  const idx = INDEX || build();
  const year = String(yearLevel || '').trim();
  const words = q.split(' ');
  const scored = [];
  for (const e of idx) {
    let s = 0;
    if (e.t === q) s = 100;
    else if (e.t.startsWith(q)) s = 70;
    else if (e.t.includes(q)) s = 50;
    else if (words.every((w) => e.t.includes(w))) s = 40;
    else if (e.d.includes(q)) s = 15;
    if (!s) continue;
    if (year && (e.level === year || e.level.startsWith(`${year} `))) s += 8;
    scored.push({ ...e, s });
  }
  return scored.sort((a, b) => b.s - a.s).slice(0, limit);
}
