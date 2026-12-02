"""Year 10 mixed-chapter test B (2026-12-02): same chapters/format as A (10 MC + 40 written parts, 60 minutes),
a little harder (multi-step, more problem solving). Newly authored; every answer re-computed with sympy/python."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from y10_mixed_A import TOPICS, KEY_IDEAS

YEAR = 'Year 10'
SLUG = 'Y10_Mixed_B'

MC = [
 (r"A car worth \(\$32\,000\) depreciates by \(12\%\) each year. What is its value after \(3\) years, to the nearest dollar?", [r"\(\$20\,480\)", r"\(\$21\,807\)", r"\(\$22\,150\)", r"\(\$19\,200\)"], 1, 'authored', ''),
 (r"Simplify \(\dfrac{6}{\sqrt3}+\sqrt{27}\).", [r"\(5\sqrt3\)", r"\(\sqrt3+3\)", r"\(9\sqrt3\)", r"\(2\sqrt3+27\)"], 0, 'authored', ''),
 (r"Factorise fully \(3x^2-12\).", [r"\(3(x-4)\)", r"\(3(x-2)^2\)", r"\(3(x-2)(x+2)\)", r"\((3x-6)(x+2)\)"], 2, 'authored', ''),
 (r"A line passes through \((2,-1)\) and is parallel to \(3x-2y+5=0\). What is its equation?", [r"\(3x-2y-8=0\)", r"\(2x+3y-1=0\)", r"\(3x-2y+8=0\)", r"\(3x+2y-4=0\)"], 0, 'authored', ''),
 (r"For what value of \(k\) does \(x^2-6x+k=0\) have exactly one solution?", [r"\(k=-9\)", r"\(k=3\)", r"\(k=6\)", r"\(k=9\)"], 3, 'authored', ''),
 (r"If \(\log_2x=5-\log_24\), what is the value of \(x\)?", [r"\(8\)", r"\(7\)", r"\(16\)", r"\(3\)"], 0, 'authored', ''),
 (r"In triangle \(ABC\), \(a=7\) cm, \(b=9\) cm and \(C=60^\circ\). What is the length of \(c\), to \(1\) decimal place?", [r"\(8.2\) cm", r"\(11.4\) cm", r"\(7.8\) cm", r"\(9.5\) cm"], 0, 'authored', ''),
 (r"Events \(A\) and \(B\) are independent, with \(P(A)=0.5\) and \(P(B)=0.4\). What is \(P(A\cup B)\)?", [r"\(0.9\)", r"\(0.2\)", r"\(0.7\)", r"\(0.1\)"], 2, 'authored', ''),
 (r"A data set has a mean of \(20\) and a standard deviation of \(4\). What is the \(z\)-score of the value \(28\)?", [r"\(8\)", r"\(2\)", r"\(0.5\)", r"\(7\)"], 1, 'authored', ''),
 (r"What are the coordinates of the vertex of \(y=x^2-6x+5\)?", [r"\((-3,-4)\)", r"\((3,5)\)", r"\((3,-4)\)", r"\((6,5)\)"], 2, 'authored', ''),
]
S = {}
S['m1'] = ([r"Depreciation of \(12\%\) leaves \(88\%\) each year: \(V=32\,000\times0.88^3\).", r"\(0.88^3=0.681472\), so \(V\approx\$21\,807\)."], None)
S['m2'] = ([r"\(\dfrac{6}{\sqrt3}=\dfrac{6\sqrt3}{3}=2\sqrt3\) and \(\sqrt{27}=3\sqrt3\).", r"\(2\sqrt3+3\sqrt3=5\sqrt3\)."], None)
S['m3'] = ([r"Common factor \(3\): \(3\left(x^2-4\right)\).", r"Difference of two squares: \(x^2-4=(x-2)(x+2)\)."], None)
S['m4'] = ([r"\(3x-2y+5=0\) gives \(y=\dfrac32x+\dfrac52\), so the gradient is \(\dfrac32\).", r"\(y+1=\dfrac32(x-2)\). Multiply by \(2\): \(2y+2=3x-6\), so \(3x-2y-8=0\)."], None)
S['m5'] = ([r"One solution means the discriminant is zero: \(\Delta=(-6)^2-4(1)(k)=0\).", r"\(36-4k=0\), so \(k=9\)."], None)
S['m6'] = ([r"\(5-\log_24=5-2=3\) because \(2^2=4\).", r"\(\log_2x=3\), so \(x=2^3=8\)."], None)
S['m7'] = ([r"Cosine rule: \(c^2=a^2+b^2-2ab\cos C=49+81-2(7)(9)\cos60^\circ\).", r"\(=130-63=67\), so \(c=\sqrt{67}\approx8.2\)."], None)
S['m8'] = ([r"Independent: \(P(A\cap B)=0.5\times0.4=0.2\).", r"\(P(A\cup B)=0.5+0.4-0.2=0.7\)."], None)
S['m9'] = ([r"\(z=\dfrac{x-\bar x}{s}=\dfrac{28-20}{4}=2\)."], None)
S['m10'] = ([r"Axis of symmetry: \(x=\dfrac{-b}{2a}=\dfrac{6}{2}=3\).", r"\(y=3^2-6(3)+5=-4\)."], None)

G = []


def add(intro, parts, sols):
    n = len(G) + 11
    G.append((intro, parts))
    for k, (steps, fin) in enumerate(sols):
        S[f'{n}{"abcdefgh"[k]}'] = (steps, fin)


# consumer arithmetic
add(None, [(r"\(\$5000\) is invested at \(6\%\) p.a. compounded monthly for \(3\) years. Find the value of the investment at the end of \(3\) years, to the nearest cent.", 2, '')],
    [([r"Monthly rate \(=\dfrac{6\%}{12}=0.5\%\); number of periods \(=3\times12=36\).", r"\(A=5000(1.005)^{36}=5983.40\ldots\)"], r"\(\$5983.40\)")])
add(None, [(r"A jacket is discounted by \(20\%\), and the sale price is then reduced by a further \(10\%\). What single percentage discount is equivalent to the two discounts?", 2, '')],
    [([r"The final price is \(0.80\times0.90=0.72\) of the original.", r"Equivalent discount \(=100\%-72\%\)."], r"\(28\%\)")])
add(None, [(r"A computer depreciates by \(18\%\) each year. After how many whole years will its value first be less than half of its original value?", 3, '')],
    [([r"The value after \(n\) years is \(0.82^n\) of the original.", r"\(0.82^3=0.551\) (still more than half) and \(0.82^4=0.452\) (less than half)."], r"\(4\) years")])
# surds
add(None, [(r"Simplify \(\sqrt{50}+\sqrt{18}-\sqrt{8}\).", 2, '')],
    [([r"\(\sqrt{50}=5\sqrt2\), \(\sqrt{18}=3\sqrt2\) and \(\sqrt8=2\sqrt2\).", r"\(5\sqrt2+3\sqrt2-2\sqrt2\)."], r"\(6\sqrt2\)")])
add(None, [(r"Expand and simplify \(\left(2\sqrt3-\sqrt2\right)\left(\sqrt3+3\sqrt2\right)\).", 3, '')],
    [([r"\(2\sqrt3\times\sqrt3=6\), \(2\sqrt3\times3\sqrt2=6\sqrt6\), \(-\sqrt2\times\sqrt3=-\sqrt6\), \(-\sqrt2\times3\sqrt2=-6\).", r"\(6+6\sqrt6-\sqrt6-6=5\sqrt6\)."], r"\(5\sqrt6\)")])
add(None, [(r"Rationalise the denominator of \(\dfrac{4}{3-\sqrt5}\) and simplify.", 3, '')],
    [([r"Multiply top and bottom by the conjugate \(3+\sqrt5\).", r"Denominator: \((3-\sqrt5)(3+\sqrt5)=9-5=4\).", r"\(\dfrac{4(3+\sqrt5)}{4}=3+\sqrt5\)."], r"\(3+\sqrt5\)")])
# algebra
add(None, [(r"Factorise \(6x^2-x-12\).", 2, '')],
    [([r"\(ac=6\times(-12)=-72\); find two numbers that multiply to \(-72\) and add to \(-1\): \(-9\) and \(8\).", r"\(6x^2+8x-9x-12=2x(3x+4)-3(3x+4)\)."], r"\((2x-3)(3x+4)\)")])
add(None, [(r"Factorise \(x^3+2x^2-9x-18\) completely.", 3, '')],
    [([r"Group in pairs: \(x^2(x+2)-9(x+2)\).", r"Take out \((x+2)\): \((x+2)\left(x^2-9\right)\).", r"\(x^2-9=(x-3)(x+3)\)."], r"\((x+2)(x-3)(x+3)\)")])
add(None, [(r"Simplify \(\dfrac{x^2-x-6}{x^2-9}\times\dfrac{x+3}{x^2-4}\).", 3, '')],
    [([r"Factorise: \(\dfrac{(x-3)(x+2)}{(x-3)(x+3)}\times\dfrac{x+3}{(x-2)(x+2)}\).", r"Cancel the common factors \((x-3)\), \((x+2)\) and \((x+3)\)."], r"\(\dfrac{1}{x-2}\)")])
add(None, [(r"Solve \(\dfrac{x+1}{3}-\dfrac{2x-1}{4}=1\).", 3, '')],
    [([r"Multiply every term by \(12\): \(4(x+1)-3(2x-1)=12\).", r"\(4x+4-6x+3=12\), so \(-2x=5\)."], r"\(x=-\dfrac52\)")])
# lines
add(r"The points \(A(-2,1)\) and \(B(4,9)\) are given.",
    [(r"Find the length of \(AB\).", 2, ''),
     (r"Find the equation of the line \(AB\) in the form \(ax+by+c=0\).", 3, '')],
    [([r"\(AB=\sqrt{(4+2)^2+(9-1)^2}=\sqrt{36+64}=\sqrt{100}\)."], r"\(10\) units"),
     ([r"Gradient \(=\dfrac{9-1}{4-(-2)}=\dfrac86=\dfrac43\).", r"\(y-1=\dfrac43(x+2)\). Multiply by \(3\): \(3y-3=4x+8\)."], r"\(4x-3y+11=0\)")])
add(None, [(r"Solve the simultaneous equations \(3x+2y=12\) and \(5x-y=7\).", 3, '')],
    [([r"From the second equation, \(y=5x-7\).", r"Substitute: \(3x+2(5x-7)=12\), so \(13x-14=12\) and \(x=2\).", r"\(y=5(2)-7=3\)."], r"\(x=2,\ y=3\)")])
# quadratics
add(None, [(r"Solve \(x^2+5x-14=0\).", 2, '')],
    [([r"Factorise: \((x+7)(x-2)=0\)."], r"\(x=-7\) or \(x=2\)")])
add(None, [(r"Solve \(2x^2-3x-4=0\), giving your answers in exact form.", 3, '')],
    [([r"Quadratic formula with \(a=2\), \(b=-3\), \(c=-4\): \(x=\dfrac{3\pm\sqrt{9+32}}{4}\)."], r"\(x=\dfrac{3\pm\sqrt{41}}{4}\)")])
add(None, [(r"The product of two consecutive odd numbers is \(143\). Write an equation and solve it to find the two numbers.", 3, '')],
    [([r"Let the numbers be \(n\) and \(n+2\): \(n(n+2)=143\).", r"\(n^2+2n-143=0\), so \((n+13)(n-11)=0\) and \(n=11\) or \(n=-13\).", r"The numbers are \(11\) and \(13\) (or \(-13\) and \(-11\))."], r"\(11\) and \(13\) (or \(-13\) and \(-11\))")])
add(None, [(r"For what values of \(k\) does \(x^2+kx+9=0\) have real solutions?", 3, '')],
    [([r"Real solutions need \(\Delta\ge0\): \(k^2-4(1)(9)\ge0\).", r"\(k^2\ge36\), so \(k\le-6\) or \(k\ge6\)."], r"\(k\le-6\) or \(k\ge6\)")])
# parabola
add(r"Consider the parabola \(y=x^2-4x-5\).",
    [(r"Find its \(x\)-intercepts and its \(y\)-intercept.", 2, ''),
     (r"Find the coordinates of its vertex.", 2, ''),
     (r"For what values of \(x\) is \(y<0\)?", 2, '')],
    [([r"\(y=0\): \((x-5)(x+1)=0\), so \(x=5\) or \(x=-1\). \(x=0\): \(y=-5\)."], r"\(x=-1,\ 5\); \(y=-5\)"),
     ([r"Axis: \(x=\dfrac{-1+5}{2}=2\). \(y=2^2-4(2)-5=-9\)."], r"\((2,-9)\)"),
     ([r"The parabola opens upwards, so it is below the \(x\)-axis between the intercepts."], r"\(-1<x<5\)")])
# indices & logs
add(None, [(r"Simplify \(\dfrac{\left(2a^3b^{-2}\right)^3}{4a^5b^{-4}}\), giving your answer with positive indices.", 3, '')],
    [([r"Numerator: \(\left(2a^3b^{-2}\right)^3=8a^9b^{-6}\).", r"Divide: \(\dfrac84=2\), \(a^{9-5}=a^4\), \(b^{-6-(-4)}=b^{-2}\)."], r"\(\dfrac{2a^4}{b^2}\)")])
add(None, [(r"Solve \(9^x=27^{x-1}\).", 3, '')],
    [([r"Write both sides with base \(3\): \(3^{2x}=3^{3(x-1)}\).", r"Equate the indices: \(2x=3x-3\), so \(x=3\)."], r"\(x=3\)")])
add(None, [(r"Solve \(\log_3(x+2)+\log_3x=1\).", 3, '')],
    [([r"Combine: \(\log_3\left[x(x+2)\right]=1\), so \(x(x+2)=3^1=3\).", r"\(x^2+2x-3=0\), so \((x+3)(x-1)=0\).", r"\(x=-3\) is rejected because \(\log_3x\) needs \(x>0\)."], r"\(x=1\)")])
# solids
add(r"A cone has radius \(6\) cm and perpendicular height \(8\) cm.",
    [(r"Find the slant height of the cone.", 1, ''),
     (r"Find the total surface area of the cone, in terms of \(\pi\).", 2, '')],
    [([r"\(\ell=\sqrt{6^2+8^2}=\sqrt{100}\)."], r"\(10\) cm"),
     ([r"Curved surface \(=\pi r\ell=\pi\times6\times10=60\pi\); base \(=\pi r^2=36\pi\).", r"Total \(=60\pi+36\pi\)."], r"\(96\pi\ \text{cm}^2\)")])
# trigonometry
add(None, [(r"From a point \(40\) m from the base of a building, the angle of elevation of the top of the building is \(35^\circ\). Find the height of the building, to the nearest metre.", 2, '')],
    [([r"\(\tan35^\circ=\dfrac{h}{40}\), so \(h=40\tan35^\circ\)."], r"\(\approx28\) m")])
add(None, [(r"In triangle \(ABC\), \(A=48^\circ\), \(B=65^\circ\) and \(a=12\) cm. Find the length of \(b\), correct to \(1\) decimal place.", 3, '')],
    [([r"Sine rule: \(\dfrac{b}{\sin65^\circ}=\dfrac{12}{\sin48^\circ}\).", r"\(b=\dfrac{12\sin65^\circ}{\sin48^\circ}=14.63\ldots\)"], r"\(b\approx14.6\) cm")])
add(None, [(r"A triangle has sides of length \(7\) cm, \(9\) cm and \(11\) cm. Find the size of its largest angle, to the nearest degree.", 3, '')],
    [([r"The largest angle is opposite the longest side (\(11\) cm).", r"\(\cos C=\dfrac{7^2+9^2-11^2}{2(7)(9)}=\dfrac{9}{126}\), so \(C=85.9^\circ\)."], r"\(86^\circ\)")])
add(None, [(r"Find the area of a triangle with sides \(8\) cm and \(10\) cm and an included angle of \(150^\circ\).", 2, '')],
    [([r"Area \(=\dfrac12ab\sin C=\dfrac12\times8\times10\times\sin150^\circ\).", r"\(\sin150^\circ=\dfrac12\), so area \(=40\times\dfrac12\)."], r"\(20\ \text{cm}^2\)")])
add(None, [(r"A ship sails \(8\) km on a bearing of \(070^\circ\), then \(6\) km on a bearing of \(160^\circ\). How far is the ship from its starting point?", 3, '')],
    [([r"The two bearings differ by \(160^\circ-70^\circ=90^\circ\), so the path makes a right angle.", r"Distance \(=\sqrt{8^2+6^2}=\sqrt{100}\)."], r"\(10\) km")])
# probability
add(r"In a class of \(30\) students, \(18\) study French, \(12\) study Spanish and \(5\) study both. A student is chosen at random.",
    [(r"Find the probability that the student studies French or Spanish (or both).", 2, ''),
     (r"Given that the student studies Spanish, find the probability that they also study French.", 2, '')],
    [([r"Students studying at least one: \(18+12-5=25\).", r"\(P=\dfrac{25}{30}\)."], r"\(\dfrac56\)"),
     ([r"Restrict to the \(12\) Spanish students; \(5\) of them study French."], r"\(\dfrac{5}{12}\)")])
add(None, [(r"A bag contains \(4\) red and \(6\) blue counters. Two counters are drawn without replacement. Find the probability that they are the same colour.", 3, '')],
    [([r"\(P(RR)=\dfrac{4}{10}\times\dfrac39=\dfrac{12}{90}\) and \(P(BB)=\dfrac{6}{10}\times\dfrac59=\dfrac{30}{90}\).", r"Add: \(\dfrac{42}{90}\)."], r"\(\dfrac{7}{15}\)")])
# statistics
add(None, [(r"Seven numbers have a mean of \(9\). Six of them are \(4,\ 7,\ 8,\ 9,\ 12,\ 15\). Find the seventh number.", 2, '')],
    [([r"Total \(=7\times9=63\). The six known numbers add to \(55\).", r"Seventh number \(=63-55\)."], r"\(8\)")])
add(r"Consider the data set \(2,\ 5,\ 6,\ 7,\ 9,\ 10,\ 11,\ 35\).",
    [(r"Find the interquartile range.", 2, ''),
     (r"Show that \(35\) is an outlier.", 2, '')],
    [([r"Lower half: \(2, 5, 6, 7\), so \(Q_1=\dfrac{5+6}{2}=5.5\). Upper half: \(9, 10, 11, 35\), so \(Q_3=\dfrac{10+11}{2}=10.5\).", r"\(IQR=10.5-5.5\)."], r"\(5\)"),
     ([r"Upper fence \(=Q_3+1.5\times IQR=10.5+7.5=18\).", r"\(35>18\), so \(35\) is an outlier."], r"shown")])
# similarity, proportion, polynomials
add(None, [(r"Two similar triangles have corresponding sides in the ratio \(3:5\). The area of the smaller triangle is \(27\ \text{cm}^2\). Find the area of the larger triangle.", 3, '')],
    [([r"Area ratio \(=3^2:5^2=9:25\).", r"\(27\div9=3\), so the larger area \(=3\times25\)."], r"\(75\ \text{cm}^2\)")])
add(None, [(r"\(y\) is directly proportional to the square of \(x\). When \(x=3\), \(y=18\). Find \(y\) when \(x=5\).", 3, '')],
    [([r"\(y=kx^2\): \(18=k(9)\), so \(k=2\).", r"\(y=2(5)^2\)."], r"\(y=50\)")])
add(r"Let \(P(x)=x^3-4x^2+x+6\).",
    [(r"Show that \((x-2)\) is a factor of \(P(x)\).", 2, ''),
     (r"Hence factorise \(P(x)\) completely.", 3, '')],
    [([r"\(P(2)=8-16+2+6=0\).", r"The remainder is zero, so \((x-2)\) is a factor (factor theorem)."], r"shown"),
     ([r"Divide: \(x^3-4x^2+x+6=(x-2)\left(x^2-2x-3\right)\).", r"Factorise the quadratic: \(x^2-2x-3=(x-3)(x+1)\)."], r"\((x-2)(x-3)(x+1)\)")])

SA = [dict(intro=i, parts=[(s, m, S[f'{n}{"abcdefgh"[k]}'][1], 'authored') for k, (s, m, _f) in enumerate(ps)]) for n, (i, ps) in enumerate(G, 11)]
PAPER = dict(code='', kind='Comprehensive Test', sub='', minutes=60, mc=MC, sa=SA)
PAPERS = [PAPER]
SOLUTIONS = {'': S}
