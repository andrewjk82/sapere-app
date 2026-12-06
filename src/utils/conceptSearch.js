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

// ── Tap-a-word support (question text) ─────────────────────────────────────
// Words that are ordinary English as often as maths — never underline these in a question.
const STOP_TERMS = new Set(['term', 'base', 'power', 'range', 'mean', 'mode', 'series', 'limit', 'period', 'rate', 'index', 'origin', 'angle', 'scalar', 'integer', 'decimal', 'estimate', 'simplify', 'expand', 'substitute', 'maximum', 'minimum', 'function', 'rise', 'unit', 'data', 'pattern', 'element', 'union', 'deposit', 'salary', 'wage', 'commission', 'sample', 'population', 'sequence', 'bias', 'capacity', 'face', 'edge', 'segment', 'positive', 'negative', 'survey', 'overtime', 'evaluate', 'determine', 'hence', 'justify', 'principal', 'fixed cost', 'intersection', 'complement', 'surface', 'sphere']);
let TAP_RE = null;
function tapRegex() {
  if (TAP_RE) return TAP_RE;
  const names = new Set();
  for (const e of INDEX || build()) {
    const t = e.t.trim();
    if (/^[a-z][a-z -]{3,}$/.test(t) && !STOP_TERMS.has(t)) names.add(t);
  }
  const alt = [...names].sort((a, b) => b.length - a.length).map((n) => n.replace(/[-\s]+/g, '[-\\s]+'));
  TAP_RE = new RegExp(`\\b(${alt.join('|')})(?:s|es)?\\b`, 'gi');
  return TAP_RE;
}

/** Wrap the first occurrence of each glossary term in plain text under `root` with <span class="sapere-gl">. */
export function markGlossaryTerms(root) {
  if (!root) return;
  const skip = 'svg, .katex, mark, script, style, .sapere-gl, button, input, textarea';
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.parentElement?.closest(skip) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  const done = new Set();
  const re = tapRegex();
  for (const node of nodes) {
    const text = node.nodeValue;
    re.lastIndex = 0;
    let last = 0;
    let m;
    let frag = null;
    while ((m = re.exec(text))) {
      const key = m[1].toLowerCase().replace(/[-\s]+/g, ' ');
      if (done.has(key)) continue;
      done.add(key);
      frag = frag || document.createDocumentFragment();
      frag.appendChild(document.createTextNode(text.slice(last, m.index)));
      const span = document.createElement('span');
      span.className = 'sapere-gl';
      span.dataset.term = key;
      span.textContent = m[0];
      frag.appendChild(span);
      last = m.index + m[0].length;
    }
    if (frag) {
      frag.appendChild(document.createTextNode(text.slice(last)));
      node.parentNode.replaceChild(frag, node);
    }
  }
}

/** Best glossary entry for an exact term (own year first). */
export function lookupTerm(term, yearLevel = '') {
  const t = String(term || '').toLowerCase().trim();
  const idx = INDEX || build();
  const year = String(yearLevel || '').trim();
  const hits = idx.filter((e) => e.t.replace(/[-\s]+/g, ' ') === t);
  return hits.find((e) => year && (e.level === year || e.level.startsWith(`${year} `))) || hits[0] || null;
}
