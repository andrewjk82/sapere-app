"""Year 9 Chapter 7 test A (2026-12-10): Congruence and special quadrilaterals (angles, parallel lines, triangles,
polygons, congruent triangles, parallelograms). 10 MC + 40 written parts = 50 items, 60 minutes.
All questions are Chapter 7 bank questions (ICE-EM exercises + school-exam items), answers re-checked against the figures."""
import os, sys, re
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import bankkit as B

YEAR = 'Year 9'
SLUG = 'Y9_Ch7_A'
TOPICS = ['Angle types, complementary &amp; supplementary', 'Angles at a point and on a line', 'Parallel lines and transversals',
          'Angle sum of triangles &amp; quadrilaterals', 'Isosceles &amp; equilateral triangles', 'Polygons',
          'Congruence tests', 'Proofs with congruent triangles', 'Special quadrilaterals']
KEY_IDEAS = [
    r"<b>Angle facts:</b> angles at a point add to \(360^\circ\); on a straight line \(180^\circ\); vertically opposite angles are equal; complementary \(=90^\circ\), supplementary \(=180^\circ\).",
    r"<b>Parallel lines:</b> corresponding and alternate angles are equal; co-interior angles add to \(180^\circ\). Always say which fact you used.",
    r"<b>Triangles:</b> angles add to \(180^\circ\); an exterior angle equals the sum of the two opposite interior angles; base angles of an isosceles triangle are equal; an equilateral triangle has three \(60^\circ\) angles.",
    r"<b>Polygons:</b> angle sum \(=(n-2)\times180^\circ\); quadrilateral \(360^\circ\); a regular polygon has all angles and sides equal.",
    r"<b>Congruence tests:</b> SSS, SAS (the angle is <i>between</i> the two sides), AAS, RHS (right angle, hypotenuse, one other side). AAA and SSA do <u>not</u> prove congruence.",
    r"<b>Proofs:</b> write the three matching facts with a reason for each, state the test, then conclude \(\triangle ABC\equiv\triangle PQR\) (vertices in matching order).",
    r"<b>Quadrilaterals:</b> a parallelogram has opposite sides parallel and equal, opposite angles equal, diagonals bisecting each other; a kite has two pairs of adjacent equal sides.",
]

MC_IDS = ['y9-7a-q1ai', 'y9-7a-q1bii', 'y9-7a-q1cii', 'y9-7a-q2a', 'y9-7a-q3a', 'y9-7a-q5a', 'y9-7a-q6a-alpha',
          'y9-killara-24-t4-pc-t1q1', 'sg2022-q7e', 'sg2022-q8d']

N = None
FIG = lambda i: '§FIG:' + i + '§'
GROUPS = [
 # --- angle basics
 (N, [('y9-7a-q1aii', N, N, N, N)]),
 (N, [('y9-7a-q1avi', N, N, N, N)]),
 (N, [('y9-7a-q1bi', N, N, N, N)]),
 (N, [('y9-7a-q1ci', N, N, N, N)]),
 # --- angles at a point / straight line / vertically opposite
 (N, [('y9-7a-q2c', N, N, N, N)]),
 (N, [('y9-7a-q2f', N, N, N, N)]),
 (N, [('y9-7a-q2e', N, N, N, N)]),
 (N, [('y9-7a-q2d', N, N, N, N)]),
 (FIG('y9-7a-q2b-alpha') + "The two lines intersect as shown.",
  [('y9-7a-q2b-alpha', r"Find \(\alpha\), giving reasons.", N, N, N), ('y9-7a-q2b-beta', r"Find \(\beta\), giving reasons.", N, N, N)]),
 # --- parallel lines
 (FIG('y9-7a-q3b-beta') + "The figure shows two pairs of parallel lines.",
  [('y9-7a-q3b-beta', r"Find \(\beta\), giving reasons.", N, N, N), ('y9-7a-q3b-gamma', r"Find \(\gamma\), giving reasons.", N, N, N)]),
 (FIG('y9-7a-q3c-alpha') + "The marked lines are parallel.",
  [('y9-7a-q3c-alpha', r"Find \(\alpha\), giving reasons.", N, N, N), ('y9-7a-q3c-beta', r"Find \(\beta\), giving reasons.", N, N, N)]),
 (N, [('y9-7a-q3e', N, N, N, N)]),
 (N, [('y9-7a-q3f', N, N, N, N)]),
 (N, [('y9-7a-q7a', N, N, N, N)]),
 (N, [('y9-7a-q8b', N, N, N, N)]),
 (N, [('y9-7a-8e', N, N, N, N)]),
 # --- triangles and quadrilaterals
 (N, [('y9-7a-q5b', N, N, N, N)]),
 (N, [('y9-7a-q5c', N, N, N, N)]),
 (N, [('y9-7a-q5e', N, N, N, N)]),
 (N, [('y9-7a-q5f', N, N, N, N)]),
 (FIG('y9-7a-q5d-alpha') + "Two triangles share a side.",
  [('y9-7a-q5d-alpha', r"Find \(\alpha\), giving reasons.", N, N, N), ('y9-7a-q5d-beta', r"Find \(\beta\), giving reasons.", N, N, N)]),
 # --- isosceles & equilateral
 (N, [('y9-7a-q6a-beta', N, N, N, N)]),
 (N, [('y9-7a-6b', N, N, N, N)]),
 (N, [('y9-7a-6c', N, N, N, N)]),
 (N, [('y9-7a-q6e-x', N, N, N, N)]),
 # --- parallelogram angles, polygons
 (FIG('y9-7a-q3d-alpha') + "The figure shows a parallelogram.",
  [('y9-7a-q3d-alpha', r"Find \(\alpha\), giving reasons.", N, N, N), ('y9-7a-q3d-beta', r"Find \(\beta\), giving reasons.", N, N, N), ('y9-7a-q3d-gamma', r"Find \(\gamma\), giving reasons.", N, N, N)]),
 (N, [('nsbhs2018-y9-q7a', N, N, N, N)]),
 (N, [('nsb-y9-2019-t4-q5d', N, N, N, N)]),
 (N, [('killara2022-y9-4b-q18', N, N, N, N)]),
 # --- congruence
 (N, [('y9-killara-24-t4-pc-t1q2', r"In the diagram, \(O\) is the centre of both circles. To prove that \(\Delta XOY\equiv\Delta VOW\), state the congruence test that is used and the reason that the two angles at \(O\) are equal.", N, N, r"SAS; \(\angle XOY=\angle VOW\) (vertically opposite angles)")]),
 (N, [('nsb-y9-2019-t4-q5e', N, 4, N, r"proved (RHS)")]),
 (N, [('killara2022-y9-4b-q13', r"In the diagram, \(\angle ABD=\angle DBC=90^\circ\) and \(AB=BC\). Prove that \(\triangle ABD\equiv\triangle CBD\).", 3, N, r"proved (SAS)")]),
 (N, [('form3hy2022-q4a', N, 3, N, r"proved (AAS)")]),
 (N, [('sg2022-q7d', N, 4, N, r"proved")]),
]
_MC, _SA, _SOL = B.build(MC_IDS, GROUPS)
# '§FIG:<id>§' marks a group whose figure belongs to the whole question
for _q in _SA:
    m = re.match(r'§FIG:(.+?)§(.*)', _q.get('intro') or '', flags=re.S)
    if m:
        _q['fig'] = B.figure(B.BANK[m.group(1)]) or re.search(r'<svg.*?</svg>', B.stem(B.BANK[m.group(1)]), flags=re.S).group(0)
        _q['intro'] = m.group(2)
        _q['parts'] = [(re.sub(r"<div class='fig'>.*?</div>", '', s, flags=re.S), mk, f, src) for (s, mk, f, src) in _q['parts']]
PAPER = dict(code='', kind='Chapter 7 · Congruence &amp; Quadrilaterals', sub='', minutes=60, mc=_MC, sa=_SA)
PAPERS = [PAPER]
SOLUTIONS = {'': _SOL}
