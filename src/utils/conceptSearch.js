import KEY_CONCEPTS from '../data/keyConceptsData';
import GLOSSARY_EXTRA from '../data/glossaryExtra';
import { formulaFor } from '../data/glossaryFormulas';

// Glossary built from KEY_CONCEPTS ("Term — definition — example"). Client-only, zero Firebase.
let INDEX = null;
const MIN_YEAR = new Map(); // normalised term -> lowest year level it appears at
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
      INDEX.push({ term, def, example: ex.join(' — '), formula: formulaFor(term), level, t: term.toLowerCase(), d: def.toLowerCase() });
      const yn = parseInt(String(level).replace(/\D+/g, ''), 10);
      const tk = term.toLowerCase().replace(/[-\s]+/g, ' ');
      if (yn && (!MIN_YEAR.has(tk) || yn < MIN_YEAR.get(tk))) MIN_YEAR.set(tk, yn);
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
const STOP_TERMS = new Set(['term', 'base', 'power', 'range', 'mean', 'mode', 'series', 'limit', 'period', 'rate', 'index', 'origin', 'angle', 'scalar', 'integer', 'decimal', 'estimate', 'simplify', 'expand', 'substitute', 'maximum', 'minimum', 'function', 'rise', 'unit', 'data', 'pattern', 'element', 'union', 'deposit', 'salary', 'wage', 'commission', 'sample', 'population', 'sequence', 'bias', 'capacity', 'face', 'edge', 'segment', 'positive', 'negative', 'survey', 'overtime', 'evaluate', 'determine', 'hence', 'justify', 'principal', 'fixed cost', 'intersection', 'complement', 'surface', 'sphere', 'value', 'right', 'below', 'length', 'left', 'after', 'height', 'between', 'side', 'hour', 'difference', 'pair', 'grid', 'minutes', 'above', 'whole', 'array', 'rule', 'change', 'mass', 'before', 'measure', 'compare', 'full', 'position', 'certain', 'today', 'altogether', 'coin', 'clock', 'empty', 'note', 'core', 'fair', 'afternoon', 'likely', 'predict', 'chance', 'morning', 'behind', 'directions', 'tomorrow', 'yesterday', 'doubles', 'square', 'missing number', 'number sentence', 'number sentences', 'groups of', 'take away', 'count forward', 'count backward', 'in front of', 'half past', 'calendar', 'duration']);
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
export function markGlossaryTerms(root, yearLevel = '') {
  if (!root) return;
  tapRegex();
  const studentYear = parseInt(String(yearLevel).replace(/\D+/g, ''), 10) || 0;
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
      // A Year 9 student does not need Year 1-5 words underlined every time.
      if (studentYear >= 7 && (MIN_YEAR.get(key) || 99) < studentYear - 3) continue;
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
