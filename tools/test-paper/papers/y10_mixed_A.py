"""Year 10 mixed-chapter test A (2026-12-02): 10 MC + 40 written parts = 50 items, 60 minutes.
Real school-exam questions from the bank (James Ruse, Sydney Girls/Tech/Boys, Canberra Grammar, Willoughby,
Fort St, Killara, Year 10 5.3 past paper): consumer arithmetic, surds, algebra, lines, quadratics, parabolas,
indices & logs, surface area & volume, trigonometry, probability, statistics, similarity, polynomials, proportion.
Wording tidied; every answer re-computed (bank key errors avoided, e.g. jrhy2008-q20)."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import re
import bankkit as B

YEAR = 'Year 10'
SLUG = 'Y10_Mixed_A'
TOPICS = ['Consumer arithmetic', 'Surds', 'Algebra: expanding, factorising, equations', 'Lines &amp; simultaneous equations',
          'Quadratic equations', 'Parabolas', 'Indices &amp; logarithms', 'Surface area &amp; volume',
          'Trigonometry: sine rule, area, bearings', 'Probability', 'Statistics', 'Similarity, polynomials &amp; proportion']
KEY_IDEAS = [
    r"<b>Compound interest/depreciation:</b> \(A=P(1\pm r)^n\); change rates year by year if they differ. Simple interest \(I=PRn\).",
    r"<b>Surds:</b> simplify with square factors; rationalise by multiplying top and bottom by the surd (or its conjugate); \((a\pm b)^2=a^2\pm2ab+b^2\).",
    r"<b>Algebra:</b> factorise: common factor, difference of squares, grouping, or the \(ac\) method; clear fractions by multiplying by the common denominator.",
    r"<b>Lines:</b> gradient \(\dfrac{y_2-y_1}{x_2-x_1}\); perpendicular gradients multiply to \(-1\); midpoint = average of coordinates.",
    r"<b>Quadratics:</b> factorise, complete the square or use \(x=\dfrac{-b\pm\sqrt{b^2-4ac}}{2a}\); \(\Delta<0\) means no real solutions.",
    r"<b>Parabolas:</b> \(y=a(x-p)(x-q)\) has intercepts \(p,q\) and axis \(x=\dfrac{p+q}{2}\); the vertex lies on the axis.",
    r"<b>Indices &amp; logs:</b> multiply: add powers; power of a power: multiply; \(a^{\frac mn}=\sqrt[n]{a^m}\); \(\log_a x-\log_a y=\log_a\dfrac xy\).",
    r"<b>Solids:</b> curved surface of a cone \(\pi rl\); sphere volume \(\dfrac43\pi r^3\); similar solids: lengths \(k\), areas \(k^2\), volumes \(k^3\).",
    r"<b>Trigonometry:</b> sine rule \(\dfrac{a}{\sin A}=\dfrac{b}{\sin B}\); area \(=\dfrac12ab\sin C\); bearings are measured clockwise from north.",
    r"<b>Probability &amp; statistics:</b> 'at least one' = 1 − 'none'; conditional probability restricts the sample space; the mean uses every value, the median and IQR resist outliers.",
]

MC_IDS = ['sghs2011-q1-8',            # consumer: depreciation
          'sth2013-q17b',            # surds
          'y10-53pp-q3a',             # factorising
          'jrhy2008-q23',             # lines
          'cgs-y10-2024-q4',          # quadratics
          'y10-53pp-q7b',             # indices
          'jrhy2008-q22',             # bearings
          'cgs-y10-2024-s1-q4',       # probability
          'sth2013-q14',              # statistics
          'jr2012-q4']                # parabola

N = None
GROUPS = [
 # consumer arithmetic
 (r"An investment of \(\$8000\) earns compound interest at \(4.5\%\) in year 1, then at \(2.75\%\) in each of the next three years.",
  [('cgs-y10-2024-s1-q9a', r"What is the value of the investment after the first year?", N, N, N),
   ('cgs-y10-2024-s1-q9b', r"What is its value after four years, to the nearest cent?", N, N, N)]),
 (N, [('sghs2011-q1-7', N, N, N, N)]),
 # surds
 (N, [('willoughby2019-s5-q4c', N, N, N, N)]),
 (N, [('y10-53pp-q13a', N, N, N, N)]),
 (N, [('y10-53pp-q13b', N, N, N, N)]),
 # algebra
 (N, [('y10-53pp-q2a', N, N, N, N)]),
 (N, [('y10-53pp-q3c', N, N, N, N)]),
 (N, [('y10-53pp-q3d', N, N, N, N)]),
 (N, [('jrhy2008-q24', N, N, N, N)]),
 # lines
 (r"Two points on the number plane are \(A(2,2)\) and \(B(1,5)\).",
  [('sbh2019-y10-eb02a', r"Find the coordinates of \(M\), the midpoint of \(AB\).", N, N, N),
   ('sbh2019-y10-eb02b', r"Find, in general form, the equation of the perpendicular bisector of \(AB\).", 3, N, N)]),
 (N, [('sth2013-q16c', N, N, N, N)]),
 # quadratics
 (N, [('wghs2015-y10-a4a', N, N, N, N)]),
 (N, [('sth2013-q17d', N, N, N, N)]),
 (N, [('fortst2023y10-b4', N, N, N, N)]),
 (N, [('wghs2015-y10-a6a', r"Without solving, describe the solutions of \(x^2-5x+12=0\).", N, N, N)]),
 # parabola
 (r"Consider the parabola \(y=-(x-3)(x+1)\).",
  [('cgs-y10-2024-s2-q13a', r"Find its \(y\)-intercept.", N, N, N),
   ('cgs-y10-2024-s2-q13b', r"Find its \(x\)-intercepts.", N, N, N),
   ('cgs-y10-2024-s2-q13c', r"Find the coordinates of its vertex.", N, N, N)]),
 # indices & logs
 (N, [('y10-53pp-q7a', N, N, N, N)]),
 (N, [('y10-53pp-q7d', N, N, N, N)]),
 (N, [('sth2013-q19f', N, N, N, N)]),
 # surface area & volume
 (N, [('sghs2011-q1-6', N, N, N, N)]),
 (N, [('sghs2011-q1-5', N, N, N, N)]),
 # trigonometry
 (N, [('jrhy2008-q17', N, N, N, N)]),
 (N, [('sth2013-q19g', N, N, N, N)]),
 (N, [('wghs2015-y10-m4b', r"In \(\triangle PQR\), \(PQ=14.2\) m, \(QR=16.1\) m and \(\angle QPR=28^\circ\). Find the size of \(\angle PQR\), correct to the nearest degree.", N,
        [r"\(QR\) (\(16.1\) m) is opposite the known angle \(\angle QPR=28^\circ\). \(PQ\) (\(14.2\) m) is opposite the unknown angle \(\angle PRQ\).",
         r"Sine rule: \(\dfrac{\sin\angle PRQ}{PQ}=\dfrac{\sin\angle QPR}{QR}\), so \(\sin\angle PRQ=\dfrac{14.2\sin28^\circ}{16.1}=0.4141\ldots\)",
         r"\(\angle PRQ=\sin^{-1}(0.4141\ldots)=24.46^\circ\). The side opposite the known angle (\(16.1\)) is longer than \(14.2\), so \(\angle PRQ\) must be acute: there is only one answer.",
         r"Angle sum of a triangle: \(\angle PQR=180^\circ-28^\circ-24.46^\circ=127.5^\circ\)."], r"\(128^\circ\)")]),
 (r"A triangle has an angle of \(100^\circ\). The side opposite that angle is \(5\) cm, and the side opposite the unknown angle \(\theta\) is \(3\) cm.",
  [('cgs-y10-2024-s2-q17a', r"Use the sine rule to find \(\theta\), correct to the nearest degree.", N, N, N),
   ('cgs-y10-2024-s2-q17b', r"Hence find the area of the triangle, correct to the nearest square centimetre.", N, N, N)]),
 # probability
 (N, [('cgs-y10-2024-s1-q5b', r"A bag contains \(10\) jellybeans: \(2\) are strawberry and \(8\) are plain. Two jellybeans are drawn one after the other without replacement. What is the probability of drawing at least one strawberry?", N, N, N)]),
 (r"A language survey of \(60\) students (French \(F\), Spanish \(S\), German \(G\)) gave these results: French only \(12\), Spanish only \(10\), German only \(16\), French and Spanish only \(6\), French and German only \(5\), Spanish and German only \(4\), and all three languages \(7\). A student is chosen at random.",
  [('cgs-y10-2024-s1-q6a', r"What is the probability that the student studies all three languages?", N, N, N),
   ('cgs-y10-2024-s1-q6b', r"Given that the student studies at least two languages, what is the probability that the student studies all three?", N, N, N)]),
 # statistics
 (N, [('sbh2019-y10-eb03a', r"The numbers \(4,\ 6,\ 12,\ 4,\ 10,\ 12,\ 3,\ x\) and \(y\) have a mean of \(7\) and a mode of \(4\). Find the values of \(x\) and \(y\), given that \(x<y\).", N, N, N)]),
 (N, [('killara2023-y10-t4a-q14d', r"Use your calculator to find the correlation coefficient of the bivariate data below, correct to \(2\) decimal places.", N, N, N)]),
 (N, [('cgs-y10-2024-q9', N, N, N, N)]),
 # similarity, polynomials, proportion
 (N, [('sghs2011-q4-1', N, N, N, N)]),
 (N, [('sghs2011-q5-1', r"A grain silo is emptied into similar, smaller silos whose dimensions are half those of the original silo. How many of the smaller silos can be filled?", N, N, N)]),
 (N, [('jrhy2008-q27', N, N, N, N)]),
 (N, [('jrhy2008-q18', N, N, N, N)]),
]
_MC, _SA, _SOL = B.build(MC_IDS, GROUPS)
# the language-survey Venn diagram belongs to the whole question, not to part (b)
for _q in _SA:
    if _q.get('intro', '') and 'language survey' in _q['intro']:
        _q['fig'] = B.figure(B.BANK['cgs-y10-2024-s1-q6b'])
        _q['parts'] = [(re.sub(r"<div class='fig'>.*?</div>", '', s, flags=re.S), m, f, src) for (s, m, f, src) in _q['parts']]
PAPER = dict(code='', kind='Comprehensive Test', sub='', minutes=60, mc=_MC, sa=_SA)
PAPERS = [PAPER]
SOLUTIONS = {'': _SOL}
