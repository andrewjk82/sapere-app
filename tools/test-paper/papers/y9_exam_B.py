"""Year 9 exam-level test B (2026-12-19): same topics and format as test A, written at real past-exam standard and a
little harder. Newly authored; figures hand-drawn; every answer re-computed with sympy/numpy."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from y9_exam_A import TOPICS, KEY_IDEAS
import y9_exam_figs as F

YEAR = 'Year 9'
SLUG = 'Y9_Exam_B'

MC = [
 (r"What is the value of \(\dfrac{\sqrt5+\sqrt3}{\sqrt5-\sqrt3}+\dfrac{\sqrt5-\sqrt3}{\sqrt5+\sqrt3}\)?",
  [r"\(8\)", r"\(4\)", r"\(2\sqrt{15}\)", r"\(8+2\sqrt{15}\)"], 0, 'authored', ''),
 (r"Expand and simplify \((2a-3b)^2-(2a+3b)(2a-3b)\).",
  [r"\(18b^2-12ab\)", r"\(-12ab\)", r"\(8a^2-12ab\)", r"\(-12ab-18b^2\)"], 0, 'authored', ''),
 (r"Solve \(4^{x+1}=8^{2x-1}\).", [r"\(x=\dfrac{1}{2}\)", r"\(x=\dfrac{3}{4}\)", r"\(x=\dfrac{5}{4}\)", r"\(x=\dfrac{5}{2}\)"], 2, 'authored', ''),
 (r"Simplify \(\dfrac{x^2-9}{x^2+x-6}\div\dfrac{x-3}{x-2}\).",
  [r"\(\dfrac{x+3}{x-2}\)", r"\(1\)", r"\(\dfrac{(x-3)^2}{(x-2)^2}\)", r"\(\dfrac{x-3}{x+3}\)"], 1, 'authored', ''),
 (r"What is the largest integer \(x\) that satisfies \(\dfrac{3-2x}{4}\ge\dfrac{x}{3}-1\)?", [r"\(1\)", r"\(2\)", r"\(3\)", r"\(-2\)"], 1, 'authored', ''),
 (r"Make \(x\) the subject of \(y=\dfrac{2x+3}{x-1}\).",
  [r"\(x=\dfrac{y-3}{y+2}\)", r"\(x=\dfrac{y+3}{2-y}\)", r"\(x=\dfrac{y+3}{y-2}\)", r"\(x=\dfrac{3-y}{y-2}\)"], 2, 'authored', ''),
 (r"Given that \(2^x=3\), what is the value of \(4^{x+1}\)?", [r"\(12\)", r"\(18\)", r"\(36\)", r"\(48\)"], 2, 'authored', ''),
 (r"Which line passes through \((3,\,-2)\) and is parallel to \(3x+4y=12\)?",
  [r"\(3x+4y-1=0\)", r"\(4x-3y-18=0\)", r"\(3x+4y+1=0\)", r"\(3x-4y-17=0\)"], 0, 'authored', ''),
 (r"Town \(B\) is \(8\) km due south of town \(A\). Town \(C\) is \(8\sqrt3\) km due east of town \(B\). What is the bearing of \(C\) from \(A\)?",
  [r"\(030^\circ\text{T}\)", r"\(060^\circ\text{T}\)", r"\(120^\circ\text{T}\)", r"\(150^\circ\text{T}\)"], 2, 'authored', ''),
 (r"A closed cylinder has height equal to its diameter. Its volume is \(54\pi\text{ cm}^3\). What is its total surface area?",
  [r"\(36\pi\text{ cm}^2\)", r"\(45\pi\text{ cm}^2\)", r"\(54\pi\text{ cm}^2\)", r"\(72\pi\text{ cm}^2\)"], 2, 'authored', ''),
]
S = {}
S['m1'] = ([r"Use a common denominator \((\sqrt5-\sqrt3)(\sqrt5+\sqrt3)=5-3=2\).",
            r"Numerator: \((\sqrt5+\sqrt3)^2+(\sqrt5-\sqrt3)^2=(8+2\sqrt{15})+(8-2\sqrt{15})=16\).",
            r"Value \(=\dfrac{16}{2}=8\)."], None)
S['m2'] = ([r"\((2a-3b)^2=4a^2-12ab+9b^2\) and \((2a+3b)(2a-3b)=4a^2-9b^2\) (difference of squares).",
            r"Subtract: \(4a^2-12ab+9b^2-4a^2+9b^2=18b^2-12ab\)."], None)
S['m3'] = ([r"Write both sides as powers of \(2\): \(2^{2(x+1)}=2^{3(2x-1)}\).",
            r"Equate the indices: \(2x+2=6x-3\), so \(4x=5\) and \(x=\dfrac{5}{4}\)."], None)
S['m4'] = ([r"Factorise: \(x^2-9=(x-3)(x+3)\), \(x^2+x-6=(x+3)(x-2)\).",
            r"\(\dfrac{(x-3)(x+3)}{(x+3)(x-2)}\times\dfrac{x-2}{x-3}=1\)."], None)
S['m5'] = ([r"Multiply both sides by \(12\): \(3(3-2x)\ge4x-12\).",
            r"\(9-6x\ge4x-12\), so \(21\ge10x\), i.e. \(x\le2.1\).", r"The largest integer is \(2\)."], None)
S['m6'] = ([r"Multiply by \(x-1\): \(xy-y=2x+3\).", r"Collect the \(x\) terms: \(xy-2x=y+3\), so \(x(y-2)=y+3\).",
            r"\(x=\dfrac{y+3}{y-2}\)."], None)
S['m7'] = ([r"\(4^{x+1}=4\times4^x=4\times(2^x)^2\).", r"\(=4\times3^2=36\)."], None)
S['m8'] = ([r"\(3x+4y=12\) has gradient \(-\dfrac{3}{4}\), so the new line is \(3x+4y=c\).",
            r"Substitute \((3,-2)\): \(c=9-8=1\). The line is \(3x+4y-1=0\)."], None)
S['m9'] = ([r"Triangle \(ABC\) has a right angle at \(B\). At \(A\): \(\tan\angle BAC=\dfrac{8\sqrt3}{8}=\sqrt3\), so \(\angle BAC=60^\circ\).",
            r"\(AB\) points due south (\(180^\circ\)) and \(C\) is \(60^\circ\) round towards east, so the bearing is \(180^\circ-60^\circ=120^\circ\text{T}\)."], None)
S['m10'] = ([r"Height \(h=2r\), so \(V=\pi r^2(2r)=2\pi r^3=54\pi\), giving \(r^3=27\) and \(r=3\), \(h=6\).",
             r"\(SA=2\pi r^2+2\pi rh=18\pi+36\pi=54\pi\text{ cm}^2\)."], None)

G = []


def add(intro, parts, sols, fig=None):
    n = len(G) + 11
    G.append((intro, fig, parts))
    for k, (steps, fin) in enumerate(sols):
        S[f'{n}{"abcdefgh"[k]}'] = (steps, fin)


# ---- algebra & surds
add(None, [(r"Expand and simplify \((2x-3)(x+4)-(x-2)^2\).", 2, '')],
    [([r"\((2x-3)(x+4)=2x^2+8x-3x-12=2x^2+5x-12\).", r"\((x-2)^2=x^2-4x+4\).",
       r"\(2x^2+5x-12-(x^2-4x+4)=x^2+9x-16\)."], r"\(x^2+9x-16\)")])
add(None, [(r"Find the values of \(a\) and \(b\) such that \(x^2-10x+31=(x+a)^2+b\).", 2, '')],
    [([r"\((x+a)^2+b=x^2+2ax+a^2+b\).", r"Match the \(x\) terms: \(2a=-10\), so \(a=-5\).",
       r"Match the constants: \(a^2+b=31\), so \(25+b=31\) and \(b=6\)."], r"\(a=-5,\ b=6\)")])
add(None, [(r"Simplify \(3\sqrt{50}-2\sqrt{32}+\sqrt{162}\).", 2, '')],
    [([r"\(\sqrt{50}=5\sqrt2\), \(\sqrt{32}=4\sqrt2\), \(\sqrt{162}=9\sqrt2\).", r"\(15\sqrt2-8\sqrt2+9\sqrt2=16\sqrt2\)."], r"\(16\sqrt2\)")])
add(None, [(r"Express \(\dfrac{\sqrt6+2}{\sqrt6-2}\) in the form \(a+b\sqrt6\), where \(a\) and \(b\) are integers.", 2, '')],
    [([r"Multiply top and bottom by the conjugate \(\sqrt6+2\).", r"Denominator: \((\sqrt6)^2-2^2=6-4=2\).",
       r"Numerator: \((\sqrt6+2)^2=6+4\sqrt6+4=10+4\sqrt6\).", r"\(\dfrac{10+4\sqrt6}{2}=5+2\sqrt6\)."], r"\(5+2\sqrt6\)")])
add(None, [(r"A rectangle has an area of \((7+7\sqrt2)\text{ cm}^2\) and a length of \((3+\sqrt2)\text{ cm}\). Find its width in simplest form.", 3, '')],
    [([r"Width \(=\dfrac{7+7\sqrt2}{3+\sqrt2}\). Multiply top and bottom by \(3-\sqrt2\).",
       r"Denominator: \(9-2=7\). Numerator: \(7(1+\sqrt2)(3-\sqrt2)\).",
       r"\(\dfrac{7(1+\sqrt2)(3-\sqrt2)}{7}=(1+\sqrt2)(3-\sqrt2)=3-\sqrt2+3\sqrt2-2=1+2\sqrt2\).",
       r"Check: \((1+2\sqrt2)(3+\sqrt2)=3+\sqrt2+6\sqrt2+4=7+7\sqrt2\) ✓."], r"\((1+2\sqrt2)\text{ cm}\)")])
# ---- factorising & algebraic fractions
add(None, [(r"Factorise fully: \(x^3-2x^2-9x+18\)", 2, '')],
    [([r"Group in pairs: \(x^2(x-2)-9(x-2)\).", r"\(=(x-2)(x^2-9)=(x-2)(x-3)(x+3)\)."], r"\((x-2)(x-3)(x+3)\)")])
add(None, [(r"Factorise: \(x^2-y^2+3x-3y\)", 2, '')],
    [([r"Group: \((x^2-y^2)+(3x-3y)=(x-y)(x+y)+3(x-y)\).", r"Take out the common factor \((x-y)\): \((x-y)(x+y+3)\)."], r"\((x-y)(x+y+3)\)")])
add(None, [(r"Factorise fully: \(24x^2-14x-20\)", 2, '')],
    [([r"Common factor: \(2(12x^2-7x-10)\).", r"Find two numbers that multiply to \(12\times(-10)=-120\) and add to \(-7\): \(-15\) and \(8\).",
       r"\(12x^2-15x+8x-10=3x(4x-5)+2(4x-5)=(3x+2)(4x-5)\)."], r"\(2(3x+2)(4x-5)\)")])
add(None, [(r"Simplify \(\dfrac{2x^2-8}{x^2-x-6}\times\dfrac{x^2-9}{4x+8}\).", 3, '')],
    [([r"Factorise each part: \(2x^2-8=2(x-2)(x+2)\); \(x^2-x-6=(x-3)(x+2)\); \(x^2-9=(x-3)(x+3)\); \(4x+8=4(x+2)\).",
       r"\(\dfrac{2(x-2)(x+2)}{(x-3)(x+2)}\times\dfrac{(x-3)(x+3)}{4(x+2)}\).",
       r"Cancel \((x+2)\), \((x-3)\) and \(2\): \(\dfrac{(x-2)(x+3)}{2(x+2)}\)."], r"\(\dfrac{(x-2)(x+3)}{2(x+2)}\)")])
add(None, [(r"Simplify \(\dfrac{3}{x-2}-\dfrac{2}{x+1}\).", 2, '')],
    [([r"Common denominator \((x-2)(x+1)\): \(\dfrac{3(x+1)-2(x-2)}{(x-2)(x+1)}\).",
       r"Numerator: \(3x+3-2x+4=x+7\)."], r"\(\dfrac{x+7}{(x-2)(x+1)}\)")])
# ---- equations, inequalities, formulas
add(None, [(r"Solve \(\dfrac{2x-1}{3}-\dfrac{x+2}{4}=\dfrac{x}{6}+1\).", 2, '')],
    [([r"Multiply every term by \(12\): \(4(2x-1)-3(x+2)=2x+12\).", r"\(8x-4-3x-6=2x+12\), so \(5x-10=2x+12\).",
       r"\(3x=22\), \(x=\dfrac{22}{3}\)."], r"\(x=\dfrac{22}{3}\)")])
add(None, [(r"Solve \(5-\dfrac{3x-1}{2}<2x\).", 2, '')],
    [([r"Multiply by \(2\): \(10-(3x-1)<4x\).", r"\(11-3x<4x\), so \(11<7x\).", r"\(x>\dfrac{11}{7}\)."], r"\(x>\dfrac{11}{7}\)")])
add(None, [(r"Make \(x\) the subject of \(\dfrac{1}{x}+\dfrac{1}{y}=\dfrac{1}{f}\).", 3, '')],
    [([r"\(\dfrac{1}{x}=\dfrac{1}{f}-\dfrac{1}{y}=\dfrac{y-f}{fy}\).", r"Take the reciprocal of both sides: \(x=\dfrac{fy}{y-f}\)."], r"\(x=\dfrac{fy}{y-f}\)")])
add(r"Sam walks from home to the bus stop at \(5\) km/h, then catches a bus that travels at \(40\) km/h to school. The total distance is \(29\) km and the whole trip takes \(1\) hour \(15\) minutes.",
    [(r"Let the walk be \(x\) km. Write an equation in \(x\) and solve it.", 3, ''),
     (r"How many minutes does Sam spend on the bus?", 1, '')],
    [([r"Time walking \(=\dfrac{x}{5}\) h; the bus travels \(29-x\) km, taking \(\dfrac{29-x}{40}\) h.",
       r"Total time: \(\dfrac{x}{5}+\dfrac{29-x}{40}=1.25\).", r"Multiply by \(40\): \(8x+29-x=50\), so \(7x=21\) and \(x=3\)."],
      r"\(\dfrac{x}{5}+\dfrac{29-x}{40}=1.25\), \(x=3\)"),
     ([r"Bus distance \(=29-3=26\) km. Time \(=\dfrac{26}{40}=0.65\) h.", r"\(0.65\times60=39\) minutes."], r"\(39\) minutes")])
# ---- indices
add(None, [(r"Simplify \(\dfrac{(2a^3b^{-2})^3\times3a^{-4}b}{(6a^2b^{-1})^2}\), giving your answer with positive indices.", 2, '')],
    [([r"Numerator: \(8a^9b^{-6}\times3a^{-4}b=24a^5b^{-5}\).", r"Denominator: \(36a^4b^{-2}\).",
       r"\(\dfrac{24a^5b^{-5}}{36a^4b^{-2}}=\dfrac{2}{3}ab^{-3}=\dfrac{2a}{3b^3}\)."], r"\(\dfrac{2a}{3b^3}\)")])
add(None, [(r"Solve \(9^x\times3^{x+1}=\dfrac{1}{27}\).", 2, '')],
    [([r"Write everything as powers of \(3\): \(3^{2x}\times3^{x+1}=3^{-3}\).", r"\(3^{3x+1}=3^{-3}\), so \(3x+1=-3\).",
       r"\(x=-\dfrac{4}{3}\)."], r"\(x=-\dfrac{4}{3}\)")])
# ---- consumer arithmetic
add(None, [(r"Ana invests \(\$12\,000\) at \(4.8\%\) p.a. interest, compounded monthly. Find the value of the investment after \(3\) years, to the nearest cent.", 2, '')],
    [([r"Monthly rate \(r=\dfrac{4.8\%}{12}=0.4\%=0.004\); number of months \(n=36\).",
       r"\(A=12\,000(1.004)^{36}\approx13\,854.63\)."], r"\(\$13\,854.63\)")])
add(None, [(r"A car bought for \(\$38\,500\) loses \(15\%\) of its value each year. After how many full years will it first be worth less than half of its purchase price?", 2, '')],
    [([r"Value after \(n\) years \(=38\,500(0.85)^n\). We need \((0.85)^n<0.5\).",
       r"\((0.85)^4\approx0.522\) (still more than half); \((0.85)^5\approx0.444\) (less than half).",
       r"So after \(5\) years (value \(\approx\$17\,083\))."], r"\(5\) years")])
add(None, [(r"A salesperson is paid \(\$450\) per week plus \(4\%\) commission on all sales over \(\$5000\). In one week she earned \(\$1130\). Find her total sales that week.", 2, '')],
    [([r"Commission \(=1130-450=680\).", r"\(0.04\times(\text{sales}-5000)=680\), so sales \(-\,5000=17\,000\).",
       r"Sales \(=\$22\,000\)."], r"\(\$22\,000\)")])
# ---- coordinate geometry
add(r"The points \(A(-3,\,4)\) and \(B(5,\,-2)\) are plotted on the number plane.",
    [(r"Find the length of \(AB\).", 1, ''), (r"Find the midpoint \(M\) of \(AB\).", 1, ''),
     (r"Find the equation of the perpendicular bisector of \(AB\) in general form.", 2, ''),
     (r"The point \(C\) lies on the \(y\)-axis and is the same distance from \(A\) as from \(B\). Find the coordinates of \(C\).", 2, '')],
    [([r"\(AB=\sqrt{(5+3)^2+(-2-4)^2}=\sqrt{64+36}=\sqrt{100}\)."], r"\(10\)"),
     ([r"\(M=\left(\dfrac{-3+5}{2},\dfrac{4-2}{2}\right)\)."], r"\(M(1,\,1)\)"),
     ([r"Gradient of \(AB=\dfrac{-2-4}{5+3}=-\dfrac{3}{4}\), so the perpendicular gradient is \(\dfrac{4}{3}\).",
       r"Through \(M(1,1)\): \(y-1=\dfrac{4}{3}(x-1)\), so \(3y-3=4x-4\).", r"\(4x-3y-1=0\)."], r"\(4x-3y-1=0\)"),
     ([r"Every point equally distant from \(A\) and \(B\) lies on the perpendicular bisector.",
       r"On the \(y\)-axis \(x=0\): \(-3y-1=0\), so \(y=-\dfrac{1}{3}\).",
       r"Check: \(CA^2=9+\left(\dfrac{13}{3}\right)^2=\dfrac{250}{9}\) and \(CB^2=25+\left(\dfrac{5}{3}\right)^2=\dfrac{250}{9}\) ✓."],
      r"\(C\left(0,\,-\dfrac{1}{3}\right)\)")])
# ---- trigonometry
add(r"From point \(D\), the angle of elevation of the top \(T\) of a tower \(BT\) is \(32^\circ\). From point \(C\), which is \(40\) m closer to the tower, the angle of elevation is \(51^\circ\). Points \(D\), \(C\) and \(B\) lie on level ground in a straight line.",
    [(r"Find the height \(h\) of the tower, correct to one decimal place.", 3, '')],
    [([r"Let \(CB=d\). In \(\triangle CBT\): \(h=d\tan51^\circ\). In \(\triangle DBT\): \(h=(d+40)\tan32^\circ\).",
       r"So \(d\tan51^\circ=(d+40)\tan32^\circ\), giving \(d(\tan51^\circ-\tan32^\circ)=40\tan32^\circ\).",
       r"\(d=\dfrac{40\tan32^\circ}{\tan51^\circ-\tan32^\circ}\approx\dfrac{24.995}{0.6100}\approx40.97\) m.",
       r"\(h=d\tan51^\circ\approx40.97\times1.2349\approx50.6\) m."], r"\(50.6\) m")], F.tower())
add(r"A ship sails \(18\) km from port \(P\) on a bearing of \(040^\circ\text{T}\) to point \(Q\). It then sails \(25\) km on a bearing of \(130^\circ\text{T}\) to point \(R\).",
    [(r"Explain why \(\angle PQR=90^\circ\), and find the distance \(PR\), correct to one decimal place.", 2, ''),
     (r"Find the bearing of \(R\) from \(P\), correct to the nearest degree.", 2, '')],
    [([r"At \(Q\), the bearing back to \(P\) is \(040^\circ+180^\circ=220^\circ\). The bearing to \(R\) is \(130^\circ\).",
       r"So \(\angle PQR=220^\circ-130^\circ=90^\circ\).", r"Pythagoras: \(PR=\sqrt{18^2+25^2}=\sqrt{949}\approx30.8\) km."], r"\(30.8\) km"),
     ([r"\(\tan\angle QPR=\dfrac{25}{18}\), so \(\angle QPR\approx54.2^\circ\).",
       r"\(R\) is clockwise from \(Q\) as seen from \(P\), so the bearing is \(040^\circ+54.2^\circ\approx094^\circ\text{T}\)."], r"\(094^\circ\text{T}\)")])
# ---- simultaneous equations
add(r"At a cinema, \(3\) adult tickets and \(5\) child tickets cost \(\$121\). \(2\) adult tickets and \(3\) child tickets cost \(\$77\).",
    [(r"Let an adult ticket cost \(\$a\) and a child ticket cost \(\$c\). Write two equations.", 1, ''),
     (r"Solve the equations to find the cost of each ticket.", 2, '')],
    [([r"\(3a+5c=121\) and \(2a+3c=77\)."], r"\(3a+5c=121,\ 2a+3c=77\)"),
     ([r"Multiply the first by \(2\) and the second by \(3\): \(6a+10c=242\), \(6a+9c=231\).",
       r"Subtract: \(c=11\). Then \(2a+33=77\), so \(a=22\).", r"Check: \(3(22)+5(11)=66+55=121\) ✓."],
      r"adult \(\$22\), child \(\$11\)")])
# ---- measurement
add(r"A metal pipe is a cylinder of length \(20\) cm with a cylindrical hole through it. The outer radius is \(5\) cm and the inner radius is \(3\) cm.",
    [(r"Find the volume of metal in the pipe, correct to one decimal place.", 2, ''),
     (r"Find the total surface area of the pipe, including the inside surface, correct to one decimal place.", 3, ''),
     (r"Each cubic centimetre of the metal has a mass of \(7.8\) g. Find the mass of the pipe in kilograms, correct to two decimal places.", 1, '')],
    [([r"Cross-section (ring) area \(=\pi(5^2-3^2)=16\pi\text{ cm}^2\).", r"\(V=16\pi\times20=320\pi\approx1005.3\text{ cm}^3\)."], r"\(1005.3\text{ cm}^3\)"),
     ([r"Outside curved surface \(=2\pi(5)(20)=200\pi\); inside curved surface \(=2\pi(3)(20)=120\pi\).",
       r"Two ring ends \(=2\times16\pi=32\pi\).", r"Total \(=352\pi\approx1105.8\text{ cm}^2\)."], r"\(1105.8\text{ cm}^2\)"),
     ([r"Mass \(=320\pi\times7.8\approx7841.4\) g.", r"\(7841.4\div1000\approx7.84\) kg."], r"\(7.84\) kg")], F.pipe())
# ---- quadratics
add(None, [(r"Solve \(\dfrac{3}{x}+\dfrac{4}{x+1}=2\).", 3, '')],
    [([r"Multiply by \(x(x+1)\): \(3(x+1)+4x=2x(x+1)\).", r"\(7x+3=2x^2+2x\), so \(2x^2-5x-3=0\).",
       r"\((2x+1)(x-3)=0\), so \(x=3\) or \(x=-\dfrac{1}{2}\) (neither makes a denominator zero)."], r"\(x=3\) or \(x=-\dfrac{1}{2}\)")])
add(None, [(r"Solve \(x^4-13x^2+36=0\).", 3, '')],
    [([r"Let \(u=x^2\): \(u^2-13u+36=0\).", r"\((u-4)(u-9)=0\), so \(u=4\) or \(u=9\).",
       r"\(x^2=4\) gives \(x=\pm2\); \(x^2=9\) gives \(x=\pm3\)."], r"\(x=\pm2,\ \pm3\)")])
add(r"A rectangular garden is \(w\) m wide and \((w+5)\) m long. A path \(1\) m wide runs around the outside of the garden. The garden and path together cover \(84\text{ m}^2\).",
    [(r"Show that \(w^2+9w-70=0\).", 2, ''), (r"Find the length and width of the garden.", 2, '')],
    [([r"With the path, the width is \(w+2\) and the length is \(w+7\).", r"\((w+2)(w+7)=84\), so \(w^2+9w+14=84\).",
       r"\(w^2+9w-70=0\)."], r"shown"),
     ([r"\((w+14)(w-5)=0\), so \(w=5\) (a width cannot be negative).", r"Length \(=5+5=10\) m."], r"width \(5\) m, length \(10\) m")], F.garden())
add(None, [(r"Solve \(x^2+8x+3=0\) by completing the square. Give your answers in exact form.", 2, '')],
    [([r"\(x^2+8x=-3\). Add \(\left(\dfrac{8}{2}\right)^2=16\) to both sides: \(x^2+8x+16=13\).",
       r"\((x+4)^2=13\), so \(x+4=\pm\sqrt{13}\).", r"\(x=-4\pm\sqrt{13}\)."], r"\(x=-4\pm\sqrt{13}\)")])
# ---- similar triangles
add(r"In \(\triangle ABC\), \(D\) lies on \(AB\) and \(E\) lies on \(AC\) so that \(DE\parallel BC\). \(AD=6\), \(DB=4\), \(DE=9\), \(AE=x\) and \(EC=3\) (all lengths in cm).",
    [(r"Explain why \(\triangle ADE\) is similar to \(\triangle ABC\).", 1, ''),
     (r"Find the length of \(BC\).", 1, ''),
     (r"Find the value of \(x\).", 2, '')],
    [([r"\(\angle A\) is common, and \(\angle ADE=\angle ABC\) (corresponding angles, \(DE\parallel BC\)).",
       r"So the triangles are similar (equiangular, AA)."], r"AA (common angle, corresponding angles)"),
     ([r"Ratio \(\dfrac{AB}{AD}=\dfrac{10}{6}=\dfrac{5}{3}\).", r"\(BC=\dfrac{5}{3}\times9=15\)."], r"\(15\) cm"),
     ([r"\(\dfrac{AE}{AC}=\dfrac{AD}{AB}\): \(\dfrac{x}{x+3}=\dfrac{6}{10}\).", r"\(10x=6x+18\), so \(4x=18\) and \(x=4.5\)."], r"\(x=4.5\)")], F.similar())

SA = []
for n, (intro, fig, ps) in enumerate(G, 11):
    d = dict(intro=intro, parts=[(s, m, S[f'{n}{"abcdefgh"[k]}'][1], 'authored') for k, (s, m, _f) in enumerate(ps)])
    if fig:
        d['fig'] = fig
    SA.append(d)
PAPER = dict(code='', kind='Exam-level Test', sub='', minutes=60, mc=MC, sa=SA)
PAPERS = [PAPER]
SOLUTIONS = {'': S}
