"""Year 12 Mathematics Advanced — Assessment Task 1 practice paper A (2026-12-01).
Marsden HS notification: probability & data (MAV-11-09/10), further graph transformations & modelling
(trig functions, MAV-12-01/02), differential calculus (MAV-12-04). 55 min writing + 5 min reading.
Every item is a real school-exam question from content/chapters/*.json (ids below); the answer key and
worked steps come from the bank, each re-computed by hand (see the build notes in the chat).
Wording is tidied (MC -> written stems); see STEM/INTRO overrides."""
import glob, json, os, re

YEAR = 'Year 12'
SLUG = 'Y12_Advanced_Task1_A'
TOPICS = ['Probability: Venn diagrams, multi-stage &amp; conditional', 'Data: box plots &amp; regression',
          'Trigonometric graphs &amp; equations', 'Graph transformations', 'Modelling with trig functions',
          'Differentiation: product, quotient, chain rules', 'Exp, log &amp; trig derivatives', 'Tangents &amp; normals',
          'Stationary points &amp; concavity', 'Optimisation']

KEY_IDEAS = [
    r"<b>Probability:</b> draw a Venn diagram or tree; \(P(A\cup B)=P(A)+P(B)-P(A\cap B)\); \(P(A|B)=\dfrac{P(A\cap B)}{P(B)}\); 'at least one' = 1 − 'none'.",
    r"<b>Data:</b> outliers lie outside \(Q_1-1.5\times IQR\) and \(Q_3+1.5\times IQR\); use the regression line only inside the range of the data.",
    r"<b>Trig graphs:</b> \(y=a\cos(bx+c)+d\): amplitude \(|a|\), period \(\dfrac{2\pi}{b}\), shift \(-\dfrac{c}{b}\), centre line \(d\).",
    r"<b>Transformations:</b> work inside the brackets 'opposite' (\(f(x+3)\) moves LEFT 3), outside as written; divide \(x\)-values by a horizontal dilation factor.",
    r"<b>Trig equations:</b> solve for the whole angle \(bx+c\) over the stretched domain first, then convert back to \(x\).",
    r"<b>Derivatives:</b> product \(u'v+uv'\); quotient \(\dfrac{u'v-uv'}{v^2}\); chain: outer' × inner'; \(\dfrac{d}{dx}e^{f}=f'e^{f}\); \(\dfrac{d}{dx}\ln f=\dfrac{f'}{f}\).",
    r"<b>Tangent/normal:</b> gradient \(=f'(a)\); normal gradient \(=-\dfrac{1}{f'(a)}\); use \(y-y_1=m(x-x_1)\).",
    r"<b>Curve analysis:</b> \(f'=0\) for stationary points; \(f''>0\) minimum, \(f''<0\) maximum; inflection where \(f''\) changes sign.",
    r"<b>Optimisation:</b> write one variable, differentiate, set \(=0\), test the nature, then answer the question asked (with units).",
]

# ---------------------------------------------------------------- bank access
_ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
_BANK = {}
for _f in glob.glob(os.path.join(_ROOT, 'content', 'chapters', '*.json')):
    for _t in json.load(open(_f))['topics']:
        for _q in _t['questions']:
            _BANK.setdefault(_q['id'], _q)
            for _p in _q.get('parts', []):
                _BANK.setdefault(_p['id'], _p)


def _fix(s):
    s = (s or '').replace('&#8203;', '').replace('\u200b', '')
    s = re.sub(r'\\\\(?=[A-Za-z()\[\]])', r'\\', s)          # bank defect: double-escaped backslashes
    s = re.sub(r'\$\$(.+?)\$\$', r'\\(\1\\)', s, flags=re.S)
    s = re.sub(r'(?<!\\)\$(.+?)(?<!\\)\$', r'\\(\1\\)', s, flags=re.S)
    return s


def _stem(q):
    s = _fix(q['stem'])
    return re.sub(r'^\([a-z]\)\s*', '', s)


def _correct(q):
    o = q['options'][q['answer']]
    return _fix(o if isinstance(o, str) else o.get('text', ''))


_OPT = re.compile(r'(?i)\boptions?\b|why not the others|correct choice')


def _steps(q, written=False):
    """Bank steps -> solution steps. For written use, drop steps that talk about the multiple-choice options."""
    out = []
    for st in q.get('steps', []):
        ex, w = _fix(st['explain']), _fix(st.get('work', '')).replace('\n', '<br>')
        w = re.sub(r'(<br>\s*)*<svg.*?</svg>', '', w, flags=re.S)            # bank step graphs render badly here
        if w.strip() and '\\(' not in w and '\\[' not in w:                   # bare LaTeX work line
            w = '<br>'.join(f'\\({ln}\\)' if ln.strip() else '' for ln in w.split('<br>'))
        if written:
            if _OPT.search(re.sub(r'<[^>]+>', '', ex + ' ' + w)):
                continue
            w = re.sub(r'\s*(→|->)\s*\**[A-D]\**\s*$', '', w)
        out.append(f"{ex}<div style='margin:2px 0 0 0'>{w}</div>")
    return out


def _marks(q, default=1):
    return max(1, min(4, int(q.get('xp') or default)))


# ---------------------------------------------------------------- Section I (10 MC, 1 mark each)
MC_IDS = ['hurlstone2020-y11a-q8', 'bb2020-q9', 'ascham2020-adv-q4',                       # probability & data
          'hh2020-q3', 'y12adv-task1-q19iii', 'hurlstone2020-q8',                           # trig graphs & transformations
          'hg2020-q1', 'killara2026-q3', 'hh2020-q15', 'hillsgrammar-25-2u-q16b']          # differential calculus

# ---------------------------------------------------------------- Section II (40 written parts)
# group: (intro or None, [(bank id, stem override or None, marks or None, hand steps or None, hand final or None)])
GROUPS = [
 # ---- probability & data (12 parts)
 (None, [('hg2020-q8', r"The events \(A\) and \(B\) are from a sample space, with \(P(A|B)=4p\), \(P(B)=p^3\) and \(P(A)=2p^2\). Find \(P(B|A)\).", 2, None, None)]),
 (None, [('hurlstone2020-y11a-q7', r"Lou and Ali are on a fitness program for one month. The probability that Lou will finish the program successfully is \(0.7\) and the probability that Ali will finish it successfully is \(0.6\). Assuming that their results are independent, what is the probability that only one of them will be successful?", None,
          [r"Only one succeeds in two ways: Lou succeeds and Ali fails, or Lou fails and Ali succeeds.",
           r"\(P=0.7\times0.4+0.3\times0.6=0.28+0.18\)."], r"\(0.46\)")]),
 (r"History and Geography are two of the subjects students may decide to study. For a group of \(40\) students, the following is known:<br>• \(7\) students study neither History nor Geography<br>• \(20\) students study History<br>• \(18\) students study Geography",
  [('y11a-12-excel-probvenn-p095-q04a', r"A student is chosen at random. By using a Venn diagram, or otherwise, find the probability that the student studies both History and Geography.", None, None, None),
   ('y11a-12-excel-probvenn-p095-q04b', r"A student is chosen at random. Given that the student studies Geography, what is the probability that the student does <b>not</b> study History?", None, None, None),
   ('y11a-12-excel-probvenn-p095-q04c', r"Two different students are chosen at random, one after the other. What is the probability that the first student studies History and the second student does <b>not</b> study History?", None, None, None)]),
 (r"Three sets are defined as follows. The universal set is \(V=\{\text{positive integers}\le20\}\), \(A=\{\text{even numbers}\}\) and \(B=\{\text{multiples of }3\}\). A number is selected at random from \(V\).",
  [(None, r"Find \(P(A\cap B)\).", 1,
    [r"The numbers in both \(A\) and \(B\) are the even multiples of \(3\), that is the multiples of \(6\): \(6,\ 12,\ 18\).",
     r"There are \(3\) of them among \(20\) numbers."], r"\(\dfrac{3}{20}\)"),
   (None, r"Find \(P(A\cup B)\).", 2,
    [r"\(n(A)=10\) (the even numbers) and \(n(B)=6\) (\(3,6,9,12,15,18\)).",
     r"\(P(A\cup B)=P(A)+P(B)-P(A\cap B)=\dfrac{10}{20}+\dfrac{6}{20}-\dfrac{3}{20}\)."], r"\(\dfrac{13}{20}\)")]),
 (r"Pat and Chandra take turns rolling two fair dice. The first player to roll a double six wins, and Pat goes first.",
  [('y12adv-task1-q6i', r"What is the probability that Pat wins on his first turn?", None, None, None),
   ('y12adv-task1-q6ii', r"What is the probability that Pat wins on one of his first two turns?", None, None, None),
   ('y12adv-task1-q6iii', r"If they keep playing until someone wins, what is the probability that Pat eventually wins?", None, None, None)]),
 (r"A manager is in charge of four teenage employees. The number of weeks they have been working (\(x\)) and the number of times they ask for assistance during a four-hour shift (\(y\)) are: \((2,15)\), \((6,10)\), \((10,6)\), \((17,3)\).",
  [('hillsgrammar-25-2u-q29a', r"Use a calculator to find the equation of the least-squares regression line for this data, giving the gradient and \(y\)-intercept correct to \(2\) decimal places.", None, None, None),
   ('hillsgrammar-25-2u-q29b', r"Using the least-squares regression line \(y=-0.79x+15.38\) as a guide, on average how many full weeks will an employee have been working before they ask for assistance fewer than \(8\) times during a four-hour shift?", None, None, None)]),
 # ---- trigonometric graphs, transformations & modelling (13 parts)
 (None, [('bb2020-q22', r"Solve \(4\cos^2x-3=0\) for \(-\pi\le x\le\pi\).", None, None, None)]),
 (None, [('ascham2020-adv-q21', r"Solve \(2\sin2x+\sqrt{3}=0\) in the domain \([0,2\pi]\).", None, None, None)]),
 (None, [('killara2020-y12a-q27', r"Solve \(2\cos\left[2\left(x-\dfrac{\pi}{6}\right)\right]=1\) in the domain \([0,2\pi]\).", None, None, None)]),
 (r"The point \(P(-1,3)\) lies on the graph of \(y=f(x)\).",
  [('y12adv-task1-q19i', r"Where does \(P\) map to under the transformation \(y=f(x+3)+3\)?", None, None, None),
   ('y12adv-task1-q19ii', r"Where does \(P\) map to under the transformation \(y=2f(x)+3\)?", None, None, None)]),
 (None, [('y12adv-task1-q15i', r"The graph of \(y=\dfrac{2}{x}\) is translated upwards by \(1\) unit, then reflected in the \(x\)-axis. Find the equation of the resulting graph.", None, None, None)]),
 (None, [('y12adv-task1-q22', r"The graph of \(f(x)=x^2\) is translated \(m\) units to the right, vertically dilated by a factor of \(k\), then translated \(5\) units down. The result is \(g(x)=3x^2-12x+7\). Find the values of \(m\) and \(k\).", None, None, None)]),
 (r"A mass bounces so that its height in metres is \(h=1.6+0.4\cos(2\pi t)\), where \(t\) is measured in seconds.",
  [('y12adv-task1-q23i', r"Between what heights does the mass move?", None, None, None),
   ('y12adv-task1-q23ii', r"What is the time between consecutive highest points?", None, None, None)]),
 (r"A Ferris wheel has diameter \(70\) m, rotates clockwise at a constant rate, and completes one revolution every \(20\) minutes. A passenger boards at the lowest point, which is at ground level.",
  [('y12adv-task1-q25i', r"What is the passenger's height above the ground after \(15\) minutes?", None, None, None),
   ('y12adv-task1-q25iii', r"The passenger's height \(h(t)\) metres after \(t\) minutes is modelled by \(h(t)=a\cos(bt)+c\), where \(b>0\). Find the values of \(a\), \(b\) and \(c\).", None, None, None)]),
 (r"The depth of water (in metres) in a lagoon in the coastal town of Schoolies is given by \(D=8+2\cos\left(\dfrac{4\pi t}{25}\right)\) for \(0\le t\le25\), where \(t\) is the time in hours after 12 noon.",
  [('merewether2025-q31a', r"What is the depth of the water at 12 noon?", None, None, None),
   ('merewether2025-q31b', r"What is the first time after 12 midnight that the depth of the water is \(7\) m?", 2, None, None)]),
 # ---- differential calculus (15 parts)
 (None, [('hillsgrammar-25-2u-q16a', r"Differentiate \(\sqrt{e^{2x}-2x}\) with respect to \(x\), leaving your answer in factorised surd form.", None, None, None)]),
 (None, [('hillsgrammar-25-2u-q21', r"Differentiate \(y=\ln\left(\dfrac{x^2}{\sqrt{x+1}}\right)\), leaving your answer in simplest form.", None, None, None)]),
 (None, [('bb2020-q14a', r"Differentiate \(y=\tan^3\left(\dfrac{x}{4}\right)\).", None, None, None)]),
 (None, [('ascham2020-adv-q20', r"Differentiate \(\sqrt{x}\,(1-2x)^5\).", None, None, None)]),
 (None, [('y12a-advanced-002-p128-q07', r"Differentiate \(\dfrac{e^x}{x+1}\).", None, None, None)]),
 (None, [('y12a-advanced-002-p126-q06', r"Find the exact value of \(f'\left(\dfrac{2\pi}{3}\right)\) if \(f(x)=3\sin x+4\cos x\).", None, None, None)]),
 (None, [('y11a-9-excel-calculus-q12', r"Find the equation of the tangent to the curve \(y=(2x+1)^4\) at the point where \(x=-1\).", None, None, None)]),
 (None, [('amity2020-ma-q18', r"Find the equation of the tangent to the curve \(y=\sin(\cos x)\) at the point \(\left(\dfrac{\pi}{2},0\right)\).", None, None, None)]),
 (None, [('killara2020-y12a-q25a', r"For the curve \(y=x^3+6x^2+9x\), find any stationary points and determine their nature.", 3, None, None)]),
 (None, [('hurlstone2020-q18b', r"Let \(f(x)=(x-2)(x^2+1)\). Find the coordinates of the stationary points on the curve \(y=f(x)\) and determine their nature.", 3, None, None)]),
 (None, [('hg2020-q3', r"For what values of \(x\) is the curve \(f(x)=2x^3+x^2\) concave down?", None, None, None)]),
 (None, [('ascham2020-adv-q24b', r"Find the coordinates of any points of inflection on the curve \(y=3+2x^2-x^4\).", None, None, None)]),
 (r"When a car travels at a constant speed of \(s\) km/h, its fuel rate is \(R=\dfrac{s^3}{100\,000}+\dfrac{s}{25}+\dfrac{1}{s}\) litres per hour. The car travels \(100\) km, using a total of \(Q\) litres of fuel.",
  [('hillsgrammar-25-2u-q33a', r"Show that \(Q=\dfrac{s^2}{1000}+4+100s^{-2}\).", None,
    [r"Time for the journey \(=\dfrac{\text{distance}}{\text{speed}}=\dfrac{100}{s}\) hours.",
     r"\(Q=R\times\dfrac{100}{s}=\dfrac{s^3}{100\,000}\times\dfrac{100}{s}+\dfrac{s}{25}\times\dfrac{100}{s}+\dfrac{1}{s}\times\dfrac{100}{s}\).",
     r"\(=\dfrac{s^2}{1000}+4+\dfrac{100}{s^2}=\dfrac{s^2}{1000}+4+100s^{-2}\)."], r"shown"),
   ('hillsgrammar-25-2u-q33b', r"Find the speed that minimises the total fuel used for the journey, correct to \(1\) decimal place.", None, None, None),
   ('hillsgrammar-25-2u-q33c', r"Find the minimum amount of fuel required for the journey, correct to \(1\) decimal place.", None, None, None)]),
]


def _build():
    mc, sa, sol = [], [], {}
    for i, qid in enumerate(MC_IDS, 1):
        q = _BANK[qid]
        opts = [_fix(o if isinstance(o, str) else o.get('text', '')) for o in q['options']]
        mc.append((_stem(q), opts, q['answer'], qid, ''))
        sol[f'm{i}'] = (_steps(q), None)
    qn = len(MC_IDS)
    for intro, parts in GROUPS:
        qn += 1
        plist = []
        for k, (pid, stem, marks, hand, hand_final) in enumerate(parts):
            q = _BANK[pid] if pid else None
            s = stem or _stem(q)
            m = marks or (_marks(q) if q else 1)
            fin = hand_final or _correct(q)
            plist.append((s, m, fin, pid or 'hand-written'))
            sol[f'{qn}{"abcdefgh"[k]}'] = (hand or _steps(q, written=True), fin)
        sa.append(dict(intro=intro, parts=plist))
    return mc, sa, sol


_MC, _SA, _SOL = _build()
PAPER = dict(code='', kind='Advanced · Assessment Task 1', sub='', minutes=55, mc=_MC, sa=_SA)
PAPERS = [PAPER]
SOLUTIONS = {'': _SOL}
