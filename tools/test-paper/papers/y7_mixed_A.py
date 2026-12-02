"""Year 7 mixed-chapter test A (2026-12-02): 10 MC + 30 written parts = 40 items, 60 minutes.
Real school-exam questions from the bank (Willoughby, Killara, Sydney Grammar, Chatswood, Manly, Hornsby, Form II),
one or more per chapter: whole numbers, factors & primes, algebra, fractions, decimals, percentages, integers,
equations, measurement, angles, probability. Wording tidied; every answer re-computed."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import bankkit as B

YEAR = 'Year 7'
SLUG = 'Y7_Mixed_A'
TOPICS = ['Whole numbers &amp; order of operations', 'Factors, multiples &amp; powers', 'Algebra: simplify &amp; expand',
          'Fractions', 'Decimals', 'Percentages', 'Integers', 'Equations', 'Perimeter, area &amp; units',
          'Angles in triangles', 'Probability']
KEY_IDEAS = [
    r"<b>Order of operations:</b> brackets, then powers, then × ÷ (left to right), then + −.",
    r"<b>HCF/LCM:</b> HCF = biggest number that divides both; LCM = smallest number both divide into. A number is divisible by 3 if its digits add to a multiple of 3.",
    r"<b>Algebra:</b> only like terms combine; expand by multiplying every term inside the bracket.",
    r"<b>Fractions:</b> common denominator to add/subtract; multiply tops and bottoms; divide = multiply by the flipped fraction; change mixed numbers to improper first.",
    r"<b>Decimals:</b> line up the decimal points to add/subtract; multiply as whole numbers then place the point; to divide, make the divisor a whole number first.",
    r"<b>Percentages:</b> \(1\%=\dfrac{1}{100}\); 'of' means multiply; for 'then' problems, work out one step at a time.",
    r"<b>Integers:</b> same signs multiply to positive, different signs to negative; subtracting a negative adds.",
    r"<b>Equations:</b> do the same to both sides; undo the last operation first; check by substituting.",
    r"<b>Measurement:</b> perimeter = distance around; triangle area \(=\dfrac12\times\text{base}\times\text{height}\); 1 km = 1000 m = 100 000 cm.",
    r"<b>Angles:</b> angles in a triangle add to \(180^\circ\); an exterior angle = the sum of the two opposite interior angles; base angles of an isosceles triangle are equal.",
    r"<b>Probability:</b> \(P=\dfrac{\text{favourable outcomes}}{\text{total outcomes}}\); \(P(\text{not})=1-P\).",
]

MC_IDS = ['wghs-y7-2013-t3-n-q9',          # whole numbers
          'hghs2026-y7c2-q3',              # factors & multiples
          'wghs-y7-2013-t3-a-q5a',         # algebra
          'y7-killara-23-t4b-q14',         # fractions
          'wghs-y7-2015-t3-s1-q10',        # decimals
          'wghs-y7-2013-t3-n-q12',         # percentages
          'sgs2020-y7-q1bi',               # integers
          'y7-killara-23-t4b-q18a',        # equations
          'y7-killara-23-t4b-q28',         # measurement
          't3-2022-y7-pa-q6']              # angles

N = None
GROUPS = [
 (N, [('y7-killara-23-t4b-q7', N, N, N, N)]),
 (N, [('wghs-y7-2013-t3-n-q18', r"Evaluate \(11-(8-3)\times2+25\div5\), showing your working.", N, N, N)]),
 (r"Consider the numbers \(24\) and \(60\).",
  [('manly2022-y7-frac-q2a', r"Find the highest common factor (HCF) of \(24\) and \(60\).", N, N, N),
   ('manly2022-y7-frac-q2b', r"Find the lowest common multiple (LCM) of \(24\) and \(60\).", N, N, N)]),
 (N, [('hghs2026-y7c2-q4a', N, N, N, N)]),
 (N, [('form2hy2022-q2ai', N, N, N, N)]),
 (N, [('wghs-y7-2013-t3-a-q6', N, N, N, N)]),
 (N, [('y7-killara-23-t4b-q26', N, N, N, N)]),
 (N, [('manly2022-y7-frac-q3i', N, N, N, N)]),
 (N, [('manly2022-y7-frac-q3iv', N, N, N, N)]),
 (N, [('chs2023ass2-q13b', r"Evaluate \(1\dfrac{1}{10}\times1\dfrac{3}{5}\), giving your answer in simplest form.", N, N, N)]),
 (N, [('chs2023ass2-q19', N, N, N, N)]),
 (N, [('wghs-y7-2015-t3-s3-q12c', N, N, N, N)]),
 (N, [('wghs-y7-2015-t3-s3-q13c', N, N, N, N)]),
 (N, [('wghs-y7-2015-t3-s3-q15', N, N, N, N)]),
 (N, [('sgs2020-y7-q1f', N, N, N, N)]),
 (N, [('hghs-y7-t4-2021-q21a', N, N, N, N)]),
 (N, [('y7-ap-set01-q05', N, N, N, N)]),
 (N, [('sgs2020-y7-q3b', N, N, N, N)]),
 (N, [('y7-killara-23-t4b-q18b', N, N, N, N)]),
 (N, [('y7-killara-23-t4b-q18c', N, N, N, N)]),
 (N, [('sgs2020-y7-q3cii', N, N, N, N)]),
 (N, [('y7-killara-23-t4b-q6', N, N, N, N)]),
 (N, [('y7-killara-23-t4b-q19', N, N, N, N)]),
 (N, [('sgs2020-y7-q6a', N, N, N, N)]),
 (N, [('wghs-y7-2015-t3-s2-q7a', N, N, N, N)]),
 (N, [('wghs-y7-2015-t3-s2-q7e', N, N, N, N)]),
 (N, [('wghs-y7-2015-t3-s2-q7f', N, N, N, N)]),
 (r"The whole numbers from \(1\) to \(25\) inclusive are written on cards and placed in a bag. One card is drawn at random.",
  [('sgs2020-y7-q5aii', r"Find the probability that the number on the card is divisible by \(4\).", N, N, N),
   ('sgs2020-y7-q5aiii', r"Find the probability that the number on the card is not divisible by \(4\).", N, N, N)]),
]
_MC, _SA, _SOL = B.build(MC_IDS, GROUPS)
PAPER = dict(code='', kind='Comprehensive Test', sub='', minutes=60, mc=_MC, sa=_SA)
PAPERS = [PAPER]
SOLUTIONS = {'': _SOL}
