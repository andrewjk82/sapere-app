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
    s = re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', s)                    # markdown bold in bank steps
    # money amounts ("$100,000", "$12.50") are not maths delimiters
    segs = re.split(r'(\\\(.*?\\\))', s, flags=re.S)
    s = ''.join(x if k % 2 else re.sub(r'(?<!\\)\$(?=\d{1,3}(?:,\d{3})+|\d+\.\d\d\b)', '&#36;', x) for k, x in enumerate(segs))
    s = re.sub(r'\$\$(.+?)\$\$', r'\\(\1\\)', s, flags=re.S)
    s = re.sub(r'(?<!\\)\$(.+?)(?<!\\)\$', r'\\(\1\\)', s, flags=re.S)
    # maths written in bare parentheses, e.g. "total (9\times7=63)": wrap it (only outside existing \( \) segments)
    segs = re.split(r'(\\\(.*?\\\))', s, flags=re.S)
    for k in range(0, len(segs), 2):
        segs[k] = re.sub(r'(?<!\\)(?<!\\left)\(([^()]*\\[a-zA-Z][^()]*)(?<!\\right)\)', r'\\(\1\\)', segs[k])
    return ''.join(segs)


def _small(svg):
    svg = svg.replace(' height="auto"', '')
    return re.sub(r'max-width:\s*(?:4\d\d|5\d\d)px', 'max-width:320px', svg)


def stem(q):
    """Stem text; any <svg> embedded in the stem (ICE-EM style items) is moved below the text as a figure."""
    t = fix(q['stem'])
    m = re.search(r'<svg.*?</svg>', t, flags=re.S)
    if m:
        t = (t[:m.start()] + t[m.end():]).strip()
        t = re.sub(r'^\([a-z]\)\s*', '', t)
        return t + f"<div class='fig'>{_small(m.group(0))}</div>"
    return re.sub(r'^\([a-z]\)\s*', '', t)


def correct(q):
    if q.get('type') == 'review' or 'options' not in q:
        return fix(str(q.get('answer') or '')).replace('\n', '<br>')
    o = q['options'][q['answer']]
    return fix(o if isinstance(o, str) else o.get('text', ''))


def options(q):
    return [fix(o if isinstance(o, str) else o.get('text', '')) for o in q['options']]


_OPT = re.compile(r'(?i)\boptions?\b|why not the others|correct choice|^\s*mistakes?\b|common (?:error|mistake)')


def steps(q, written=False):
    out = []
    for st in q.get('steps', []):
        w0 = re.sub(r'\\\\(?=[A-Za-z()\[\]])', r'\\', st.get('work', '') or '')
        if w0.strip() and not re.search(r'\\\(|\\\[|\$|<svg', w0):   # bare LaTeX: wrap each line BEFORE fix() wraps inner (...) groups
            w0 = '\n'.join(f'\\({ln}\\)' if ln.strip() else '' for ln in w0.split('\n'))
        ex, w = fix(st['explain']), fix(w0).replace('\n', '<br>')
        w = re.sub(r'(<br>\s*)*<svg.*?</svg>', '', w, flags=re.S)
        if '\\(' in w or '\\[' in w:                                    # prose + maths: a literal "\n" outside the maths is a line break
            segs = re.split(r'(\\\(.*?\\\)|\\\[.*?\\\])', w, flags=re.S)
            w = ''.join((re.sub(r'\\n(?=\\|\s)', r'\\)<br>\\(', x) if x.startswith('\\(') else x) if k % 2
                        else re.sub(r'\\n(?![a-z]{2})', '<br>', x) for k, x in enumerate(segs))
        else:
            w = re.sub(r'\\n(?=\\|\s)', r'\\)<br>\\(', w)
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
    return _small(f)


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
