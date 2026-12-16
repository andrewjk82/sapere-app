"""Personal Selective papers (Maths Reasoning / Thinking Skills) from yena_selection.json, straight from the bank.
usage: python3 tools/test-paper/yena_build.py <Student name>   → tools/test-paper/out/<name>_{Maths,Thinking}.pdf"""
import sys, os, re, json, random, subprocess, html
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import types
B = types.ModuleType('B'); B.__file__ = os.path.dirname(os.path.abspath(__file__)) + '/build.py'
_src = open(B.__file__).read().split('def cover(P)')[0]
B.__dict__['__file__'] = B.__file__
exec(_src, B.__dict__)
B.fin_box = lambda t: f"<div class='fin'><b>Answer</b>{t}</div>"
ROOT = B.ROOT
name = sys.argv[1] if len(sys.argv) > 1 else 'Student'
d = json.load(open(ROOT + '/content/chapters/sch-selective.json'))
by = {q['id']: q for t in d['topics'] for q in t['questions']}
sel = json.load(open(B.HERE + '/yena_selection.json'))
FIG = ROOT + '/content/figures/'

def fig_html(f):
    if not f: return ''
    s = f.get('svg', '')
    if s.startswith('fig:'): s = open(FIG + s[4:] + '.svg').read()
    s = re.sub(r'<\?xml[^>]*\?>', '', s)
    return f"<div class='fig'>{s}</div>"

def fix(t):  # tidy math: stacked fractions, newlines
    t = re.sub(r'\\t?frac', r'\\dfrac', str(t)); t = t.replace('\\ddfrac', '\\dfrac')
    return t
def stem_html(q):
    s = fix(q['stem']); s = s if '<' in s else html.escape(s, quote=False)
    s = re.sub(r'\n\s*\n', '</p><p>', s).replace('\n', '<br>')
    return '<p>' + s + '</p>'
def opt_html(o): o = fix(o); return o if re.search(r'\\\(|<', o) else html.escape(o, quote=False)

CSS2 = """
.mcq { margin: 0 0 22px; } .mcq .opts { grid-template-columns: 1fr; gap: 9px; margin-top: 10px; }
.mcq .qtext p { margin: 0 0 8px; } .fig svg { max-width: 400px; height: auto; } .fig { page-break-inside: avoid; }
.tag { font: 700 7.5pt Inter; color:#7c3aed; background:#ede9fe; border-radius:6px; padding:1px 7px; margin-left:8px; vertical-align: 2px; }
.sol-steps p { margin: 2px 0; } .sol-steps .stepfig svg { max-width: 300px; height: auto; }
.work { font-family: Lora, Georgia, serif; font-size: 10.5pt; line-height: 1.5; } .work p { margin: 2px 0; }
.mcgrid { grid-template-columns: repeat(8, 1fr); } .sumtype { font-size: 8.5pt; columns: 2; margin-top: 10px; }
.sumtype div { display:flex; justify-content:space-between; border-bottom:1px solid #ede9fe; padding:2px 0; break-inside: avoid; }
"""
def head2(title): return B.head(title).replace('</style>', CSS2 + '</style>')
TAIL = B.TAIL.replace("delimiters:[{left:'\\\\(',right:'\\\\)',display:false}]",
  "delimiters:[{left:'$$',right:'$$',display:true},{left:'\\\\(',right:'\\\\)',display:false}]").replace('throwOnError:true', 'throwOnError:false')

def build(sec, code, kind, mins, intro_types):
    ids = sel[sec]; qs = [by[i] for i in ids]
    rank = {'easy': 0, 'medium': 1, None: 1, 'hard': 2}
    random.Random(5).shuffle(qs); qs.sort(key=lambda q: rank[q.get('difficulty')])
    n = len(qs)
    h = [head2(f'{name} — {kind}')]
    h.append(f"""<div class='cover'><div class='cover-top'>{B.brand()}<div class='meta'>Selective High School Placement Test<br>{kind}</div></div>
<div class='cover-mid'><div class='pill'>Personal practice paper</div><div class='ctitle'>{kind.split(' ')[0]} <span>{' '.join(kind.split(' ')[1:])}</span></div>
<div class='csub'>Prepared for {html.escape(name)}</div></div>
<div class='student'><div class='field'>Student name</div><div class='field'>Date</div><div class='field'>Start / finish time</div><div class='field'>Score</div></div>
<div class='ibox'><div class='ititle'>General Instructions</div><div class='times'><div class='tbox'><div class='tl'>Working time</div><div class='tv'>{mins} minutes</div></div>
<div class='tbox'><div class='tl'>Questions</div><div class='tv'>{n}</div></div><div class='tbox'><div class='tl'>Total marks</div><div class='tv'>{n}</div></div></div>
<ol class='ilist'><li>All questions are multiple choice and worth 1 mark. Circle one letter for each question.</li><li>Do not spend too long on one question — skip it and come back.</li><li>Use the white space and diagrams to work out your answers. Diagrams are not drawn to scale.</li></ol></div>
<div class='lower'><div><div class='thead'>Question types in this paper</div><div class='tgrid'>{''.join(f'<div>{t}</div>' for t in intro_types)}</div></div>
<table class='marks'><tr><th>Section</th><th style='text-align:right'>Mark</th></tr><tr><td>Multiple choice</td><td>/ {n}</td></tr><tr class='tot'><td>Total</td><td>/ {n}</td></tr></table></div></div>""")
    h.append(f"<div class='sec'><div class='sn'>{kind}</div><div class='sd'>{n} questions · {mins} minutes</div></div>")
    for i, q in enumerate(qs, 1):
        L = 'ABCDE'
        o = ''.join(f"<div class='opt'><div class='bub'>{L[k]}</div><div>{opt_html(t)}</div></div>" for k, t in enumerate(q['options']))
        h.append(f"<div class='mc mcq'><div class='qn'>{i}</div><div class='qb'><div class='qtext'>{stem_html(q)}</div>{fig_html(q.get('figure'))}<div class='opts'>{o}</div></div></div>")
    h.append("<div class='end'>END OF TEST</div>")
    h.append("<div class='sec pb'><div class='sn'>Worked solutions</div><div class='sd'>for the teacher</div></div>")
    for i, q in enumerate(qs, 1):
        steps = ''
        for s in q['steps']:
            w = fix(s.get('work', '')).strip(); e = fix(s.get('explain', '')).strip()
            if not w and not e: continue
            if re.fullmatch(r'Answer: [A-E]', w): continue
            sf = f"<div class='stepfig'>{fig_html(s['figure'])}</div>" if s.get('figure') else ''
            steps += f"<li>{e + '<br>' if e else ''}<div class='work'>{w}</div>{sf}</li>"
        a = q['answer']
        h.append(f"<div class='sol-q'><div class='qn'>{i}</div><div class='sol-b'><div class='sol-stem'>{re.sub(r'<div class=.fig.*?</div>', '', stem_html(q))[:400]}</div>"
                 f"<ol class='sol-steps'>{steps}</ol>{B.fin_box('ABCDE'[a] + ' &nbsp;' + opt_html(q['options'][a]))}</div></div>")
    # summary
    grid = ''.join(f"<div><span>{i}</span><b>{'ABCDE'[q['answer']]}</b></div>" for i, q in enumerate(qs, 1))
    types = {}
    for i, q in enumerate(qs, 1): types.setdefault(q['meta']['category'], []).append(str(i))
    tl = ''.join(f"<div><span>{c}</span><b style='color:#7c3aed'>Q{', '.join(v)}</b></div>" for c, v in types.items())
    h.append(f"<div class='summary'><div class='khead'>{B.brand()}<h1><span>Quick answers</span></h1></div>"
             f"<div class='sec'><div class='sn'>Answers</div><div class='sd'>{n} marks</div></div><div class='mcgrid'>{grid}</div>"
             f"<div class='sec'><div class='sn'>Question types</div><div class='sd'>find the type of each mistake</div></div><div class='sumtype'>{tl}</div></div>")
    h.append(TAIL)
    base = f"{name.replace(' ', '_')}_{code}"
    import datetime
    today = datetime.date.today().isoformat()
    json.dump({'key': 'p' + today.replace('-', '') + code.lower(), 'title': f'{kind} — {today}', 'section': kind, 'assignedAt': today + 'T00:00:00.000Z',
               'qs': [[q['id'], q['meta']['category']] for q in qs]}, open(f'{B.HERE}/out/{base}.manifest.json', 'w'), indent=1)
    open(f'{B.HERE}/out/{base}.html', 'w').write(''.join(h))
    return f'{base}|{name} · {kind}', qs

os.makedirs(B.HERE + '/out', exist_ok=True)
j1, _ = build('Mathematical Reasoning', 'Maths', 'Mathematical Reasoning', 40, list(json.load(open(B.HERE + '/yena_selection.json')) and ['Space & geometry', 'Unknowns & relationships', 'Measurement & money', 'Multiples, factors & patterns', 'Perimeter & area', 'Fractions & decimals', 'Number & operations', 'Data & graphs', 'Chance & counting']))
j2, _ = build('Thinking Skills', 'Thinking', 'Thinking Skills', 40, ['Number problem solving', 'Whose reasoning is correct', 'Ordering & logic puzzles', 'Spatial reasoning', 'Assumptions & mistakes', 'Deduction', 'Strengthen an argument', 'Codes & patterns', 'Weaken an argument'])
r = subprocess.run(['node', B.HERE + '/pdf.cjs', B.HERE + '/out', j1, j2]); sys.exit(r.returncode)
