"""Year 9 Chapter 7 test B (2026-12-10): same chapter and format as A, a little harder (algebra in angle problems, polygons,
longer congruence proofs, quadrilateral properties). Newly authored; figures hand-drawn; every answer re-computed."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from y9_ch7_A import TOPICS, KEY_IDEAS
import y9_ch7_figs as F

YEAR = 'Year 9'
SLUG = 'Y9_Ch7_B'

MC = [
 (r"An angle is three times the size of its complement. What is the size of the angle?", [r"\(22.5^\circ\)", r"\(45^\circ\)", r"\(60^\circ\)", r"\(67.5^\circ\)"], 3, 'authored', ''),
 (r"Each interior angle of a regular polygon is \(150^\circ\). How many sides does the polygon have?", [r"\(10\)", r"\(12\)", r"\(14\)", r"\(15\)"], 1, 'authored', ''),
 (r"The interior angles of a polygon add up to \(1440^\circ\). How many sides does the polygon have?", [r"\(8\)", r"\(9\)", r"\(10\)", r"\(12\)"], 2, 'authored', ''),
 (r"In triangles \(ABC\) and \(DEF\), \(AB=DE\), \(BC=EF\) and \(\angle A=\angle D\). Which statement is correct?", [r"The triangles are congruent by SAS.", r"The triangles are congruent by SSS.", r"The information given is not enough to prove the triangles congruent.", r"The triangles are congruent by AAS."], 2, 'authored', ''),
 (r"Which of the following is <b>not</b> a test for congruent triangles?", [r"SSS", r"SAS", r"AAA", r"RHS"], 2, 'authored', ''),
 (r"The diagonals of a quadrilateral bisect each other at right angles, but they are not equal in length. The quadrilateral is a:", [r"parallelogram that is not a rhombus", r"rectangle", r"rhombus", r"kite that is not a rhombus"], 2, 'authored', ''),
 (r"In parallelogram \(ABCD\), \(\angle A=(2x+10)^\circ\) and \(\angle B=(3x-20)^\circ\). What is the size of \(\angle A\)?", [r"\(76^\circ\)", r"\(86^\circ\)", r"\(94^\circ\)", r"\(104^\circ\)"], 1, 'authored', ''),
 (r"A kite has two equal opposite angles of \(110^\circ\), and one of its other two angles is \(50^\circ\). What is the size of the fourth angle?", [r"\(80^\circ\)", r"\(90^\circ\)", r"\(100^\circ\)", r"\(110^\circ\)"], 1, 'authored', ''),
 (r"In triangle \(ABC\), \(AB=AC\) and the exterior angle at \(C\) is \(110^\circ\). What is the size of \(\angle BAC\)?", [r"\(40^\circ\)", r"\(55^\circ\)", r"\(70^\circ\)", r"\(110^\circ\)"], 0, 'authored', ''),
 (r"Two parallel lines are cut by a transversal. Two co-interior angles are \((3x+10)^\circ\) and \((2x+30)^\circ\). What is the value of \(x\)?", [r"\(20\)", r"\(24\)", r"\(28\)", r"\(32\)"], 2, 'authored', ''),
]
S = {}
S['m1'] = ([r"Let the angle be \(x\). Its complement is \(90-x\). So \(x=3(90-x)\).", r"\(x=270-3x\), so \(4x=270\) and \(x=67.5^\circ\)."], None)
S['m2'] = ([r"Each exterior angle is \(180^\circ-150^\circ=30^\circ\).", r"The exterior angles of any polygon add to \(360^\circ\), so \(n=\dfrac{360}{30}=12\)."], None)
S['m3'] = ([r"Angle sum \(=(n-2)\times180^\circ=1440^\circ\).", r"\(n-2=8\), so \(n=10\)."], None)
S['m4'] = ([r"The equal angle \(A=D\) is not between the equal sides: \(AB,BC\) meet at \(B\), not at \(A\).", r"That is SSA, which is not a congruence test, so the information is not enough."], None)
S['m5'] = ([r"The congruence tests are SSS, SAS, AAS and RHS.", r"AAA only shows triangles are similar (same shape) — they can be different sizes."], None)
S['m6'] = ([r"Diagonals that bisect each other make a parallelogram; perpendicular diagonals make it a rhombus.", r"A rectangle has equal diagonals and a kite's diagonals do not bisect each other."], None)
S['m7'] = ([r"In a parallelogram, \(\angle A+\angle B=180^\circ\) (co-interior angles): \((2x+10)+(3x-20)=180\).", r"\(5x-10=180\), so \(x=38\), and \(\angle A=2(38)+10=86^\circ\)."], None)
S['m8'] = ([r"Angle sum of a quadrilateral \(=360^\circ\). The three known angles are \(110^\circ\), \(110^\circ\) and \(50^\circ\).", r"Fourth angle \(=360-270\)."], None)
S['m9'] = ([r"The interior angle at \(C\) is \(180^\circ-110^\circ=70^\circ\).", r"\(AB=AC\), so \(\angle B=\angle C=70^\circ\), and \(\angle A=180-70-70=40^\circ\)."], None)
S['m10'] = ([r"Co-interior angles add to \(180^\circ\): \((3x+10)+(2x+30)=180\).", r"\(5x+40=180\), so \(x=28\)."], None)

G = []


def add(intro, parts, sols, fig=None):
    n = len(G) + 11
    G.append((intro, fig, parts))
    for k, (steps, fin) in enumerate(sols):
        S[f'{n}{"abcdefgh"[k]}'] = (steps, fin)


# ---- angles and parallel lines
add(r"\(AB\parallel CD\). The two marked angles are alternate angles.",
    [(r"Find the value of \(x\).", 2, ''), (r"Find the size of each marked angle.", 1, '')],
    [([r"Alternate angles between parallel lines are equal: \(3x+15=5x-25\).", r"\(40=2x\), so \(x=20\)."], r"\(x=20\)"),
     ([r"\(3(20)+15=75\) (check: \(5(20)-25=75\))."], r"\(75^\circ\)")], F.fig_parallel())
add(r"The side \(BC\) of triangle \(ABC\) is extended to \(D\).",
    [(r"Find the value of \(x\).", 2, ''), (r"Find the size of the exterior angle \(\angle ACD\).", 1, '')],
    [([r"The exterior angle equals the sum of the two opposite interior angles: \(5x-12=2x+48\).", r"\(3x=60\), so \(x=20\)."], r"\(x=20\)"),
     ([r"\(5(20)-12=88\)."], r"\(88^\circ\)")], F.fig_ext())
add(None, [(r"An angle is \(15^\circ\) more than twice its supplement. Find the size of the angle.", 3, '')],
    [([r"Let the angle be \(x\); its supplement is \(180-x\). Then \(x=2(180-x)+15\).", r"\(x=375-2x\), so \(3x=375\) and \(x=125\).", r"Check: the supplement is \(55^\circ\) and \(2\times55+15=125\) ✓."], r"\(125^\circ\)")])
add(r"In triangle \(ABC\), \(AB=AC\).",
    [(r"Find the value of \(x\).", 2, ''), (r"Find the size of \(\angle BAC\).", 1, '')],
    [([r"Base angles of an isosceles triangle are equal: \(3x+4=5x-16\).", r"\(20=2x\), so \(x=10\)."], r"\(x=10\)"),
     ([r"\(\angle B=\angle C=3(10)+4=34^\circ\).", r"\(\angle BAC=180-34-34=112^\circ\)."], r"\(112^\circ\)")], F.fig_iso_alg())
add(r"The angles of quadrilateral \(ABCD\) are shown.",
    [(r"Find the value of \(x\).", 2, ''), (r"Find the size of the largest angle.", 1, '')],
    [([r"The angles of a quadrilateral add to \(360^\circ\): \(x+2x+(x+40)+(2x+20)=360\).", r"\(6x+60=360\), so \(x=50\)."], r"\(x=50\)"),
     ([r"The angles are \(50^\circ,\ 100^\circ,\ 90^\circ\) and \(120^\circ\)."], r"\(120^\circ\)")], F.fig_quad_alg())
add(None, [(r"Find the sum of the interior angles of a decagon (a \(10\)-sided polygon).", 1, ''),
           (r"Find the size of each interior angle of a regular decagon.", 1, ''),
           (r"A regular polygon has exterior angles of \(18^\circ\). How many sides does it have?", 2, '')],
    [([r"\((10-2)\times180^\circ=8\times180^\circ\)."], r"\(1440^\circ\)"),
     ([r"\(1440^\circ\div10\)."], r"\(144^\circ\)"),
     ([r"The exterior angles of a polygon add to \(360^\circ\).", r"\(n=360\div18\)."], r"\(20\) sides")])
# ---- congruence
add(r"The two triangles are marked with equal sides and angles. \(DF=6.2\) cm.",
    [(r"Write down the congruence test that shows \(\triangle ABC\equiv\triangle DEF\).", 2, ''), (r"Write down the length of \(AC\), giving a reason.", 1, '')],
    [([r"\(AB=DE\) (marked), \(\angle ABC=\angle DEF=50^\circ\) and \(BC=EF=8\) cm.", r"Two sides and the <b>included</b> angle are equal: SAS."], r"SAS"),
     ([r"\(AC\) corresponds to \(DF\), and corresponding sides of congruent triangles are equal."], r"\(AC=6.2\) cm")], F.fig_sas())
add(r"Two right-angled triangles each have a hypotenuse of \(13\) cm and one other side of \(5\) cm.",
    [(r"State the congruence test that shows that the two triangles are congruent.", 1, ''), (r"Find the length of the third side of each triangle.", 2, '')],
    [([r"Right angle, hypotenuse and one other side are equal: RHS."], r"RHS"),
     ([r"Pythagoras: \(x^2+5^2=13^2\), so \(x^2=169-25=144\).", r"\(x=12\)."], r"\(12\) cm")])
add(r"In quadrilateral \(ABCD\), \(AB=DC\) and \(AD=BC\) (marked).",
    [(r"Prove that \(\triangle ABD\equiv\triangle CDB\).", 3, ''),
     (r"Hence show that \(\angle ABD=\angle CDB\).", 1, ''),
     (r"Hence explain why \(AB\parallel DC\).", 2, '')],
    [([r"In \(\triangle ABD\) and \(\triangle CDB\): \(AB=CD\) (given).", r"\(AD=CB\) (given).", r"\(BD=DB\) (common side).", r"So \(\triangle ABD\equiv\triangle CDB\) (SSS)."], r"proved (SSS)"),
     ([r"Corresponding angles of congruent triangles are equal. \(\angle ABD\) is opposite \(AD\), and \(\angle CDB\) is opposite \(CB\), where \(AD=CB\)."], r"shown"),
     ([r"\(\angle ABD\) and \(\angle CDB\) are alternate angles formed by the transversal \(BD\) with lines \(AB\) and \(DC\).", r"Alternate angles are equal, so \(AB\parallel DC\)."], r"explained")], F.fig_para_proof())
add(r"In triangle \(ABC\), \(AB=AC\), and \(D\) is the midpoint of \(BC\).",
    [(r"Prove that \(\triangle ABD\equiv\triangle ACD\).", 3, ''), (r"Hence prove that \(AD\perp BC\).", 2, '')],
    [([r"In \(\triangle ABD\) and \(\triangle ACD\): \(AB=AC\) (given).", r"\(BD=DC\) (\(D\) is the midpoint of \(BC\)).", r"\(AD=AD\) (common side).", r"So \(\triangle ABD\equiv\triangle ACD\) (SSS)."], r"proved (SSS)"),
     ([r"\(\angle ADB=\angle ADC\) (corresponding angles of congruent triangles).", r"\(\angle ADB+\angle ADC=180^\circ\) (angles on a straight line), so each is \(90^\circ\). Hence \(AD\perp BC\)."], r"proved")], F.fig_iso_mid())
add(r"Lines \(AB\) and \(CD\) intersect at \(O\), where \(OA=OB\) and \(OC=OD\) (marked).",
    [(r"Prove that \(\triangle AOC\equiv\triangle BOD\).", 3, ''), (r"Hence prove that \(AC\parallel DB\).", 2, '')],
    [([r"In \(\triangle AOC\) and \(\triangle BOD\): \(OA=OB\) (given).", r"\(\angle AOC=\angle BOD\) (vertically opposite angles).", r"\(OC=OD\) (given).", r"So \(\triangle AOC\equiv\triangle BOD\) (SAS)."], r"proved (SAS)"),
     ([r"\(\angle OAC=\angle OBD\) (corresponding angles of congruent triangles).", r"These are alternate angles on the transversal \(AB\) with lines \(AC\) and \(BD\), so \(AC\parallel BD\)."], r"proved")], F.fig_cross())
add(None, [(r"Triangle \(ABC\) has \(AB=5\) cm, \(BC=7\) cm and \(\angle A=40^\circ\). Triangle \(DEF\) has \(DE=5\) cm, \(EF=7\) cm and \(\angle D=40^\circ\). Explain why these two triangles are not necessarily congruent.", 2, '')],
    [([r"The equal angle \(A\) is not between the two equal sides \(AB\) and \(BC\) (it is opposite \(BC\)).", r"This is SSA, which is not a congruence test, so the triangles could have different shapes."], r"not enough information (SSA)")])
# ---- special quadrilaterals
add(r"\(ABCD\) is a parallelogram with \(\angle DAB=68^\circ\).",
    [(r"Find the size of \(\angle ABC\), giving a reason.", 2, ''), (r"Find the size of \(\angle BCD\), giving a reason.", 1, '')],
    [([r"\(AD\parallel BC\), so \(\angle DAB+\angle ABC=180^\circ\) (co-interior angles).", r"\(\angle ABC=180-68=112^\circ\)."], r"\(112^\circ\)"),
     ([r"Opposite angles of a parallelogram are equal, so \(\angle BCD=\angle DAB\)."], r"\(68^\circ\)")], F.fig_parallelogram())
add(r"\(ABCD\) is a rhombus with \(\angle ABC=70^\circ\). The diagonals meet at \(M\).",
    [(r"Find the size of \(\angle BAD\).", 2, ''), (r"Find the size of \(\angle BAC\).", 2, ''), (r"Find the size of \(\angle AMB\).", 1, '')],
    [([r"Adjacent angles of a parallelogram (rhombus) are co-interior: \(\angle BAD=180-70\)."], r"\(110^\circ\)"),
     ([r"The diagonals of a rhombus bisect the angles at the vertices, so \(\angle BAC=\dfrac12\angle BAD\)."], r"\(55^\circ\)"),
     ([r"The diagonals of a rhombus are perpendicular."], r"\(90^\circ\)")], F.fig_rhombus())
add(r"\(ABCD\) is a rectangle. Its diagonals meet at \(E\) and \(\angle AEB=64^\circ\).",
    [(r"Explain why \(EA=EB\).", 2, ''), (r"Find the size of \(\angle EAB\).", 2, '')],
    [([r"The diagonals of a rectangle are equal in length and bisect each other.", r"So \(EA=EB=EC=ED\)."], r"explained"),
     ([r"\(\triangle EAB\) is isosceles (\(EA=EB\)), so \(\angle EAB=\angle EBA\).", r"\(\angle EAB=\dfrac{180-64}{2}\)."], r"\(58^\circ\)")], F.fig_rect())
add(r"\(ABCD\) is a kite with \(AB=AD\) and \(CB=CD\). \(\angle A=80^\circ\) and \(\angle B=\angle D=110^\circ\).",
    [(r"Find the size of \(\angle C\).", 2, '')],
    [([r"Angles in a quadrilateral add to \(360^\circ\).", r"\(\angle C=360-80-110-110=60^\circ\)."], r"\(60^\circ\)")], F.fig_kite())
add(None, [(r"Write <i>always</i>, <i>sometimes</i> or <i>never</i> for each statement: A square is a rhombus.", 1, ''),
           (r"A rectangle is a square.", 1, ''),
           (r"A parallelogram has equal diagonals.", 1, ''),
           (r"The diagonals of a rhombus are perpendicular.", 1, '')],
    [([r"A square has four equal sides, so it is a rhombus with right angles."], r"always"),
     ([r"A rectangle is a square only when all four sides are equal."], r"sometimes"),
     ([r"Only some parallelograms (rectangles and squares) have equal diagonals."], r"sometimes"),
     ([r"This is a property of every rhombus."], r"always")])
add(r"\(ABCD\) is an isosceles trapezium with \(AB\parallel DC\), \(AD=BC\) and \(\angle DAB=110^\circ\).",
    [(r"Find the size of \(\angle ADC\), giving a reason.", 2, ''), (r"Find the size of \(\angle BCD\).", 1, '')],
    [([r"\(AB\parallel DC\), so \(\angle DAB+\angle ADC=180^\circ\) (co-interior angles).", r"\(\angle ADC=180-110=70^\circ\)."], r"\(70^\circ\)"),
     ([r"The base angles of an isosceles trapezium are equal: \(\angle BCD=\angle ADC\)."], r"\(70^\circ\)")], F.fig_trapezium())
add(r"In parallelogram \(ABCD\), \(AB=(3x-2)\) cm and \(DC=(x+10)\) cm.",
    [(r"Find the value of \(x\).", 2, ''), (r"Find the length of \(AB\).", 1, '')],
    [([r"Opposite sides of a parallelogram are equal: \(3x-2=x+10\).", r"\(2x=12\), so \(x=6\)."], r"\(x=6\)"),
     ([r"\(AB=3(6)-2\)."], r"\(16\) cm")])

SA = []
for n, (intro, fig, ps) in enumerate(G, 11):
    d = dict(intro=intro, parts=[(s, m, S[f'{n}{"abcdefgh"[k]}'][1], 'authored') for k, (s, m, _f) in enumerate(ps)])
    if fig:
        d['fig'] = fig
    SA.append(d)
PAPER = dict(code='', kind='Chapter 7 · Congruence &amp; Quadrilaterals', sub='', minutes=60, mc=MC, sa=SA)
PAPERS = [PAPER]
SOLUTIONS = {'': S}
