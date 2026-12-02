"""Year 7 mixed-chapter test B (2026-12-02): same chapters/format as A (10 MC + 30 written parts, 60 minutes),
a little harder (multi-step and word problems). Newly authored; every answer re-computed (python/sympy)."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from y7_mixed_A import TOPICS, KEY_IDEAS

YEAR = 'Year 7'
SLUG = 'Y7_Mixed_B'

MC = [
 (r"Evaluate \(36-4\times(2+5)+18\div3\).", [r"\(14\)", r"\(52\)", r"\(8\)", r"\(20\)"], 0, 'authored', ''),
 (r"What is the smallest number that is divisible by \(4\), \(6\) and \(10\)?", [r"\(20\)", r"\(24\)", r"\(60\)", r"\(120\)"], 2, 'authored', ''),
 (r"Simplify \(3(2a+b)-2(a-4b)\).", [r"\(4a-5b\)", r"\(4a+11b\)", r"\(4a-b\)", r"\(8a+11b\)"], 1, 'authored', ''),
 (r"Evaluate \(2\dfrac{1}{3}-\dfrac{5}{6}\).", [r"\(1\dfrac{1}{2}\)", r"\(1\dfrac{1}{3}\)", r"\(1\dfrac{5}{6}\)", r"\(\dfrac{4}{3}\)"], 0, 'authored', ''),
 (r"Calculate \(0.72\div0.08\).", [r"\(0.9\)", r"\(90\)", r"\(9\)", r"\(0.09\)"], 2, 'authored', ''),
 (r"A jacket costing \(\$80\) is reduced by \(15\%\). What is the sale price?", [r"\(\$65\)", r"\(\$68\)", r"\(\$72\)", r"\(\$12\)"], 1, 'authored', ''),
 (r"Evaluate \((-4)\times(-3)-(-8)\div2\).", [r"\(8\)", r"\(16\)", r"\(-16\)", r"\(10\)"], 1, 'authored', ''),
 (r"Solve \(3(x-2)=2x+5\).", [r"\(x=1\)", r"\(x=3\)", r"\(x=7\)", r"\(x=11\)"], 3, 'authored', ''),
 (r"A rectangle has a perimeter of \(36\) cm and its length is twice its width. What is its area?", [r"\(72\ \text{cm}^2\)", r"\(36\ \text{cm}^2\)", r"\(54\ \text{cm}^2\)", r"\(108\ \text{cm}^2\)"], 0, 'authored', ''),
 (r"In triangle \(ABC\), \(\angle A\) is twice the size of \(\angle B\) and \(\angle C=60^\circ\). What is the size of \(\angle A\)?", [r"\(40^\circ\)", r"\(60^\circ\)", r"\(70^\circ\)", r"\(80^\circ\)"], 3, 'authored', ''),
]
S = {}
S['m1'] = ([r"Brackets first: \(2+5=7\). Then multiply and divide: \(4\times7=28\) and \(18\div3=6\).", r"\(36-28+6=14\)."], None)
S['m2'] = ([r"Look for the lowest common multiple (LCM) of \(4\), \(6\) and \(10\).", r"Multiples of \(10\): \(10, 20, 30, 40, 50, 60\). The first one divisible by both \(4\) and \(6\) is \(60\)."], None)
S['m3'] = ([r"Expand: \(3(2a+b)=6a+3b\) and \(-2(a-4b)=-2a+8b\).", r"Collect like terms: \(6a-2a=4a\) and \(3b+8b=11b\)."], None)
S['m4'] = ([r"Write as improper fractions with denominator \(6\): \(2\dfrac13=\dfrac{14}{6}\).", r"\(\dfrac{14}{6}-\dfrac{5}{6}=\dfrac{9}{6}=1\dfrac12\)."], None)
S['m5'] = ([r"Multiply both numbers by \(100\) so the divisor is a whole number: \(72\div8\).", r"\(72\div8=9\)."], None)
S['m6'] = ([r"\(15\%\) of \(\$80=0.15\times80=\$12\).", r"Sale price \(=80-12=\$68\)."], None)
S['m7'] = ([r"\((-4)\times(-3)=12\) (negative × negative = positive) and \((-8)\div2=-4\).", r"\(12-(-4)=12+4=16\)."], None)
S['m8'] = ([r"Expand: \(3x-6=2x+5\).", r"Subtract \(2x\): \(x-6=5\), so \(x=11\)."], None)
S['m9'] = ([r"Let the width be \(w\); length \(=2w\). Perimeter: \(2(w+2w)=36\), so \(6w=36\) and \(w=6\).", r"Length \(=12\). Area \(=6\times12=72\ \text{cm}^2\)."], None)
S['m10'] = ([r"\(\angle A+\angle B=180^\circ-60^\circ=120^\circ\), and \(\angle A=2\angle B\).", r"\(3\angle B=120^\circ\), so \(\angle B=40^\circ\) and \(\angle A=80^\circ\)."], None)

G = []


def add(intro, parts, sols):
    n = len(G) + 11
    G.append((intro, parts))
    for k, (steps, fin) in enumerate(sols):
        S[f'{n}{"abcdefgh"[k]}'] = (steps, fin)


# whole numbers
add(None, [(r"A school hires \(12\) buses, each with \(48\) seats. On the day of the excursion, \(37\) seats are empty. How many students travel on the buses?", 2, '')],
    [([r"Total seats: \(12\times48=576\).", r"Students travelling \(=576-37\)."], r"\(539\) students")])
add(None, [(r"Evaluate \(5+2\times\left(18-3\times4\right)^2\div6\), showing your working.", 2, '')],
    [([r"Inside the bracket: \(3\times4=12\), then \(18-12=6\).", r"Power: \(6^2=36\). Then \(2\times36=72\) and \(72\div6=12\).", r"\(5+12=17\)."], r"\(17\)")])
# factors
add(None, [(r"Write \(84\) as a product of prime factors in index form.", 2, ''),
           (r"Find the highest common factor (HCF) of \(84\) and \(120\).", 1, ''),
           (r"Find the lowest common multiple (LCM) of \(84\) and \(120\).", 2, '')],
    [([r"Divide by primes: \(84=2\times42=2\times2\times21=2\times2\times3\times7\)."], r"\(84=2^2\times3\times7\)"),
     ([r"\(84=2^2\times3\times7\) and \(120=2^3\times3\times5\).", r"HCF: take the lowest power of each common prime: \(2^2\times3=12\)."], r"\(12\)"),
     ([r"LCM: take the highest power of every prime that appears: \(2^3\times3\times5\times7\).", r"\(8\times3\times5\times7=840\)."], r"\(840\)")])
# algebra
add(None, [(r"Expand and simplify \(5(2x-3)-3(x-4)\).", 2, '')],
    [([r"Expand: \(5(2x-3)=10x-15\) and \(-3(x-4)=-3x+12\).", r"Collect: \(10x-3x=7x\) and \(-15+12=-3\)."], r"\(7x-3\)")])
add(None, [(r"Find the value of \(3x^2-2xy\) when \(x=-2\) and \(y=5\).", 2, '')],
    [([r"\(x^2=(-2)^2=4\), so \(3x^2=12\).", r"\(2xy=2\times(-2)\times5=-20\), so \(-2xy=+20\).", r"\(12+20=32\)."], r"\(32\)")])
add(None, [(r"Simplify \(\dfrac{12ab}{18a}\).", 2, '')],
    [([r"Divide the numbers by their highest common factor \(6\): \(\dfrac{2b}{3}\times\dfrac{a}{a}\).", r"The \(a\)'s cancel."], r"\(\dfrac{2b}{3}\)")])
# fractions
add(None, [(r"Evaluate \(\dfrac{3}{4}+\dfrac{5}{6}-\dfrac{1}{3}\), giving your answer in simplest form.", 2, '')],
    [([r"Common denominator \(12\): \(\dfrac{9}{12}+\dfrac{10}{12}-\dfrac{4}{12}\).", r"\(=\dfrac{15}{12}=\dfrac{5}{4}=1\dfrac14\)."], r"\(1\dfrac14\)")])
add(None, [(r"Evaluate \(2\dfrac{2}{5}\div1\dfrac{1}{5}\).", 2, '')],
    [([r"Change to improper fractions: \(\dfrac{12}{5}\div\dfrac{6}{5}\).", r"Multiply by the flipped fraction: \(\dfrac{12}{5}\times\dfrac{5}{6}=\dfrac{60}{30}\)."], r"\(2\)")])
add(None, [(r"Mia read \(\dfrac25\) of a book on Saturday and \(\dfrac13\) of the book on Sunday. What fraction of the book is left to read?", 2, '')],
    [([r"Fraction read: \(\dfrac25+\dfrac13=\dfrac{6}{15}+\dfrac{5}{15}=\dfrac{11}{15}\).", r"Fraction left \(=1-\dfrac{11}{15}=\dfrac{4}{15}\)."], r"\(\dfrac{4}{15}\)")])
add(None, [(r"Tom spent \(\dfrac14\) of his money on lunch, then \(\dfrac23\) of what was left on a book. He had \(\$15\) left. How much money did he start with?", 3, '')],
    [([r"After lunch he has \(\dfrac34\) left. He spends \(\dfrac23\) of that on the book: \(\dfrac23\times\dfrac34=\dfrac12\) of his money.", r"So he has \(\dfrac34-\dfrac12=\dfrac14\) of his money left, and this is \(\$15\).", r"Starting amount \(=4\times15\)."], r"\(\$60\)")])
# decimals
add(None, [(r"Calculate \(12.4\times0.35\).", 2, '')],
    [([r"Multiply as whole numbers: \(124\times35=4340\).", r"There are \(1+2=3\) decimal places in the question, so the answer is \(4.340\)."], r"\(4.34\)")])
add(None, [(r"Calculate \(7.8\div0.12\).", 2, '')],
    [([r"Multiply both numbers by \(100\): \(780\div12\).", r"\(780\div12=65\)."], r"\(65\)")])
add(None, [(r"Anna buys \(3\) notebooks at \(\$2.85\) each and a pen for \(\$1.65\). She pays with a \(\$20\) note. How much change does she receive?", 3, '')],
    [([r"Notebooks: \(3\times2.85=\$8.55\).", r"Total cost \(=8.55+1.65=\$10.20\).", r"Change \(=20-10.20\)."], r"\(\$9.80\)")])
# percentages
add(None, [(r"Express \(36\) out of \(80\) as a percentage.", 2, '')],
    [([r"Write as a fraction: \(\dfrac{36}{80}=\dfrac{9}{20}\).", r"Multiply by \(100\%\): \(\dfrac{9}{20}\times100=45\)."], r"\(45\%\)")])
add(None, [(r"A shirt originally costs \(\$60\). It is discounted by \(25\%\), then the sale price is reduced by a further \(10\%\). What is the final price?", 3, '')],
    [([r"After \(25\%\) off: \(60\times0.75=\$45\).", r"A further \(10\%\) off \(\$45\) leaves \(90\%\): \(45\times0.9=\$40.50\)."], r"\(\$40.50\)")])
# integers
add(None, [(r"Evaluate \(-7+12-(-5)-9\).", 2, '')],
    [([r"Subtracting a negative is the same as adding: \(-(-5)=+5\).", r"\(-7+12+5-9=1\)."], r"\(1\)")])
add(None, [(r"At 6 am the temperature was \(-5^\circ\text{C}\). By noon it had risen by \(11^\circ\text{C}\). By the evening it had dropped by \(8^\circ\text{C}\). What was the evening temperature?", 2, '')],
    [([r"Noon: \(-5+11=6^\circ\text{C}\).", r"Evening: \(6-8=-2^\circ\text{C}\)."], r"\(-2^\circ\text{C}\)")])
# equations
add(None, [(r"Solve \(\dfrac{2x-3}{5}=7\).", 2, '')],
    [([r"Multiply both sides by \(5\): \(2x-3=35\).", r"Add \(3\): \(2x=38\), so \(x=19\)."], r"\(x=19\)")])
add(None, [(r"Solve \(4(x+3)=2x+20\).", 3, '')],
    [([r"Expand: \(4x+12=2x+20\).", r"Subtract \(2x\) and \(12\): \(2x=8\), so \(x=4\).", r"Check: \(4(7)=28\) and \(2(4)+20=28\) ✓."], r"\(x=4\)")])
add(None, [(r"The sum of three consecutive whole numbers is \(78\). Let the smallest be \(n\). Write an equation and solve it to find the three numbers.", 3, '')],
    [([r"The numbers are \(n\), \(n+1\) and \(n+2\), so \(n+(n+1)+(n+2)=78\).", r"\(3n+3=78\), so \(3n=75\) and \(n=25\)."], r"\(25,\ 26,\ 27\)")])
# measurement
add(None, [(r"A rectangular garden is \(12\) m long and \(8\) m wide. A path \(1\) m wide goes all the way around the outside of the garden. Find the area of the path.", 3, '')],
    [([r"Garden area \(=12\times8=96\ \text{m}^2\).", r"The outer rectangle (garden plus path) is \(14\) m by \(10\) m: \(14\times10=140\ \text{m}^2\).", r"Path area \(=140-96\)."], r"\(44\ \text{m}^2\)")])
add(None, [(r"A jug holds \(2.5\) litres of juice. How many \(250\) mL glasses can be filled from the jug?", 2, '')],
    [([r"\(2.5\ \text{L}=2.5\times1000=2500\ \text{mL}\).", r"\(2500\div250=10\)."], r"\(10\) glasses")])
add(None, [(r"A rectangular prism is \(5\) cm long, \(4\) cm wide and \(3\) cm high. Find its volume.", 2, '')],
    [([r"Volume \(=\) length \(\times\) width \(\times\) height.", r"\(5\times4\times3=60\)."], r"\(60\ \text{cm}^3\)")])
# angles
add(None, [(r"An isosceles triangle has an apex angle of \(40^\circ\). Find the size of each base angle.", 2, '')],
    [([r"The two base angles are equal and the three angles add to \(180^\circ\).", r"Base angles \(=\dfrac{180^\circ-40^\circ}{2}=\dfrac{140^\circ}{2}\)."], r"\(70^\circ\)")])
add(None, [(r"The three angles of a triangle are \(x^\circ\), \(2x^\circ\) and \(3x^\circ\). Find the value of \(x\).", 2, '')],
    [([r"Angles in a triangle add to \(180^\circ\): \(x+2x+3x=180\).", r"\(6x=180\), so \(x=30\)."], r"\(x=30\)")])
add(None, [(r"Three angles of a quadrilateral are \(85^\circ\), \(110^\circ\) and \(95^\circ\). Find the fourth angle.", 2, '')],
    [([r"Angles in a quadrilateral add to \(360^\circ\).", r"\(85+110+95=290\), so the fourth angle \(=360-290\)."], r"\(70^\circ\)")])
# probability
add(r"A bag contains \(5\) red, \(3\) blue and \(2\) green counters. One counter is drawn at random.",
    [(r"What is the probability that the counter is not blue?", 2, ''),
     (r"How many green counters must be added to the bag so that the probability of drawing a green counter is \(\dfrac12\)?", 3, '')],
    [([r"There are \(10\) counters; \(7\) of them are not blue.", r"\(P(\text{not blue})=\dfrac{7}{10}\) (or \(1-\dfrac{3}{10}\))."], r"\(\dfrac{7}{10}\)"),
     ([r"Add \(g\) green counters: green \(=2+g\), total \(=10+g\).", r"\(\dfrac{2+g}{10+g}=\dfrac12\), so \(2(2+g)=10+g\), which gives \(4+2g=10+g\) and \(g=6\).", r"Check: \(\dfrac{8}{16}=\dfrac12\) ✓."], r"\(6\) counters")])

SA = [dict(intro=i, parts=[(s, m, S[f'{n}{"abcdefgh"[k]}'][1], 'authored') for k, (s, m, _f) in enumerate(ps)]) for n, (i, ps) in enumerate(G, 11)]
PAPER = dict(code='', kind='Comprehensive Test', sub='', minutes=60, mc=MC, sa=SA)
PAPERS = [PAPER]
SOLUTIONS = {'': S}
