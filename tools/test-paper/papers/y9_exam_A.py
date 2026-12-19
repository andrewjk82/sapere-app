"""Year 9 exam-level test A (2026-12-19): harder, real past-exam standard. 10 MC + 40 written parts = 50 items, 60 min.
Every question is a Year 9 school-exam question from the bank (Willoughby, Killara, NSBHS, Sydney Girls, Baulkham Hills,
WGHS, Form 3 HY ...), answers re-computed by hand. Items used in earlier Y9 papers are avoided."""
import os, sys, re
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import bankkit as B

YEAR = 'Year 9'
SLUG = 'Y9_Exam_A'
TOPICS = ['Algebra &amp; expansion', 'Surds', 'Factorising &amp; algebraic fractions', 'Equations, inequalities &amp; formulas',
          'Index laws', 'Consumer arithmetic', 'Coordinate geometry', 'Trigonometry &amp; bearings', 'Simultaneous equations',
          'Surface area &amp; volume', 'Quadratic equations', 'Similar triangles']
KEY_IDEAS = [
    r"<b>Surds:</b> simplify by taking out square factors (\(\sqrt{75}=5\sqrt3\)); rationalise \(\dfrac{1}{a+\sqrt b}\) by multiplying top and bottom by the conjugate \(a-\sqrt b\).",
    r"<b>Factorising:</b> common factor first, then difference of squares, grouping in pairs, or the cross method for \(ax^2+bx+c\). Algebraic fractions: factorise everything, then cancel.",
    r"<b>Inequalities:</b> multiplying or dividing by a negative number reverses the sign.",
    r"<b>Index laws:</b> \(a^m a^n=a^{m+n}\), \((a^m)^n=a^{mn}\), \(a^{\frac{1}{n}}=\sqrt[n]{a}\). For equations, write both sides with the same base and equate the powers.",
    r"<b>Compound interest / depreciation:</b> \(A=P(1+r)^n\), \(A=P(1-r)^n\), with \(r\) as a decimal.",
    r"<b>Coordinate geometry:</b> midpoint \(\left(\dfrac{x_1+x_2}{2},\dfrac{y_1+y_2}{2}\right)\), gradient \(\dfrac{y_2-y_1}{x_2-x_1}\), distance \(\sqrt{(x_2-x_1)^2+(y_2-y_1)^2}\); perpendicular gradients multiply to \(-1\).",
    r"<b>Trigonometry:</b> SOH CAH TOA; angle of depression from the top equals angle of elevation from the bottom; bearings are measured clockwise from north.",
    r"<b>Quadratics:</b> make one side zero, factorise, set each factor to zero; or complete the square by adding \(\left(\dfrac{b}{2}\right)^2\).",
    r"<b>Similar triangles:</b> matching angles are equal, so matching sides are in the same ratio.",
]

MC_IDS = ['y9-willoughby-17-y-pa-q5e', 'killara2022-y9-t4a-q13b', 'y9-2023-t4b-q27', 'killara2022-y9-t4a-q27',
          'y9-killara-24-t4-pc-t2q4', 'nsbhs2018-y9-q4d', 'sg2022-q8b', 'willoughby2019-s2-q4', 'mrcroker-q2',
          'y9-willoughby-17-y-pc-q6']

N = None
FIG = lambda i: '§FIG:' + i + '§'
KATE = ("Kate cycles two different bush tracks while training for a cross-country mountain bike race. She averages "
        r"\(24\) km/h on the first track and \(20\) km/h on the second track, taking a total of \(2\) hours \(45\) minutes. "
        r"The second track is \(4\) km longer than double the length of the first track.")
GROUPS = [
 # --- algebra & surds
 (N, [('willoughby2019-s3-q1e', N, 2, N, N)]),
 (N, [('y9-killara-24-t4-pc-t2q7', r"Find the values of \(A\), \(B\) and \(C\) if \(y^2-6x+16y+94=(y+C)^2-B(x+A)\).", 3, N, N)]),
 (N, [('y9-willoughby-17-y-pa-q4b', N, 2, N, N)]),
 (N, [('y9-willoughby-17-y-pa-q5c', N, 2, N, N)]),
 (N, [('nsbhs2018-y9-q3b', N, 2, N, N)]),
 (N, [('killara2022-y9-t4a-q25', N, 3, N, N)]),
 # --- factorising & algebraic fractions
 (N, [('willoughby2019-s3-fe', N, 2, N, N)]),
 (N, [('nsbhs2018-y9-q2bii', N, 2, N, N)]),
 (N, [('y9-willoughby-17-y-pb-q2b', r"Factorise fully: \(27x^2-54x+15\)", 2, N, N)]),
 (N, [('sg2022-q7c', N, 3, N, N)]),
 (N, [('yr9t3-2023-alg-q3ii', N, 3, N, N)]),
 (N, [('y9-willoughby-19-t3q7c', N, 3, N, N)]),
 # --- equations, inequalities, formulas
 (N, [('nsbhs2018-y9-q4a', N, 2, N, N)]),
 (N, [('willoughby2019-s3-q5', N, 2, N, N)]),
 (N, [('form3hy2022-q7d', N, 3, N, N)]),
 (KATE, [('yr9t3-2023-alg-q5i', r"Let the first track be \(x\) km long. Write an equation in \(x\) and solve it.", 3, N, r"\(\dfrac{x}{24}+\dfrac{2x+4}{20}=2.75\), \(x=18\)"),
         ('yr9t3-2023-alg-q5ii', "Find the length of each track and the time Kate takes to ride each one.", 2, N, N)]),
 # --- indices
 (N, [('yr9t3-2023-si-q1vi', N, 2, N, N)]),
 (N, [('nsbhs2018-y9-q3e', N, 2, N, N)]),
 (N, [('y9-willoughby-17-y-pb-q6a', N, 2, N, N)]),
 # --- consumer arithmetic
 (N, [('wghs-y9-2016-t3-fin-q2', N, 2, N, "&#36;8300")]),
 (N, [('y9-2023-t4b-q25', N, 2, N, N)]),
 (N, [('sg2022-q6d', N, 3, N, N)]),
 # --- coordinate geometry
 (r"The points \(E(-5,\,3)\) and \(F(4,\,-1)\) are plotted on the number plane.",
  [('y9-willoughby-17-y-pb-q8a', r"Find the midpoint of \(EF\).", 1, N, N),
   ('y9-willoughby-17-y-pb-q8b', r"Find the gradient of \(EF\).", 1, N, N),
   ('y9-willoughby-17-y-pb-q8c', r"Find the exact length of \(EF\).", 2, N, N),
   ('y9-willoughby-17-y-pb-q8f', r"Find the equation of the line that is perpendicular to \(EF\) and passes through the midpoint of \(EF\). Give your answer in general form.", 3, N, N)]),
 # --- trigonometry
 (N, [('bhs-y9-2023-t4a-q27', N, 3, N, N)]),
 (N, [('mrcroker-q4', N, 3, N, N)]),
 (N, [('killara2023-y9-t4a-q28', r"A light plane takes off flying due north, then turns and flies due west. The plane is then on a bearing of \(340^\circ\) from its starting point, at a direct distance of \(16\) km. Find the distance the plane flew due north, correct to the nearest kilometre.", 2, N, N)]),
 # --- simultaneous equations
 (N, [('nsbhs2018-y9-q4e', N, 2, N, N)]),
 # --- prism
 (FIG('y9-willoughby-17-y-pc-q7b') + r"A prism has two L-shaped ends and rectangular faces. Each L-shaped end has a total width of \(2k\), a total height of \(2k\), a top width of \(k\) and a right-hand vertical height of \(k\). The length of the prism is \(5k\).",
  [('y9-willoughby-17-y-pc-q7a', r"Show that the surface area of the prism is \(46k^2\).", 2, N, r"\(46k^2\)"),
   ('y9-willoughby-17-y-pc-q7b', r"The surface area of the prism is \(414\text{ m}^2\). Find the value of \(k\).", 2, N, N),
   ('y9-willoughby-17-y-pc-q7c', r"Find the volume of the prism when \(k=3\).", 2, N, N)]),
 # --- quadratics
 (N, [('y9-killara-24-t4-pc-t2q3c', N, 3, N, N)]),
 (N, [('y9-killara-24-t4-pc-t2q8', N, 3, N, N)]),
 (N, [('y9-killara-24-t4-pc-t2q6', N, 3, N, N)]),
 (N, [('y9-killara-24-t4-pb2-q6', N, 2, N, N)]),
 # --- similar triangles
 (N, [('form3hy2022-q3eii', r"The diagram shows \(\triangle ABC\) and \(\triangle DEF\), where \(\angle ABC=\angle DEF\), \(AB=15\text{ cm}\), \(BC=18\text{ cm}\), \(DE=5\text{ cm}\), \(EF=6\text{ cm}\) and \(FD=10\text{ cm}\). Find the length of \(CA\), giving a reason.", 2, N, r"\(30\text{ cm}\) (\(\triangle ABC\sim\triangle DEF\), SAS, ratio \(3\))")]),
 (N, [('form3hy2022-q7cii', r"The diagram shows \(\triangle ABE\) and \(\triangle ACD\), where \(\angle BAE=\theta\), \(\angle ABE=110^\circ-\theta\) and \(\angle ACD=70^\circ\). Find the length of \(AE\), given that \(AD=7\text{ cm}\), \(AB=3\text{ cm}\) and \(AC=5\text{ cm}\).", 3, N, r"\(\dfrac{15}{7}\text{ cm}\)")]),
]
_MC, _SA, _SOL = B.build(MC_IDS, GROUPS)
for _q in _SA:
    m = re.match(r'§FIG:(.+?)§(.*)', _q.get('intro') or '', flags=re.S)
    if m:
        _q['fig'] = B.figure(B.BANK[m.group(1)]) or re.search(r'<svg.*?</svg>', B.stem(B.BANK[m.group(1)]), flags=re.S).group(0)
        _q['intro'] = m.group(2)
        _q['parts'] = [(re.sub(r"<div class='fig'>.*?</div>", '', s, flags=re.S), mk, f, src) for (s, mk, f, src) in _q['parts']]
PAPER = dict(code='', kind='Exam-level Test', sub='', minutes=60, mc=_MC, sa=_SA)
PAPERS = [PAPER]
SOLUTIONS = {'': _SOL}
