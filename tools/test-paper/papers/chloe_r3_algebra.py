"""Chloe Sia Kim — 4-week REVIEW set, Review 3: algebra (like terms with negatives, factorising, expanding, equations, substitution).
Built from Chloe's actual wrong answers in the daily/calc challenges (Nov–Dec 2026). Easy = same mistakes with friendlier
numbers; Hard = multi-step versions. The 'source' tag in the answer key names the mistake being reviewed. Text-only."""

YEAR = 'Year 7–8 · Review 3'
SLUG = 'Chloe_R3_Algebra'
TOPICS = ['Collecting like terms (negatives)', 'Expanding brackets', 'Expanding binomial products', 'Factorising (common factor)',
          'Factorising quadratics', 'Solving equations', 'Substitution', 'Forming equations from words']

PAPER_E = dict(
    code='Easy', kind='Review · Easy',
    title='Year 7–8 Mathematics — Review 3 (Easy)',
    sub='Algebra: like terms, brackets, factorising &amp; equations',
    mc=[
        (r"Simplify \(-2u-3v-7u-8v\).", [r"\(-9u-11v\)", r"\(9u-11v\)", r"\(-5u-11v\)", r"\(-9u-5v\)"], 0,
         'her error: like terms with negatives', r"\(-2u-7u=-9u\); \(-3v-8v=-11v\)"),
        (r"Simplify \(v-5u-2v+u\).", [r"\(-4u-v\)", r"\(-4u+v\)", r"\(-6u-v\)", r"\(-4u-3v\)"], 0,
         'her error: like terms with negatives', r"\(-5u+u=-4u\); \(v-2v=-v\)"),
        (r"Factorise \(4x+8\).", [r"\(4(x+2)\)", r"\(4(x+8)\)", r"\(8(x+4)\)", r"\(4(x+4)\)"], 0,
         'her error: factorising', r"\(4x+8=4(x+2)\)"),
        (r"Expand \(3(2x-5)\).", [r"\(6x-15\)", r"\(6x-5\)", r"\(5x-8\)", r"\(6x+15\)"], 0,
         'her error: expanding', r"\(3\times2x=6x\); \(3\times(-5)=-15\)"),
        (r"Solve \(3x+5=20\).", [r"\(x=5\)", r"\(x=15\)", r"\(x=8\)", r"\(x=6\)"], 0,
         'her error: solving equations', r"\(3x=15\), so \(x=5\)"),
        (r"Find the value of \(2a^2\) when \(a=-3\).", [r"\(18\)", r"\(-18\)", r"\(36\)", r"\(-36\)"], 0,
         'her error: substitution with negatives', r"\((-3)^2=9\); \(2\times9=18\)"),
        (r"Expand \((h-3)^2\).", [r"\(h^2-6h+9\)", r"\(h^2-9\)", r"\(h^2-6h-9\)", r"\(h^2+9\)"], 0,
         'her error: perfect squares', r"\((h-3)(h-3)=h^2-3h-3h+9=h^2-6h+9\)"),
        (r"Factorise \(x^2+7x+12\).", [r"\((x+3)(x+4)\)", r"\((x+2)(x+6)\)", r"\((x+1)(x+12)\)", r"\((x+3)(x-4)\)"], 0,
         'her error: factorising quadratics', r"Numbers with product \(12\) and sum \(7\): \(3\) and \(4\)"),
        (r"Expand \((x+4)(x-2)\).", [r"\(x^2+2x-8\)", r"\(x^2-8\)", r"\(x^2+6x-8\)", r"\(x^2-2x-8\)"], 0,
         'her error: expanding binomials', r"\(x^2-2x+4x-8=x^2+2x-8\)"),
        (r"Solve \(\dfrac{x}{4}-1=3\).", [r"\(x=16\)", r"\(x=8\)", r"\(x=12\)", r"\(x=4\)"], 0,
         'her error: solving equations', r"\(\dfrac{x}{4}=4\), so \(x=16\)"),
    ],
    sa=[
        dict(intro='Simplify.', parts=[
            (r"\(-2u-3v-7u-8v\)", 2, r"\(-9u-11v\)", 'her error: like terms with negatives'),
            (r"\(v-5u-2v+u\)", 2, r"\(-4u-v\)", 'her error: like terms with negatives'),
        ]),
        dict(intro='Factorise.', parts=[
            (r"\(6x+9\)", 1, r"\(3(2x+3)\)", 'her error: factorising'),
            (r"\(12y-18\)", 1, r"\(6(2y-3)\)", 'her error: factorising'),
            (r"\(h^2-6h+9\)", 2, r"\((h-3)(h-3)=(h-3)^2\)", 'her error: perfect squares'),
        ]),
        dict(intro='Expand and simplify where possible.', parts=[
            (r"\(4(3x-2)\)", 1, r"\(12x-8\)", 'her error: expanding'),
            (r"\((x+5)(x+2)\)", 1, r"\(x^2+2x+5x+10=x^2+7x+10\)", 'her error: expanding binomials'),
            (r"\((4x-1)(3x-2)\)", 2, r"\(12x^2-8x-3x+2=12x^2-11x+2\)", 'her error: expanding binomials'),
        ]),
        dict(intro='Factorise.', parts=[
            (r"\(x^2+9x+20\)", 2, r"Product \(20\), sum \(9\): \(4\) and \(5\). \((x+4)(x+5)\)", 'her error: factorising quadratics'),
            (r"\(w^2+15w+56\)", 2, r"Product \(56\), sum \(15\): \(7\) and \(8\). \((w+7)(w+8)\)", 'her error: factorising quadratics'),
        ]),
        dict(intro='Solve.', parts=[
            (r"\(2x+7=19\)", 1, r"\(2x=12\); \(x=6\)", 'her error: solving equations'),
            (r"\(5x-3=2x+9\)", 2, r"\(3x=12\); \(x=4\)", 'her error: solving equations'),
            (r"\(\dfrac{x}{3}+2=6\)", 1, r"\(\dfrac{x}{3}=4\); \(x=12\)", 'her error: solving equations'),
        ]),
        dict(intro=r'Let \(a=-3\) and \(b=2\). Find the value of each expression.', parts=[
            (r"\(2a^2\)", 1, r"\(2\times9=18\)", 'her error: substitution with negatives'),
            (r"\(a-3b\)", 1, r"\(-3-6=-9\)", 'her error: substitution with negatives'),
            (r"\(a^2-b^2\)", 1, r"\(9-4=5\)", 'her error: substitution with negatives'),
            (r"\(2(a+b)\)", 1, r"\(2\times(-1)=-2\)", 'her error: substitution with negatives'),
        ]),
        dict(intro=r'I think of a number, multiply it by \(3\) and then subtract \(4\). The answer is \(14\).', parts=[
            (r"Write an equation for this, using \(x\) for the number.", 1, r"\(3x-4=14\)", 'her error: forming equations'),
            (r"Solve your equation.", 2, r"\(3x=18\); \(x=6\)", 'her error: forming equations'),
            (r"If the answer had been \(20\) instead of \(14\), what would the number have been?", 1, r"\(3x-4=20\); \(3x=24\); \(x=8\)", 'her error: forming equations'),
        ]),
        dict(intro=r'A rectangle has length \((x+5)\) cm and width \((x-1)\) cm.', parts=[
            (r"Write and simplify an expression for the perimeter.", 2, r"\(2(x+5)+2(x-1)=2x+10+2x-2=4x+8\)", 'her error: expressions from shapes'),
            (r"The perimeter is \(36\) cm. Find \(x\).", 2, r"\(4x+8=36\); \(4x=28\); \(x=7\)", 'her error: expressions from shapes'),
        ]),
        dict(intro='Expand and simplify.', parts=[
            (r"\(3(x+2)+2(x-4)\)", 2, r"\(3x+6+2x-8=5x-2\)", 'her error: expanding with negatives'),
            (r"\(4(2x-1)-3(x-2)\)", 2, r"\(8x-4-3x+6=5x+2\)", 'her error: expanding with negatives'),
        ]),
        dict(intro='Expand.', parts=[
            (r"\((2k+3)(2k-3)\)", 2, r"\(4k^2-6k+6k-9=4k^2-9\)", 'her error: expanding binomials'),
            (r"\((m+6)^2\)", 2, r"\((m+6)(m+6)=m^2+12m+36\)", 'her error: perfect squares'),
        ]),
    ])

PAPER_H = dict(
    code='Hard', kind='Review · Hard',
    title='Year 7–8 Mathematics — Review 3 (Hard)',
    sub='Algebra: expanding, factorising &amp; equations',
    mc=[
        (r"Simplify \(-3(2a-5)+4a\).", [r"\(-2a+15\)", r"\(-2a-15\)", r"\(-10a+15\)", r"\(2a+15\)"], 0,
         'her error: expanding with negatives', r"\(-6a+15+4a=-2a+15\)"),
        (r"Factorise \(x^2+19x+84\).", [r"\((x+7)(x+12)\)", r"\((x+4)(x+21)\)", r"\((x+6)(x+14)\)", r"\((x+3)(x+28)\)"], 0,
         'her error: factorising quadratics', r"Product \(84\), sum \(19\): \(7\) and \(12\)"),
        (r"Expand \((4x-1)(3x-2)\).", [r"\(12x^2-11x+2\)", r"\(12x^2-11x-2\)", r"\(12x^2-5x+2\)", r"\(12x^2+2\)"], 0,
         'her error: expanding binomials', r"\(12x^2-8x-3x+2=12x^2-11x+2\)"),
        (r"Solve \(3(2x-1)=4x+9\).", [r"\(x=6\)", r"\(x=3\)", r"\(x=12\)", r"\(x=4\)"], 0,
         'her error: solving equations', r"\(6x-3=4x+9\); \(2x=12\); \(x=6\)"),
        (r"Solve \(\dfrac{x+1}{2}=\dfrac{x-2}{3}\).", [r"\(x=-7\)", r"\(x=7\)", r"\(x=-1\)", r"\(x=1\)"], 0,
         'her error: equations with fractions', r"\(3(x+1)=2(x-2)\); \(3x+3=2x-4\); \(x=-7\)"),
        (r"Factorise fully \(12ab+18a\).", [r"\(6a(2b+3)\)", r"\(3a(4b+6)\)", r"\(2a(6b+9)\)", r"\(6(2ab+3a)\)"], 0,
         'her error: factorising fully', r"HCF is \(6a\): \(6a(2b+3)\)"),
        (r"Expand \((2k+3)(2k-3)\).", [r"\(4k^2-9\)", r"\(4k^2+9\)", r"\(4k^2-12\)", r"\(2k^2-9\)"], 0,
         'her error: expanding binomials', r"\(4k^2-6k+6k-9=4k^2-9\)"),
        (r"Factorise \(m^2-10m+25\).", [r"\((m-5)^2\)", r"\((m+5)^2\)", r"\((m-5)(m+5)\)", r"\((m-25)(m+1)\)"], 0,
         'her error: perfect squares', r"Product \(25\), sum \(-10\): \((m-5)(m-5)\)"),
        (r"If \(a=-2\) and \(b=3\), what is the value of \(a^2-2ab+b^2\)?", [r"\(25\)", r"\(1\)", r"\(13\)", r"\(-5\)"], 0,
         'her error: substitution with negatives', r"\(4-2(-2)(3)+9=4+12+9=25\)"),
        (r"The sum of three consecutive integers is \(78\). What is the smallest?", [r"\(25\)", r"\(26\)", r"\(27\)", r"\(24\)"], 0,
         'her error: forming equations', r"\(n+(n+1)+(n+2)=78\); \(3n=75\); \(n=25\)"),
    ],
    sa=[
        dict(intro='Expand and simplify.', parts=[
            (r"\(2(3x-4)-3(x-5)\)", 2, r"\(6x-8-3x+15=3x+7\)", 'her error: expanding with negatives'),
            (r"\(-4(a-2b)-2(3a+b)\)", 2, r"\(-4a+8b-6a-2b=-10a+6b\)", 'her error: expanding with negatives'),
            (r"\((x+3)(x-5)+2x(x+1)\)", 2, r"\(x^2-2x-15+2x^2+2x=3x^2-15\)", 'her error: expanding binomials'),
        ]),
        dict(intro='Factorise.', parts=[
            (r"\(x^2+19x+84\)", 2, r"\((x+7)(x+12)\)", 'her error: factorising quadratics'),
            (r"\(w^2+15w+56\)", 2, r"\((w+7)(w+8)\)", 'her error: factorising quadratics'),
            (r"\(20x^2-15x\) (factorise fully)", 2, r"HCF \(5x\): \(5x(4x-3)\)", 'her error: factorising fully'),
        ]),
        dict(intro='Expand and simplify.', parts=[
            (r"\((4x-1)(3x-2)\)", 2, r"\(12x^2-8x-3x+2=12x^2-11x+2\)", 'her error: expanding binomials'),
            (r"\((2k+3)(2k-3)\)", 2, r"\(4k^2-9\)", 'her error: expanding binomials'),
            (r"\((3m-2)^2\)", 2, r"\(9m^2-6m-6m+4=9m^2-12m+4\)", 'her error: perfect squares'),
        ]),
        dict(intro='Solve.', parts=[
            (r"\(5(x-2)=3(x+4)\)", 2, r"\(5x-10=3x+12\); \(2x=22\); \(x=11\)", 'her error: solving equations'),
            (r"\(\dfrac{2x-1}{3}=\dfrac{x+4}{2}\)", 2, r"\(2(2x-1)=3(x+4)\); \(4x-2=3x+12\); \(x=14\)", 'her error: equations with fractions'),
            (r"\(4-3x=2x-11\)", 2, r"\(15=5x\); \(x=3\)", 'her error: equations with negatives'),
        ]),
        dict(intro=r'A rectangle has length \((3x+2)\) cm and width \((x-1)\) cm.', parts=[
            (r"Write and simplify an expression for the perimeter.", 2, r"\(2(3x+2)+2(x-1)=6x+4+2x-2=8x+2\)", 'her error: expressions from shapes'),
            (r"The perimeter is \(50\) cm. Find \(x\).", 1, r"\(8x+2=50\); \(x=6\)", 'her error: expressions from shapes'),
            (r"Find the area of the rectangle.", 1, r"Length \(=20\), width \(=5\); area \(=100\ \text{cm}^2\)", 'her error: expressions from shapes'),
        ]),
        dict(intro=r"Mia is \(m\) years old. Tom is \(4\) years older than twice Mia's age. Together their ages total \(55\).", parts=[
            (r"Write an equation for this.", 1, r"\(m+(2m+4)=55\)", 'her error: forming equations'),
            (r"Solve it to find Mia's age.", 2, r"\(3m+4=55\); \(3m=51\); \(m=17\)", 'her error: forming equations'),
            (r"How old is Tom?", 1, r"\(2\times17+4=38\)", 'her error: forming equations'),
        ]),
        dict(intro=r'Let \(m=-4\) and \(n=2\). Find the value of each expression.', parts=[
            (r"\(m^2-n^2\)", 1, r"\(16-4=12\)", 'her error: substitution with negatives'),
            (r"\((m+n)^2\)", 1, r"\((-2)^2=4\)", 'her error: substitution with negatives'),
            (r"\(3m^2-2n\)", 2, r"\(3\times16-4=44\)", 'her error: substitution with negatives'),
        ]),
        dict(intro=r'The angles of a triangle are \(x^\circ\), \((2x+10)^\circ\) and \((3x-10)^\circ\).', parts=[
            (r"Write an equation for the sum of the angles.", 1, r"\(x+(2x+10)+(3x-10)=180\)", 'her error: forming equations'),
            (r"Solve it to find \(x\).", 1, r"\(6x=180\); \(x=30\)", 'her error: forming equations'),
            (r"Find the size of the largest angle.", 2, r"Angles: \(30^\circ,\ 70^\circ,\ 80^\circ\). Largest \(=80^\circ\)", 'her error: forming equations'),
        ]),
    ])

PAPERS = [PAPER_E, PAPER_H]
