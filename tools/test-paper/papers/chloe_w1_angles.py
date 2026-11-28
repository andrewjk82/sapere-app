"""Chloe Sia Kim — 4-week practice plan, Week 1: Angles, parallel lines & triangles (Y7 Ch6/Ch13 content only).
Test A = bank-based (values/wording from the question bank, ids given), Test B = harder, newly authored."""
from figs import *
from figs_geom import *

YEAR = 'Year 7–8 · Week 1'
SLUG = 'Chloe_W1_Angles'
TOPICS = ['Angle pairs &amp; straight lines', 'Angle sum of a triangle', 'Exterior angle of a triangle',
          'Isosceles &amp; equilateral triangles', 'Angles in quadrilaterals', 'Parallel lines (alternate, corresponding, co-interior)',
          'Proving lines are parallel', 'Angle problems with algebra', 'Giving reasons']

F = lambda s: "<div class='fig'>" + s + "</div>"

# ---------------- figures ----------------
_k, _ox, _oy = 120, 60, 165
_q = dict(A=(0, 0), B=(0.5, 0.866), C=(1.866, 0.5), D=(1, 0))
QUAD_A = quad({n: (_ox + _k * x, _oy - _k * y) for n, (x, y) in _q.items()},
              None, ticks=[('A', 'B'), ('A', 'D'), ('D', 'C')],
              angles=[('A', '60°', 'D', 'B'), ('D', '150°', 'A', 'C')], w=330, h=205)

T_80_60 = tri({'A': (40, 165), 'B': (250, 165), 'C': (130, 30)}, vlabels={'A': 'A', 'B': 'B', 'C': 'C'},
              angles=[('A', '80°'), ('B', '60°'), ('C', 'n°')], w=300, h=205, note='NOT TO SCALE')
T_60_50 = tri({'A': (40, 165), 'B': (250, 165), 'C': (150, 30)}, vlabels={'A': 'A', 'B': 'B', 'C': 'C'},
              angles=[('A', '60°'), ('B', '50°'), ('C', 'γ')], w=300, h=205, note='NOT TO SCALE')
T_RIGHT_35 = tri({'C': (50, 40), 'U': (50, 165), 'T': (270, 165)}, right='U', vlabels={'C': 'C', 'U': 'U', 'T': 'T'},
                 angles=[('T', '35°'), ('C', 'γ')], w=320, h=205, note='NOT TO SCALE')
T_ISO_93 = tri({'A': (150, 35), 'B': (50, 170), 'C': (250, 170)}, vlabels={'A': 'A', 'B': 'B', 'C': 'C'},
               angles=[('A', '93°')], w=300, h=210, note='NOT TO SCALE')

# Test A figures
A_EXT_70 = ext_tri(27, 43, '', labs={'A': '43°', 'B': 'θ', 'ext': '70°'})
A_EXT_140 = ext_tri(60, 80, '', labs={'A': '80°', 'B': 'x°', 'ext': '140°'})
A_EXT_112 = ext_tri(47, 65, '', labs={'A': '65°', 'B': 'θ', 'ext': '112°'})
A_EXT_128 = ext_tri(52, 76, '', labs={'ext': '128°'})
A_PAR_40 = parallel_fig(40, [('P', 'DR', '140°'), ('Q', 'RU', 'a')])
A_PAR_65 = parallel_fig(65, [('P', 'LD', '65°'), ('Q', 'RU', 'α')])
A_PAR_70 = parallel_fig(70, [('P', 'LD', '70°'), ('Q', 'RU', 'x°')])
A_PAR_55 = parallel_fig(55, [('P', 'DR', '125°'), ('Q', 'RU', 'y°')])
A_PAR_48 = parallel_fig(48, [('P', 'RU', '48°'), ('Q', 'RU', 'a°'), ('Q', 'UL', 'b°')])
A_PAR_58 = parallel_fig(58, [('P', 'RU', '58°'), ('P', 'UL', 'a°'), ('P', 'LD', 'b°'), ('Q', 'UL', 'c°'), ('Q', 'LD', 'd°')], w=380, h=235)

# Test B figures
B_EXT_ALG = ext_tri(25, 55, '', labs={'A': '(2x+5)°', 'B': 'x°', 'ext': '80°'}, w=360)
B_PAR_CO = parallel_fig(62, [('P', 'DR', '(3x+10)°'), ('Q', 'RU', '(2x−10)°')], w=380)
B_PAR_ALT = parallel_fig(65, [('P', 'LD', '(3y−10)°'), ('Q', 'RU', '(y+40)°')], w=380)
B_PAR_CO2 = parallel_fig(100, [('P', 'DR', '(x+30)°'), ('Q', 'RU', '(2x)°')], w=380)
B_EXT_125 = ext_tri(55, 70, '', labs={'ext': '125°'})
B_PAR_74 = parallel_fig(74, [('P', 'RU', '74°'), ('Q', 'RU', '(2x+12)°')])
B_PAR_116 = parallel_fig(64, [('P', 'DR', '116°'), ('P', 'RU', 'a°'), ('P', 'LD', 'b°'), ('Q', 'DR', 'c°'), ('Q', 'LD', 'd°')], w=380, h=235)
B_RIGHT = tri({'P': (50, 40), 'Q': (50, 165), 'R': (270, 165)}, right='Q', vlabels={'P': 'P', 'Q': 'Q', 'R': 'R'},
              angles=[('P', '2y°'), ('R', '(y+15)°')], w=320, h=205, note='NOT TO SCALE')
B_QUAD = quad({'A': (50, 150), 'B': (85, 45), 'C': (265, 60), 'D': (245, 160)}, None,
              angles=[('A', 'x°', 'D', 'B'), ('B', '(x+30)°', 'A', 'C'), ('C', '2x°', 'B', 'D'), ('D', '(x+10)°', 'C', 'A')], w=330, h=205)

PAPER_A = dict(
    code='A',
    title='Year 7–8 Mathematics — Week 1 Practice Test A',
    sub='Angles, parallel lines &amp; triangles · questions from the question bank',
    mc=[
        (r"Which of the following words is used to describe angles that sum to \(180^\circ\)?",
         ["Supplementary", "Complementary", "Revolution", "Reflex"], 0, 'khs22-y7-t4a-q9',
         r"Angles that add to \(180^\circ\) are supplementary (complementary angles add to \(90^\circ\))."),
        (r"Which of the following does <b>not</b> equal \(180^\circ\)?",
         ["The angle sum of a square", "The angle sum of a triangle", "Supplementary angles", "Co-interior angles on parallel lines"], 0,
         'y7-t3-2018-p2-q2-mc', r"The angles of a square add to \(360^\circ\)."),
        (r"A triangle has angles \(40^\circ\), \(60^\circ\) and \(a^\circ\). Find \(a\).",
         [r"\(70\)", r"\(90\)", r"\(100\)", r"\(80\)"], 3, 'sgi-y7-2017-q5b-i', r"\(a=180-40-60=80\)"),
        (r"Which of the following is a property of an equilateral triangle?",
         ["Three equal angles", "Only two equal sides", "Only two equal angles", "One obtuse angle"], 0, 'y7-t3-2018-p2-q1-mc',
         r"All three sides and all three angles (each \(60^\circ\)) are equal."),
        (r"In triangle \(ABC\), angle \(B\) is obtuse. What type of angle must angle \(A\) be?",
         [r"Acute (less than \(90^\circ\))", r"Right (exactly \(90^\circ\))", r"Obtuse (more than \(90^\circ\))", r"Reflex (more than \(180^\circ\))"], 0,
         'y7-geo-q9-ii', r"\(B>90^\circ\), so \(A+C<90^\circ\); \(A\) must be acute."),
        (r"Find the value of \(\gamma\) in the triangle shown." + F(T_60_50),
         [r"\(80^\circ\)", r"\(70^\circ\)", r"\(75^\circ\)", r"\(60^\circ\)"], 1, '1qUhdXIleA7XqR0oNcCO', r"\(\gamma=180-60-50=70^\circ\)"),
        (r"Use the exterior angle of the triangle to find \(\theta\)." + F(A_EXT_70),
         [r"\(37^\circ\)", r"\(30^\circ\)", r"\(27^\circ\)", r"\(17^\circ\)"], 2, 'J9Ca3QPzztiZ53S7QBN9',
         r"Exterior angle \(=\) sum of the two opposite interior angles: \(70=43+\theta\), so \(\theta=27^\circ\)."),
        (r"Find the value of \(\gamma\) in the right-angled triangle shown." + F(T_RIGHT_35),
         [r"\(45^\circ\)", r"\(50^\circ\)", r"\(65^\circ\)", r"\(55^\circ\)"], 3, 'KMCZri6J3npUYbGlprIF', r"\(\gamma=90-35=55^\circ\)"),
        (r"The two horizontal lines are parallel. Find the value of \(a\)." + F(A_PAR_40),
         [r"\(a=40\)", r"\(a=50\)", r"\(a=140\)", r"\(a=220\)"], 0, 'khs22-y7-t4a-q16a',
         r"Co-interior angles add to \(180^\circ\): \(a=180-140=40\)."),
        (r"The two horizontal lines are parallel. Find the value of \(\alpha\)." + F(A_PAR_65),
         [r"\(75^\circ\)", r"\(55^\circ\)", r"\(65^\circ\)", r"\(115^\circ\)"], 2, 'sr91hfAtmzxGHeFk52S1',
         r"Alternate angles between parallel lines are equal: \(\alpha=65^\circ\)."),
    ],
    sa=[
        dict(intro='Find the value of the pronumeral in each part.', parts=[
            (r"Find \(n\)." + F(T_80_60), 1, r"\(n=180-80-60=40\)", 'y7-t3-2018-p2-q4i'),
            (r"Find \(x\)." + F(A_EXT_140), 1, r"Exterior angle \(=\) sum of opposite interior angles: \(140=80+x\), so \(x=60\)", 'y7-t3-2018-p2-q4iv'),
            (r"On a straight line, angle \(e^\circ\) is next to an angle of \(120^\circ\). Find \(e\).", 1, r"\(e=180-120=60\)", 'sgi-y7-2013-t3-geo-q4-iii'),
        ]),
        dict(intro='In each diagram the two horizontal lines are parallel. Find the value of the pronumeral and give the reason.', parts=[
            (r"Find \(x\)." + F(A_PAR_70), 2, r"\(x=70\) (alternate angles, parallel lines)", 'sgi-y7-2013-t3-geo-q4 (values changed)'),
            (r"Find \(y\)." + F(A_PAR_55), 2, r"\(y=180-125=55\) (co-interior angles add to \(180^\circ\))", 'khs22-y7-t4a-q16 (values changed)'),
        ]),
        dict(intro=r'The two horizontal lines are parallel. The angle \(48^\circ\) is marked.', fig=A_PAR_48, parts=[
            (r"Find \(a\) and give the reason.", 2, r"\(a=48\) (corresponding angles, parallel lines)", 'khs22-y7-t4a-q16c (values changed)'),
            (r"Find \(b\) and give the reason.", 2, r"\(b=180-48=132\) (angles on a straight line add to \(180^\circ\))", 'new (bank style)'),
        ]),
        dict(intro=r"Triangle \(ABC\) is isosceles with \(AB=AC\). The angle at \(A\) is \(93^\circ\)." + F(T_ISO_93), parts=[
            (r"Find the size of angle \(ABC\).", 2, r"\(\dfrac{180-93}{2}=43.5^\circ\)", 'yr7-geometry-revision-19939'),
            (r"Explain why angle \(ABC\) equals angle \(ACB\).", 1, r"The base angles of an isosceles triangle are equal.", 'new (bank style)'),
        ]),
        dict(intro=r"In quadrilateral \(ABCD\), \(AB=AD=DC\), \(\angle BAD=60^\circ\) and \(\angle ADC=150^\circ\)." + F(QUAD_A), parts=[
            (r"Explain why triangle \(ABD\) is equilateral.", 2,
             r"\(AB=AD\), so \(\angle ABD=\angle ADB\) (base angles); \(180-60=120\), so each is \(60^\circ\). All three angles are \(60^\circ\), so it is equilateral.", 'sgi-y7-2017-q10a'),
            (r"Find angle \(BDC\).", 1, r"\(\angle BDC=150-60=90^\circ\)", 'sgi-y7-2017-q10a'),
            (r"Find angle \(ABC\).", 2,
             r"\(DB=AB=DC\), so triangle \(BDC\) is isosceles with a \(90^\circ\) angle at \(D\); \(\angle DBC=45^\circ\). \(\angle ABC=60+45=105^\circ\)", 'sgi-y7-2017-q10a'),
        ]),
        dict(intro='Use the angle sum of a triangle to answer each part.', parts=[
            (r"The angles of a triangle are \(x^\circ\), \(2x^\circ\) and \(3x^\circ\). Find the size of the largest angle.", 2,
             r"\(6x=180\Rightarrow x=30\); largest \(=3\times30=90^\circ\)", 'new (bank style)'),
            (r"The angles of a triangle are \((2x+10)^\circ\), \((x+20)^\circ\) and \((3x-30)^\circ\). Find \(x\) and the size of the smallest angle.", 3,
             r"\(6x=180\Rightarrow x=30\); angles \(70^\circ,50^\circ,60^\circ\); smallest \(=50^\circ\)", 'new (bank style)'),
        ]),
        dict(intro=r'Are the lines \(AB\) and \(CD\) parallel? Give a reason for each answer.', parts=[
            (r"A transversal crosses \(AB\) and \(CD\). The co-interior angles are \(123^\circ\) and \(60^\circ\).", 2,
             r"\(123+60=183\neq180\), so the lines are <b>not</b> parallel", 'sgi-y7-2013-t3-geo-q5'),
            (r"A transversal crosses \(AB\) and \(CD\). The co-interior angles are \(105^\circ\) and \(75^\circ\).", 2,
             r"\(105+75=180\), so the lines <b>are</b> parallel (co-interior angles add to \(180^\circ\))", 'khs22-y7-t4a-q18 (values changed)'),
        ]),
        dict(intro='', parts=[
            (r"Find \(\theta\) and give a reason." + F(A_EXT_112), 2, r"\(112=65+\theta\Rightarrow\theta=47^\circ\) (exterior angle of a triangle)", 'new (bank style)'),
            (r"Find the size of angle \(ACB\).", 1, r"\(180-112=68^\circ\) (angles on a straight line)", 'new (bank style)'),
        ]),
        dict(intro=r"The two horizontal lines are parallel. The angle \(58^\circ\) is marked. Find each of \(a\), \(b\), \(c\) and \(d\)." + F(A_PAR_58), parts=[
            (r"\(a\)", 1, r"\(a=122\) (straight line: \(180-58\))", 'new (bank style)'),
            (r"\(b\)", 1, r"\(b=58\) (vertically opposite angles)", 'new (bank style)'),
            (r"\(c\)", 1, r"\(c=122\) (corresponding to \(a\))", 'new (bank style)'),
            (r"\(d\)", 1, r"\(d=58\) (corresponding to \(b\))", 'new (bank style)'),
        ]),
        dict(intro=r"In triangle \(ABC\), \(AB=AC\). The side \(BC\) is extended to \(D\) and the exterior angle \(ACD\) is \(128^\circ\)." + F(A_EXT_128), parts=[
            (r"Find angle \(ACB\).", 1, r"\(180-128=52^\circ\)", 'new (bank style)'),
            (r"Find angle \(ABC\), giving a reason.", 1, r"\(52^\circ\) (base angles of an isosceles triangle)", 'new (bank style)'),
            (r"Find angle \(BAC\).", 1, r"\(180-52-52=76^\circ\)", 'new (bank style)'),
        ]),
        dict(intro='', parts=[
            (r"Two angles of a triangle are complementary. What is the size of the third angle? Explain your answer.", 2,
             r"Complementary angles add to \(90^\circ\), so the third angle is \(180-90=90^\circ\)", 'new (bank style)'),
        ]),
    ])

PAPER_B = dict(
    code='B',
    title='Year 7–8 Mathematics — Week 1 Practice Test B',
    sub='Angles, parallel lines &amp; triangles · a little harder',
    mc=[
        (r"Two angles are supplementary. The larger angle is three times the smaller angle. What is the size of the larger angle?",
         [r"\(120^\circ\)", r"\(135^\circ\)", r"\(150^\circ\)", r"\(90^\circ\)"], 1, None,
         r"\(x+3x=180\Rightarrow x=45\); larger \(=135^\circ\)"),
        (r"The angles of a triangle are in the ratio \(2:3:4\). What is the size of the largest angle?",
         [r"\(60^\circ\)", r"\(80^\circ\)", r"\(90^\circ\)", r"\(100^\circ\)"], 1, None,
         r"\(2+3+4=9\) parts, each \(20^\circ\); largest \(=80^\circ\)"),
        (r"One exterior angle of a triangle is \(100^\circ\). One of the two opposite interior angles is \(35^\circ\). What is the other opposite interior angle?",
         [r"\(45^\circ\)", r"\(55^\circ\)", r"\(65^\circ\)", r"\(75^\circ\)"], 2, None, r"\(100-35=65^\circ\)"),
        (r"An isosceles triangle has one angle of \(100^\circ\). What is the size of each of the other two angles?",
         [r"\(40^\circ\)", r"\(50^\circ\)", r"\(80^\circ\)", r"\(100^\circ\)"], 0, None,
         r"The \(100^\circ\) angle must be the apex; the base angles are \(\dfrac{80}{2}=40^\circ\)."),
        (r"The angles of a quadrilateral are \(x^\circ\), \((x+20)^\circ\), \((x+40)^\circ\) and \((x+60)^\circ\). What is the size of the largest angle?",
         [r"\(100^\circ\)", r"\(110^\circ\)", r"\(120^\circ\)", r"\(140^\circ\)"], 2, None,
         r"\(4x+120=360\Rightarrow x=60\); largest \(=60+60=120^\circ\)"),
        (r"The two horizontal lines are parallel. Find the value of \(x\)." + F(B_PAR_CO2),
         [r"\(40\)", r"\(50\)", r"\(60\)", r"\(70\)"], 1, None,
         r"Co-interior angles: \((x+30)+2x=180\Rightarrow 3x=150\Rightarrow x=50\)"),
        (r"The two horizontal lines are parallel. Find the value of \(y\)." + F(B_PAR_ALT),
         [r"\(20\)", r"\(25\)", r"\(30\)", r"\(35\)"], 1, None,
         r"Alternate angles: \(3y-10=y+40\Rightarrow 2y=50\Rightarrow y=25\)"),
        (r"Which of the following can <b>not</b> be the three angles of a triangle?",
         [r"\(90^\circ,45^\circ,45^\circ\)", r"\(60^\circ,60^\circ,60^\circ\)", r"\(100^\circ,50^\circ,40^\circ\)", r"\(30^\circ,60^\circ,90^\circ\)"], 2, None,
         r"\(100+50+40=190\neq180\)"),
        (r"In triangle \(PQR\), \(PQ=PR\), \(\angle QPR=2x^\circ\) and \(\angle PQR=(x+20)^\circ\). What is the value of \(x\)?",
         [r"\(25\)", r"\(30\)", r"\(35\)", r"\(40\)"], 2, None,
         r"\(\angle PRQ=\angle PQR=x+20\); \(2x+2(x+20)=180\Rightarrow 4x=140\Rightarrow x=35\)"),
        (r"Three angles of a quadrilateral are \(95^\circ\), \(110^\circ\) and \(75^\circ\). What is the size of the fourth angle?",
         [r"\(70^\circ\)", r"\(80^\circ\)", r"\(90^\circ\)", r"\(100^\circ\)"], 1, None, r"\(360-(95+110+75)=360-280=80^\circ\)"),
    ],
    sa=[
        dict(intro=r"In the diagram, \(BC\) is extended to \(D\)." + F(B_EXT_ALG), parts=[
            (r"Find the value of \(x\), giving a reason for your working.", 3,
             r"Exterior angle \(=\) sum of the two opposite interior angles: \(80=(2x+5)+x\Rightarrow3x=75\Rightarrow x=25\)", None),
            (r"Find the size of angle \(ACB\).", 1, r"\(180-80=100^\circ\)", None),
        ]),
        dict(intro=r'The two horizontal lines are parallel.' + F(B_PAR_CO), parts=[
            (r"Find the value of \(x\), giving the reason.", 2,
             r"Co-interior angles add to \(180^\circ\): \((3x+10)+(2x-10)=180\Rightarrow5x=180\Rightarrow x=36\)", None),
            (r"Find the size of the angle marked \((3x+10)^\circ\).", 1, r"\(3(36)+10=118^\circ\)", None),
        ]),
        dict(intro=r"In quadrilateral \(ABCD\), the angles are \(x^\circ\), \((x+30)^\circ\), \(2x^\circ\) and \((x+10)^\circ\) as shown." + F(B_QUAD), parts=[
            (r"Write an equation and solve it to find \(x\).", 2, r"\(x+(x+30)+2x+(x+10)=360\Rightarrow5x+40=360\Rightarrow x=64\)", None),
            (r"Find the size of the largest angle.", 1, r"\(2x=128^\circ\)", None),
            (r"Angles \(A\) and \(D\) are co-interior angles for the lines \(AB\) and \(DC\). Is \(AB\) parallel to \(DC\)? Give a reason.", 2,
             r"\(\angle A+\angle D=64+74=138^\circ\neq180^\circ\), so \(AB\) is <b>not</b> parallel to \(DC\)", None),
        ]),
        dict(intro=r"In triangle \(ABC\), \(AB=AC\). The side \(BC\) is extended to \(D\) and the exterior angle \(ACD\) is \(125^\circ\)." + F(B_EXT_125), parts=[
            (r"Find angle \(ACB\).", 1, r"\(180-125=55^\circ\)", None),
            (r"Find angle \(ABC\) and give a reason.", 2, r"\(55^\circ\) (base angles of an isosceles triangle are equal)", None),
            (r"Find angle \(BAC\) and give a reason.", 2, r"\(180-55-55=70^\circ\) (angle sum of a triangle)", None),
        ]),
        dict(intro=r"In each part the lines \(AB\) and \(CD\) are parallel. Find the value of \(x\).", parts=[
            (r"The corresponding angles are \(74^\circ\) and \((2x+12)^\circ\)." + F(B_PAR_74), 2, r"\(2x+12=74\Rightarrow x=31\)", None),
            (r"The co-interior angles are \((x+40)^\circ\) and \((3x-20)^\circ\).", 2, r"\((x+40)+(3x-20)=180\Rightarrow4x=160\Rightarrow x=40\)", None),
        ]),
        dict(intro='', parts=[
            (r"The angles of a triangle are in the ratio \(3:4:5\). Find the size of each angle.", 2, r"\(3+4+5=12\) parts, each \(15^\circ\): \(45^\circ,60^\circ,75^\circ\)", None),
            (r"Is this triangle acute-angled, right-angled or obtuse-angled? Give a reason.", 1, r"Acute-angled: every angle is less than \(90^\circ\)", None),
            (r"A different triangle has angles in the ratio \(1:2:3\). Show that it is right-angled.", 2,
             r"\(1+2+3=6\) parts, each \(30^\circ\): \(30^\circ,60^\circ,90^\circ\); one angle is \(90^\circ\)", None),
        ]),
        dict(intro=r"In triangle \(PQR\), \(\angle Q=90^\circ\), \(\angle P=2y^\circ\) and \(\angle R=(y+15)^\circ\)." + F(B_RIGHT), parts=[
            (r"Write an equation in \(y\).", 1, r"\(2y+(y+15)=90\)", None),
            (r"Solve your equation to find \(y\).", 1, r"\(3y=75\Rightarrow y=25\)", None),
            (r"Find the size of angle \(R\).", 1, r"\(25+15=40^\circ\)", None),
        ]),
        dict(intro=r"The two horizontal lines are parallel. The angle \(116^\circ\) is marked. Find \(a\), \(b\), \(c\) and \(d\), giving the reason for each." + F(B_PAR_116), parts=[
            (r"\(a\)", 1, r"\(a=64\) (straight line: \(180-116\))", None),
            (r"\(b\)", 1, r"\(b=64\) (vertically opposite \(a\))", None),
            (r"\(c\)", 1, r"\(c=116\) (corresponding to the \(116^\circ\) angle)", None),
            (r"\(d\)", 1, r"\(d=64\) (corresponding to \(b\))", None),
        ]),
        dict(intro='', parts=[
            (r"The exterior angles of a triangle are \(100^\circ\), \(120^\circ\) and \(140^\circ\), one at each vertex. Find the three interior angles.", 2,
             r"Interior angles are \(180-100=80^\circ\), \(180-120=60^\circ\), \(180-140=40^\circ\)", None),
            (r"Add the three exterior angles. What do you notice?", 1, r"\(100+120+140=360^\circ\): the exterior angles add to a full turn", None),
        ]),
        dict(intro='', parts=[
            (r"Can a triangle have angles of \(54^\circ\), \(63^\circ\) and \(73^\circ\)? Explain.", 2, r"No: \(54+63+73=190^\circ\), but the angles of a triangle add to \(180^\circ\)", None),
            (r"Explain why a triangle cannot have two obtuse angles.", 2, r"Each obtuse angle is more than \(90^\circ\), so two of them add to more than \(180^\circ\), leaving no room for a third angle", None),
        ]),
    ])

PAPERS = [PAPER_A, PAPER_B]
