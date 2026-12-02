"""Helpers for specs that pull questions from content/chapters/*.json by id (shared by the Y7/Y12 specs).
Handles the known bank defects: double-escaped backslashes, zero-width entities, `$..$` maths, inline step SVGs,
steps that talk about MC options, and figure refs (`fig:<sha>` -> content/figures/<sha>.svg)."""
import glob, json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
BANK = {}
for _f in glob.glob(os.path.join(ROOT, 'content', 'chapters', '*.json')):
    for _t in json.load(open(_f))['topics']:
        for _q in _t['questions']:
            BANK.setdefault(_q['id'], _q)
            for _p in _q.get('parts', []):
                BANK.setdefault(_p['id'], _p)


def fix(s):
    s = (s or '').replace('&#8203;', '').replace('\u200b', '')
    s = re.sub(r'\\\\(?=[A-Za-z()\[\]])', r'\\', s)
    s = re.sub(r'</?span[^>]*>', '', s)                          # styled answer spans inside maths
    s = re.sub(r'\$\$(.+?)\$\$', r'\\(\1\\)', s, flags=re.S)
    s = re.sub(r'(?<!\\)\$(.+?)(?<!\\)\$', r'\\(\1\\)', s, flags=re.S)
    # maths written in bare parentheses, e.g. "total (9\times7=63)": wrap it (only outside existing \( \) segments)
    segs = re.split(r'(\\\(.*?\\\))', s, flags=re.S)
    for k in range(0, len(segs), 2):
        segs[k] = re.sub(r'(?<!\\)\(([^()]*\\[a-zA-Z][^()]*)\)', r'\\(\1\\)', segs[k])
    return ''.join(segs)


def stem(q):
    return re.sub(r'^\([a-z]\)\s*', '', fix(q['stem']))


def correct(q):
    o = q['options'][q['answer']]
    return fix(o if isinstance(o, str) else o.get('text', ''))


def options(q):
    return [fix(o if isinstance(o, str) else o.get('text', '')) for o in q['options']]


_OPT = re.compile(r'(?i)\boptions?\b|why not the others|correct choice')


def steps(q, written=False):
    out = []
    for st in q.get('steps', []):
        ex, w = fix(st['explain']), fix(st.get('work', '')).replace('\n', '<br>')
        w = re.sub(r'(<br>\s*)*<svg.*?</svg>', '', w, flags=re.S)
        w = re.sub(r'\\n(?=\\|\s)', r'\\)<br>\\(', w)              # literal "\n" line breaks written inside maths
        w = re.sub(r'\s*(→|->)\s*<span[^>]*>[A-D]</span>\s*$', '', w)
        if w.strip() and '\\(' not in w and '\\[' not in w:          # bank 'work' is LaTeX even without delimiters
            w = '<br>'.join(f'\\({ln}\\)' if ln.strip() else '' for ln in w.split('<br>'))
        if written:
            if _OPT.search(re.sub(r'<[^>]+>', '', ex + ' ' + w)):
                continue
            w = re.sub(r'\s*(→|->)\s*\**[A-D]\**\s*$', '', w)
        out.append(f"{ex}<div style='margin:2px 0 0 0'>{w}</div>" if w.strip() else ex)
    return out


def figure(q):
    f = (q.get('figure') or {}).get('svg')
    if not f:
        return None
    if f.startswith('fig:'):
        f = open(os.path.join(ROOT, 'content', 'figures', f[4:] + '.svg')).read()
    return f.replace(' height="auto"', '')


def marks(q, default=1):
    return max(1, min(4, int(q.get('xp') or default)))


def build(mc_ids, groups):
    """groups: [(intro, [(bank id | None, stem override | None, marks | None, hand steps | None, hand final | None)])].
    A part whose bank question has a figure gets the figure appended under its stem (question pages only)."""
    mc, sa, sol = [], [], {}
    for i, qid in enumerate(mc_ids, 1):
        q = BANK[qid]
        fg = figure(q)
        st = stem(q) + (f"<div class='fig'>{fg}</div>" if fg else '')
        mc.append((st, options(q), q['answer'], qid, ''))
        sol[f'm{i}'] = (steps(q), None)
    qn = len(mc_ids)
    for intro, parts in groups:
        qn += 1
        plist = []
        for k, (pid, ov, m, hand, hand_final) in enumerate(parts):
            q = BANK[pid] if pid else None
            s = ov or stem(q)
            fg = figure(q) if q else None
            if fg:
                s += f"<div class='fig'>{fg}</div>"
            fin = hand_final or correct(q)
            plist.append((s, m or (marks(q) if q else 1), fin, pid or 'hand-written'))
            sol[f'{qn}{"abcdefgh"[k]}'] = (hand or steps(q, written=True), fin)
        sa.append(dict(intro=intro, parts=plist))
    return mc, sa, sol
