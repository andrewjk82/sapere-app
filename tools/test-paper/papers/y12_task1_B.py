"""Year 12 Mathematics Advanced — Assessment Task 1 practice paper B (2026-12-01): a little harder than A,
same scope (probability & data; trig graphs, transformations & modelling; differential calculus).
All questions are newly authored; every answer was re-computed with sympy/numpy (see the build notes)."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from y12_task1_A import TOPICS as TOPICS, KEY_IDEAS as KEY_IDEAS   # same scope, same key ideas

YEAR = 'Year 12'
SLUG = 'Y12_Advanced_Task1_B'

# ------------------------------------------------------------------ Section I
MC = [
 (r"Events \(A\) and \(B\) satisfy \(P(A)=0.6\), \(P(B)=0.5\) and \(P(A\cup B)=0.8\). What is \(P(A|B)\)?",
  [r"\(0.5\)", r"\(0.75\)", r"\(0.3\)", r"\(0.6\)"], 3, 'authored', ''),
 (r"A bag contains \(4\) red and \(6\) blue counters. Two counters are drawn at random without replacement. What is the probability that they are different colours?",
  [r"\(\dfrac{12}{25}\)", r"\(\dfrac{2}{5}\)", r"\(\dfrac{8}{15}\)", r"\(\dfrac{4}{15}\)"], 2, 'authored', ''),
 (r"A data set has lower quartile \(12\) and upper quartile \(20\). Which of the following values would be classed as an outlier?",
  [r"\(5\)", r"\(20\)", r"\(31\)", r"\(33\)"], 3, 'authored', ''),
 (r"What are the maximum value and the period of \(y=4-3\cos\left(\dfrac{\pi x}{2}\right)\)?",
  [r"Maximum \(4\), period \(4\)", r"Maximum \(7\), period \(4\)", r"Maximum \(7\), period \(2\)", r"Maximum \(1\), period \(4\)"], 1, 'authored', ''),
 (r"The graph of \(y=f(x)\) has a turning point at \((2,-3)\). Where is the corresponding point on the graph of \(y=-2f(x+1)+4\)?",
  [r"\((1,10)\)", r"\((3,10)\)", r"\((1,-2)\)", r"\((3,-2)\)"], 0, 'authored', ''),
 (r"How many solutions does \(|2\cos x-1|=1\) have for \(0\le x\le2\pi\)?",
  [r"\(2\)", r"\(3\)", r"\(4\)", r"\(5\)"], 2, 'authored', ''),
 (r"What is the derivative of \(x^2e^{3x}\)?",
  [r"\(2xe^{3x}\)", r"\(xe^{3x}(3x+2)\)", r"\(3x^2e^{3x}\)", r"\(e^{3x}(2x+3)\)"], 1, 'authored', ''),
 (r"What is the derivative of \(\ln(\cos2x)\)?",
  [r"\(2\tan2x\)", r"\(\tan2x\)", r"\(\dfrac{1}{\cos2x}\)", r"\(-2\tan2x\)"], 3, 'authored', ''),
 (r"What is the derivative of \(\dfrac{x^2+1}{e^{x}}\)?",
  [r"\(-(x-1)^2e^{-x}\)", r"\((x+1)^2e^{-x}\)", r"\(2xe^{-x}\)", r"\(\left(x^2+2x+1\right)e^{-x}\)"], 0, 'authored', ''),
 (r"What is the gradient of the tangent to \(y=x\ln x\) at the point where \(x=e\)?",
  [r"\(1\)", r"\(e\)", r"\(2\)", r"\(e+1\)"], 2, 'authored', ''),
]

S = {}
S['m1'] = ([r"\(P(A\cap B)=P(A)+P(B)-P(A\cup B)=0.6+0.5-0.8=0.3\).", r"\(P(A|B)=\dfrac{P(A\cap B)}{P(B)}=\dfrac{0.3}{0.5}\)."], None)
S['m2'] = ([r"Different colours: red then blue or blue then red.", r"\(\dfrac{4}{10}\times\dfrac{6}{9}+\dfrac{6}{10}\times\dfrac{4}{9}=\dfrac{24}{90}+\dfrac{24}{90}=\dfrac{48}{90}\)."], None)
S['m3'] = ([r"\(IQR=20-12=8\), so \(1.5\times IQR=12\).", r"Outlier fences: \(12-12=0\) and \(20+12=32\). Only \(33\) lies outside them."], None)
S['m4'] = ([r"The maximum of \(-3\cos(\cdot)\) is \(+3\) (when \(\cos=-1\)), so the maximum is \(4+3=7\).", r"Period \(=\dfrac{2\pi}{\pi/2}=4\)."], None)
S['m5'] = ([r"\(f(x+1)\) moves the graph left \(1\): \(x\to2-1=1\).", r"\(-2f(x)+4\): \(y\to-2(-3)+4=10\)."], None)
S['m6'] = ([r"\(2\cos x-1=1\) gives \(\cos x=1\), so \(x=0,\ 2\pi\). \(2\cos x-1=-1\) gives \(\cos x=0\), so \(x=\dfrac{\pi}{2},\ \dfrac{3\pi}{2}\).", r"That is \(4\) solutions."], None)
S['m7'] = ([r"Product rule: \(\dfrac{d}{dx}\left(x^2\right)e^{3x}+x^2\dfrac{d}{dx}\left(e^{3x}\right)=2xe^{3x}+3x^2e^{3x}\).", r"Factorise: \(xe^{3x}(2+3x)\)."], None)
S['m8'] = ([r"Chain rule: \(\dfrac{d}{dx}\ln u=\dfrac{u'}{u}\) with \(u=\cos2x\) and \(u'=-2\sin2x\).", r"\(\dfrac{-2\sin2x}{\cos2x}=-2\tan2x\)."], None)
S['m9'] = ([r"Write as \(\left(x^2+1\right)e^{-x}\) and use the product rule: \(2xe^{-x}-\left(x^2+1\right)e^{-x}\).", r"\(=e^{-x}\left(-x^2+2x-1\right)=-(x-1)^2e^{-x}\)."], None)
S['m10'] = ([r"Product rule: \(\dfrac{d}{dx}(x\ln x)=\ln x+x\cdot\dfrac1x=\ln x+1\).", r"At \(x=e\): \(\ln e+1=2\)."], None)

# ------------------------------------------------------------------ Section II
G = []   # (intro, [(stem, marks, final)])


def add(intro, parts, sols):
    n = len(G) + 11
    G.append((intro, parts))
    for k, (steps, fin) in enumerate(sols):
        S[f'{n}{"abcdefgh"[k]}'] = (steps, fin)


# ---- probability & data (12 parts)
add(r"In a group of \(60\) students, \(35\) play tennis, \(28\) swim, and \(12\) do neither.",
    [(r"How many students both play tennis and swim?", 2, ''),
     (r"A student who swims is chosen at random. What is the probability that this student also plays tennis?", 2, ''),
     (r"Two students are chosen at random, one after the other, without replacement. Find the probability that neither of them plays tennis or swims.", 3, '')],
    [([r"Students who play tennis or swim: \(60-12=48\).", r"\(n(T\cap S)=n(T)+n(S)-n(T\cup S)=35+28-48\)."], r"\(15\) students"),
     ([r"Restrict to the \(28\) swimmers; \(15\) of them also play tennis.", r"\(P(T|S)=\dfrac{15}{28}\)."], r"\(\dfrac{15}{28}\)"),
     ([r"Neither: \(12\) of the \(60\) students.", r"\(P=\dfrac{12}{60}\times\dfrac{11}{59}=\dfrac{132}{3540}\)."], r"\(\dfrac{11}{295}\)")])
add(r"Machine \(A\) makes \(60\%\) of the items in a factory and machine \(B\) makes the rest. Of the items made by \(A\), \(3\%\) are defective, and of the items made by \(B\), \(5\%\) are defective. An item is chosen at random.",
    [(r"Find the probability that the item is defective.", 2, ''),
     (r"Given that the item is defective, find the probability that it was made by machine \(A\).", 3, '')],
    [([r"Draw a tree: \(P(A\text{ and defective})=0.6\times0.03=0.018\); \(P(B\text{ and defective})=0.4\times0.05=0.020\).", r"Add the two branches: \(0.018+0.020\)."], r"\(0.038\)"),
     ([r"\(P(A|D)=\dfrac{P(A\cap D)}{P(D)}=\dfrac{0.018}{0.038}\).", r"Simplify: \(\dfrac{18}{38}=\dfrac{9}{19}\approx0.474\)."], r"\(\dfrac{9}{19}\approx0.474\)")])
add(r"Elena makes a free throw with probability \(0.7\) on each attempt, independently. She takes \(3\) free throws.",
    [(r"Find the probability that she makes exactly two of them.", 2, ''),
     (r"Find the probability that she makes at least one of them.", 2, '')],
    [([r"Exactly two: three possible positions for the miss, each with probability \(0.7\times0.7\times0.3\).", r"\(3\times0.49\times0.3=0.441\)."], r"\(0.441\)"),
     ([r"'At least one' is the complement of 'none': \(P(\text{none})=0.3^3=0.027\).", r"\(1-0.027\)."], r"\(0.973\)")])
add(r"A student recorded the number of hours studied (\(x\)) and the test mark (\(y\)) for five students: \((1,40)\), \((2,48)\), \((3,55)\), \((4,61)\), \((5,71)\).",
    [(r"Find the correlation coefficient \(r\), correct to \(3\) decimal places.", 1, ''),
     (r"Find the equation of the least-squares regression line \(y=mx+c\).", 2, ''),
     (r"Use the regression line to predict the mark for a student who studied \(6\) hours. Comment on how reliable this prediction is.", 2, '')],
    [([r"Enter the data in bivariate statistics mode on the calculator.", r"\(r=0.9969\ldots\)"], r"\(r\approx0.997\)"),
     ([r"The calculator gives the gradient \(m=7.5\) and intercept \(c=32.5\)."], r"\(y=7.5x+32.5\)"),
     ([r"\(y=7.5(6)+32.5=77.5\).", r"\(x=6\) is outside the data (\(1\) to \(5\)), so this is extrapolation and may be unreliable, even though \(r\) is strong."], r"\(77.5\) marks (extrapolation, so unreliable)")])
add(r"Events \(A\) and \(B\) are independent, with \(P(A)=0.4\) and \(P(B)=0.5\).",
    [(r"Find \(P(A\cup B)\).", 2, ''),
     (r"Find \(P(A|B')\).", 2, '')],
    [([r"Independent: \(P(A\cap B)=0.4\times0.5=0.2\).", r"\(P(A\cup B)=0.4+0.5-0.2\)."], r"\(0.7\)"),
     ([r"\(B'\) is also independent of \(A\), so \(P(A|B')=P(A)\).", r"Check: \(P(A\cap B')=0.4-0.2=0.2\) and \(P(B')=0.5\), so \(\dfrac{0.2}{0.5}=0.4\)."], r"\(0.4\)")])

# ---- trigonometric graphs, transformations & modelling (13 parts)
add(None, [(r"Solve \(2\cos^2x+\cos x-1=0\) for \(0\le x\le2\pi\).", 3, '')],
    [([r"Factorise as a quadratic in \(\cos x\): \((2\cos x-1)(\cos x+1)=0\).", r"\(\cos x=\dfrac12\) gives \(x=\dfrac{\pi}{3},\ \dfrac{5\pi}{3}\); \(\cos x=-1\) gives \(x=\pi\)."], r"\(x=\dfrac{\pi}{3},\ \pi,\ \dfrac{5\pi}{3}\)")])
add(None, [(r"Solve \(\sin\left(2x-\dfrac{\pi}{3}\right)=\dfrac{\sqrt3}{2}\) for \(0\le x\le\pi\).", 3, '')],
    [([r"Let \(u=2x-\dfrac{\pi}{3}\). For \(0\le x\le\pi\), \(-\dfrac{\pi}{3}\le u\le\dfrac{5\pi}{3}\).", r"\(\sin u=\dfrac{\sqrt3}{2}\) gives \(u=\dfrac{\pi}{3},\ \dfrac{2\pi}{3}\) in this range.", r"\(x=\dfrac{u+\pi/3}{2}\): \(x=\dfrac{\pi}{3},\ \dfrac{\pi}{2}\)."], r"\(x=\dfrac{\pi}{3},\ \dfrac{\pi}{2}\)")])
add(None, [(r"Solve \(2\sin\left(\dfrac{x}{2}\right)=-1\) for \(0\le x\le4\pi\).", 3, '')],
    [([r"\(\sin\dfrac{x}{2}=-\dfrac12\). Let \(u=\dfrac{x}{2}\), so \(0\le u\le2\pi\).", r"\(u=\dfrac{7\pi}{6},\ \dfrac{11\pi}{6}\), so \(x=2u\)."], r"\(x=\dfrac{7\pi}{3},\ \dfrac{11\pi}{3}\)")])
add(r"The graph of \(y=f(x)\) passes through \(A(-2,4)\) and has a horizontal asymptote \(y=1\). The graph of \(y=g(x)\) is given by \(g(x)=-f(2x)+3\).",
    [(r"Find the image of \(A\) on the graph of \(y=g(x)\).", 2, ''),
     (r"Write down the equation of the horizontal asymptote of \(y=g(x)\).", 1, '')],
    [([r"\(f(2x)\) halves the \(x\)-coordinate: \(-2\to-1\).", r"\(-f+3\): \(y=4\to-4+3=-1\)."], r"\((-1,-1)\)"),
     ([r"The asymptote \(y=1\) is only affected by the vertical changes: \(-1+3\)."], r"\(y=2\)")])
add(None, [(r"The graph of \(y=x^2-4x+1\) is obtained from \(y=x^2\) by translating it \(a\) units to the right and \(b\) units down. Find \(a\) and \(b\).", 2, '')],
    [([r"Complete the square: \(x^2-4x+1=(x-2)^2-4+1=(x-2)^2-3\).", r"Compare with \((x-a)^2-b\)."], r"\(a=2,\ b=3\)")])
add(None, [(r"The graph of \(y=\dfrac1x\) is dilated horizontally by a factor of \(3\), then translated \(2\) units up. Find the equation of the resulting graph.", 2, '')],
    [([r"Horizontal dilation by a factor of \(3\) replaces \(x\) by \(\dfrac x3\): \(y=\dfrac{1}{x/3}=\dfrac3x\).", r"Translate up \(2\): add \(2\)."], r"\(y=\dfrac3x+2\)")])
add(r"The depth of water in a harbour is modelled by \(h(t)=2.5+1.5\cos\left(\dfrac{\pi t}{6}\right)\) metres, where \(t\) is the number of hours after midnight.",
    [(r"What are the maximum and minimum depths of the water?", 2, ''),
     (r"What is the time between consecutive high tides?", 1, ''),
     (r"At what times during the first \(12\) hours is the depth \(3.25\) m?", 3, '')],
    [([r"The centre line is \(2.5\) and the amplitude is \(1.5\).", r"Maximum \(=2.5+1.5=4\); minimum \(=2.5-1.5=1\)."], r"maximum \(4\) m, minimum \(1\) m"),
     ([r"Period \(=\dfrac{2\pi}{\pi/6}=12\)."], r"\(12\) hours"),
     ([r"Solve \(2.5+1.5\cos\dfrac{\pi t}{6}=3.25\): \(\cos\dfrac{\pi t}{6}=0.5\).", r"For \(0\le t\le12\): \(\dfrac{\pi t}{6}=\dfrac{\pi}{3}\) or \(\dfrac{5\pi}{3}\).", r"\(t=2\) or \(t=10\)."], r"\(t=2\) and \(t=10\) (2 am and 10 am)")])
add(r"The temperature in a greenhouse is modelled by \(T(t)=18+6\sin\left(\dfrac{\pi(t-9)}{12}\right)\) degrees Celsius, where \(t\) is the number of hours after midnight and \(0\le t\le24\).",
    [(r"Find the maximum temperature and the time at which it occurs.", 2, ''),
     (r"Between which times is the temperature above \(21^\circ\text{C}\)?", 3, ''),
     (r"Find the minimum temperature and the first time at which it occurs.", 1, '')],
    [([r"The maximum occurs when \(\sin(\cdot)=1\): \(\dfrac{\pi(t-9)}{12}=\dfrac\pi2\), so \(t-9=6\) and \(t=15\).", r"\(T_{\max}=18+6=24\)."], r"\(24^\circ\text{C}\) at \(t=15\) (3 pm)"),
     ([r"\(T>21\) means \(\sin\dfrac{\pi(t-9)}{12}>\dfrac12\).", r"Let \(u=\dfrac{\pi(t-9)}{12}\): \(\dfrac\pi6<u<\dfrac{5\pi}{6}\), so \(2<t-9<10\).", r"\(11<t<19\)."], r"between \(11\) am and \(7\) pm"),
     ([r"The minimum occurs when \(\sin(\cdot)=-1\): \(\dfrac{\pi(t-9)}{12}=-\dfrac\pi2\), so \(t=3\).", r"\(T_{\min}=18-6=12\)."], r"\(12^\circ\text{C}\) at \(t=3\) (3 am)")])

# ---- differential calculus (15 parts)
for stem, m, steps, fin in [
    (r"Differentiate \(e^{2x}\sin3x\).", 2, [r"Product rule with \(u=e^{2x}\) (\(u'=2e^{2x}\)) and \(v=\sin3x\) (\(v'=3\cos3x\)).", r"\(2e^{2x}\sin3x+3e^{2x}\cos3x\)."], r"\(e^{2x}(2\sin3x+3\cos3x)\)"),
    (r"Differentiate \(\ln\left(\dfrac{2x+1}{x-3}\right)\), leaving your answer as a single fraction.", 3, [r"Split the log: \(\ln(2x+1)-\ln(x-3)\).", r"Differentiate: \(\dfrac{2}{2x+1}-\dfrac{1}{x-3}\).", r"Common denominator: \(\dfrac{2(x-3)-(2x+1)}{(2x+1)(x-3)}\)."], r"\(-\dfrac{7}{(2x+1)(x-3)}\)"),
    (r"Differentiate \(\cos^3(2x)\).", 2, [r"Chain rule twice: outer power \(3\cos^2(2x)\), then \(-\sin(2x)\), then the inner derivative \(2\)."], r"\(-6\cos^2(2x)\sin(2x)\)"),
    (r"Differentiate \(x^2\sqrt{1-x}\), simplifying your answer.", 3, [r"Product rule: \(2x\sqrt{1-x}+x^2\cdot\dfrac{-1}{2\sqrt{1-x}}\).", r"Common denominator \(2\sqrt{1-x}\): \(\dfrac{4x(1-x)-x^2}{2\sqrt{1-x}}\)."], r"\(\dfrac{x(4-5x)}{2\sqrt{1-x}}\)"),
    (r"Show that the derivative of \(\dfrac{\sin x}{1+\cos x}\) is \(\dfrac{1}{1+\cos x}\).", 3, [r"Quotient rule: \(\dfrac{\cos x(1+\cos x)-\sin x(-\sin x)}{(1+\cos x)^2}\).", r"Numerator: \(\cos x+\cos^2x+\sin^2x=\cos x+1\).", r"Cancel one factor of \((1+\cos x)\)."], r"shown"),
    (r"Let \(f(x)=\dfrac{e^x}{x^2+1}\). Find the exact value of \(f'(0)\).", 2, [r"Quotient rule: \(f'(x)=\dfrac{e^x(x^2+1)-e^x(2x)}{(x^2+1)^2}=\dfrac{e^x(x-1)^2}{(x^2+1)^2}\).", r"\(f'(0)=\dfrac{1\times1}{1}\)."], r"\(1\)"),
    (r"Find the equation of the tangent to \(y=e^{2x}-x\) at the point where \(x=0\).", 3, [r"\(\dfrac{dy}{dx}=2e^{2x}-1\), so at \(x=0\) the gradient is \(1\).", r"\(y(0)=1\), so the point is \((0,1)\).", r"\(y-1=1(x-0)\)."], r"\(y=x+1\)"),
    (r"Find the equation of the normal to \(y=\ln\left(x^2+1\right)\) at the point where \(x=1\).", 3, [r"\(\dfrac{dy}{dx}=\dfrac{2x}{x^2+1}=1\) at \(x=1\), so the normal has gradient \(-1\).", r"The point is \((1,\ln2)\): \(y-\ln2=-(x-1)\)."], r"\(y=-x+1+\ln2\)"),
]:
    add(None, [(stem, m, '')], [(steps, fin)])

add(r"Consider the curve \(f(x)=x^3-6x^2+9x+1\).",
    [(r"Find the coordinates of the stationary points and determine their nature.", 3, ''),
     (r"Find the coordinates of the point of inflection.", 2, ''),
     (r"For what values of \(x\) is the curve increasing?", 1, ''),
     (r"Find the greatest and least values of \(f(x)\) on the domain \(0\le x\le4\).", 2, '')],
    [([r"\(f'(x)=3x^2-12x+9=3(x-1)(x-3)=0\), so \(x=1\) or \(x=3\).", r"\(f(1)=5\) and \(f(3)=1\). \(f''(x)=6x-12\).", r"\(f''(1)=-6<0\): maximum. \(f''(3)=6>0\): minimum."], r"maximum \((1,5)\); minimum \((3,1)\)"),
     ([r"\(f''(x)=6x-12=0\) at \(x=2\), and \(f''\) changes sign there.", r"\(f(2)=8-24+18+1=3\)."], r"\((2,3)\)"),
     ([r"Increasing where \(f'(x)=3(x-1)(x-3)>0\), which is outside the roots."], r"\(x<1\) or \(x>3\)"),
     ([r"Compare the stationary values and the end points: \(f(0)=1\), \(f(1)=5\), \(f(3)=1\), \(f(4)=5\)."], r"greatest \(5\), least \(1\)")])
add(r"A closed cylindrical can has volume \(500\ \text{cm}^3\), radius \(r\) cm and height \(h\) cm.",
    [(r"Show that the surface area of the can is \(S=2\pi r^2+\dfrac{1000}{r}\).", 2, ''),
     (r"Find the value of \(r\) that minimises \(S\), correct to \(2\) decimal places, and show that it is a minimum.", 3, ''),
     (r"Find the minimum surface area, correct to the nearest \(\text{cm}^2\).", 1, '')],
    [([r"\(V=\pi r^2h=500\), so \(h=\dfrac{500}{\pi r^2}\).", r"\(S=2\pi r^2+2\pi rh=2\pi r^2+2\pi r\times\dfrac{500}{\pi r^2}=2\pi r^2+\dfrac{1000}{r}\)."], r"shown"),
     ([r"\(\dfrac{dS}{dr}=4\pi r-\dfrac{1000}{r^2}=0\), so \(r^3=\dfrac{250}{\pi}\) and \(r=4.30\).", r"\(\dfrac{d^2S}{dr^2}=4\pi+\dfrac{2000}{r^3}>0\) for \(r>0\), so it is a minimum."], r"\(r\approx4.30\) cm"),
     ([r"\(S=2\pi(4.30)^2+\dfrac{1000}{4.30}\approx116.2+232.5\)."], r"\(\approx349\ \text{cm}^2\)")])

PAPER = dict(code='', kind='Advanced · Assessment Task 1', sub='', minutes=55, mc=MC,
             sa=[dict(intro=i, parts=[(s, m, f, 'authored') for (s, m, f) in ps]) for (i, ps) in G])
PAPERS = [PAPER]
# fill the written finals from the solution table
_fin = {}
for _n, (_i, _ps) in enumerate(G, 11):
    pass
for _qi, _q in enumerate(PAPER['sa']):
    _n = 11 + _qi
    _q['parts'] = [(s, m, S[f'{_n}{"abcdefgh"[k]}'][1], src) for k, (s, m, f, src) in enumerate(_q['parts'])]
SOLUTIONS = {'': S}
