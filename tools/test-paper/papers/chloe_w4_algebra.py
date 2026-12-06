"""Chloe Sia Kim — 4-week practice plan, Week 4: algebra (collecting terms, expanding, factorising, equations, substitution).
Y7 Ch3/Ch24, Y8 Ch6. Test A = question-bank questions (ids given), Test B = harder, newly authored. Text-only."""

YEAR = 'Year 7–8 · Week 4'
SLUG = 'Chloe_W4_Algebra'
TOPICS = ['Collecting like terms', 'Expanding brackets', 'Factorising (common factor, grouping)', 'Factorising quadratic trinomials',
          'Difference of two squares', 'Solving linear equations', 'Substitution &amp; formulas', 'Algebra word problems', 'Algebraic fractions']

PAPER_A = dict(
    code='A',
    title='Year 7–8 Mathematics — Week 4 Practice Test A',
    sub='Algebra · questions from the question bank',
    mc=[
        (r"Simplify \(s-10x+14s-x\) by collecting like terms.", [r"\(15s-11x+1\)", r"\(15s-11x-1\)", r"\(-15s+11x\)", r"\(15s-11x\)"], 3, 'y7-ap-set11-q04',
         r"\(s+14s=15s\) and \(-10x-x=-11x\)"),
        (r"Simplify \(-2t-6u-11t-5u\) by collecting like terms.", [r"\(-13t-11u+1\)", r"\(-13t-11u\)", r"\(-13t-11u-1\)", r"\(13t+11u\)"], 1, 'y7-ap-set09-q16',
         r"\(-2t-11t=-13t\) and \(-6u-5u=-11u\)"),
        (r"Simplify \(x^2-5x-x+10\).", [r"\(-x^2-6x+10\)", r"\(x^2-6x+10\)", r"\(x^2-6x-10\)", r"\(x^3-6x+10\)"], 1, 'y7-23d-q5b', r"\(-5x-x=-6x\)"),
        (r"Expand \(2(9x-9)\).", [r"\(18x-17\)", r"\(18x-19\)", r"\(18x-18\)", r"\(18-18x\)"], 2, 'y7-ap-set16-q22', r"\(2\times9x=18x\) and \(2\times(-9)=-18\)"),
        (r"Expand and simplify \((x+26)(x+21)\).", [r"\(x^2+47x+547\)", r"\(x^2+47x+545\)", r"\(x^2+47x+546\)", r"\(-x^2-47x-546\)"], 2, 'y7-ap-set24-q10',
         r"\(x^2+21x+26x+546=x^2+47x+546\)"),
        (r"Factorise fully: \(7ab-14a\).", [r"\(7a(b-2)\)", r"\(7(ab-2a)\)", r"\(a(7b-14)\)", r"\(7a(b-14)\)"], 0, 'form2hy2022-q2biii', r"The highest common factor is \(7a\)."),
        (r"Factorise the quadratic trinomial \(x^2+14x+48\).", [r"\((x+6)(x+8)\)", r"\((x+7)^2\)", r"\((x+4)(x+12)\)", r"\((x-6)(x-8)\)"], 0, 'y7-ap-set48-q12',
         r"\(6\times8=48\) and \(6+8=14\)"),
        (r"Factorise \(x^2-16\) using the difference of two squares.", [r"\(x^2-15\)", r"\((x-8)^2\)", r"\(-(x-4)(x+4)\)", r"\((x-4)(x+4)\)"], 3, 'y7-ap-set35-q12',
         r"\(x^2-4^2=(x-4)(x+4)\)"),
        (r"Solve \(7x+2=16\).", [r"\(x=2\)", r"\(x=3\)", r"\(x=7\)", r"\(x=14\)"], 0, 'khs22-y8-t4b-q22a', r"\(7x=14\Rightarrow x=2\)"),
        (r"Solve \(4x-2=2x+28\).", [r"\(x=13\)", r"\(x=15\)", r"\(x=5\)", r"\(x=30\)"], 1, 'khs23-y8-t4b-q16b', r"\(2x=30\Rightarrow x=15\)"),
    ],
    sa=[
        dict(intro='Simplify by collecting like terms.', parts=[
            (r"\(u-7t-4u+t\)", 1, r"\(-3u-6t\)", 'y7-ap-set10-q36'),
            (r"\(8m^2n-4mn^2-2mn^2+3m^2n\)", 2, r"\(11m^2n-6mn^2\)", 'y7-23d-q6b'),
            (r"\(7x+3y-5x+12y\)", 1, r"\(2x+15y\)", 'y8-ep1-q3c'),
            (r"\(x^2-5x-x+10\)", 1, r"\(x^2-6x+10\)", 'y7-23d-q5b'),
        ]),
        dict(intro='Expand and simplify.', parts=[
            (r"\(4(9r+9)\)", 1, r"\(36r+36\)", 'y7-ap-set14-q28'),
            (r"\((t+37)(t+49)\)", 2, r"\(t^2+49t+37t+1813=t^2+86t+1813\)", 'y7-ap-set23-q01'),
            (r"\((x+5)(x-3)\)", 1, r"\(x^2+2x-15\)", 'new (bank style)'),
        ]),
        dict(intro='Factorise fully.', parts=[
            (r"\(7ab-14a\)", 1, r"\(7a(b-2)\)", 'form2hy2022-q2biii'),
            (r"\(x^2+14x+48\)", 1, r"\((x+6)(x+8)\)", 'y7-ap-set48-q12'),
            (r"\(u^2+17u+70\)", 1, r"\((u+7)(u+10)\)", 'y7-ap-set47-q02'),
            (r"\(x^2-16\)", 1, r"\((x-4)(x+4)\)", 'y7-ap-set35-q12'),
            (r"\(12ur+24u+r+2\)", 2, r"\(12u(r+2)+1(r+2)=(r+2)(12u+1)\)", 'y7-ap-set40-q07'),
        ]),
        dict(intro='Solve each equation.', parts=[
            (r"\(7x+2=16\)", 1, r"\(x=2\)", 'khs22-y8-t4b-q22a'),
            (r"\(2x+5=20\)", 1, r"\(x=7.5\)", 'wghs2018-y8-s1q3a-ii'),
            (r"\(3x-14=-2\)", 1, r"\(3x=12\Rightarrow x=4\)", 'sgs18-y8-q2dii'),
            (r"\(\dfrac{m+3}{4}=2\)", 1, r"\(m+3=8\Rightarrow m=5\)", 'wghs2018-y8-s1q3a-vii'),
            (r"\(4x-2=2x+28\)", 1, r"\(x=15\)", 'khs23-y8-t4b-q16b'),
            (r"\(2(3x+4)+5(6x+7)=64x+1\)", 2, r"\(36x+43=64x+1\Rightarrow42=28x\Rightarrow x=1.5\)", 'wghs16-y8-p1-s3-q1c'),
        ]),
        dict(intro='Substitution.', parts=[
            (r"If \(y=-7\), evaluate \(-7y+4\).", 1, r"\(49+4=53\)", 'y7-ap-set06-q23'),
            (r"If \(v=-1\), evaluate \(-5v^3-5\).", 1, r"\(-5(-1)-5=5-5=0\)", 'y7-ap-set03-q19'),
            (r"Given \(s=2(a-b)\), find \(b\) when \(a=-3\) and \(s=8\).", 2, r"\(8=2(-3-b)\Rightarrow4=-3-b\Rightarrow b=-7\)", 'new (bank style)'),
        ]),
        dict(intro='', parts=[
            (r"Three consecutive even numbers add to \(54\). Form an equation and solve it to find the largest number.", 2,
             r"\(x+(x+2)+(x+4)=54\Rightarrow3x=48\Rightarrow x=16\); numbers \(16,18,20\); largest \(=20\)", 'form2an2020-q6b'),
            (r"Tania paid a plumber \(\$2900\) in total. The plumber charged a one-off fee of \(\$150\) plus \(\$125\) per hour. For how many hours did the plumber work?", 2,
             r"\(150+125h=2900\Rightarrow125h=2750\Rightarrow h=22\) hours", 'wghs2023-y8-q3b'),
        ]),
        dict(intro=r"The perimeter of a rectangle is \(76\) cm. The length is \(13\) cm more than the breadth. Let the breadth be \(b\) cm.", parts=[
            (r"Write an equation in terms of \(b\).", 1, r"\(2\big(b+(b+13)\big)=76\)", 'y8-ep1-q2_algebra'),
            (r"Solve your equation to find \(b\).", 2, r"\(4b+26=76\Rightarrow b=12.5\)", 'y8-ep1-q2_algebra'),
            (r"Find the length of the rectangle.", 1, r"\(12.5+13=25.5\) cm", 'y8-ep1-q2_algebra'),
        ]),
        dict(intro='', parts=[
            (r"Solve \(-2w^2=-50\).", 2, r"\(w^2=25\Rightarrow w=5\) or \(w=-5\)", 'y8-6 review'),
            (r"Simplify \(\dfrac{a}{a-b}+\dfrac{b}{b-a}\).", 2, r"\(\dfrac{a}{a-b}-\dfrac{b}{a-b}=\dfrac{a-b}{a-b}=1\)", 'y8-6 review'),
        ]),
        dict(intro='', parts=[
            (r"Each box contains \(m\) apples and \(3\) extra apples are put in each box. Write an expression for the total number of apples in \(4\) boxes.", 1, r"\(4(m+3)\)", 'y7-3e-q10b'),
            (r"A number \(y\) is multiplied by \(4\) and then \(5\) is added. Write this using algebra.", 1, r"\(4y+5\)", 'y7-3e-q2a'),
        ]),
    ])

PAPER_B = dict(
    code='B',
    title='Year 7–8 Mathematics — Week 4 Practice Test B',
    sub='Algebra · a little harder',
    mc=[
        (r"Simplify \(5a-3b-2a+7b\).", [r"\(3a+4b\)", r"\(7a+10b\)", r"\(3a-10b\)", r"\(7a+4b\)"], 0, None, r"\(5a-2a=3a\) and \(-3b+7b=4b\)"),
        (r"Expand and simplify \(3(2x-1)-2(x-4)\).", [r"\(4x-11\)", r"\(4x+5\)", r"\(4x+11\)", r"\(8x+5\)"], 1, None, r"\(6x-3-2x+8=4x+5\)"),
        (r"Expand and simplify \((2x+3)(x-5)\).", [r"\(2x^2-7x-15\)", r"\(2x^2+13x-15\)", r"\(2x^2-7x+15\)", r"\(2x^2-13x-15\)"], 0, None,
         r"\(2x^2-10x+3x-15=2x^2-7x-15\)"),
        (r"Factorise fully: \(12x^2y-18xy\).", [r"\(6(2x^2y-3xy)\)", r"\(6xy(2x-3)\)", r"\(2xy(6x-9)\)", r"\(6x(2xy-3y)\)"], 1, None, r"The HCF is \(6xy\)."),
        (r"Factorise \(x^2-5x-24\).", [r"\((x-8)(x+3)\)", r"\((x+8)(x-3)\)", r"\((x-6)(x+4)\)", r"\((x-12)(x+2)\)"], 0, None, r"\(-8\times3=-24\) and \(-8+3=-5\)"),
        (r"Factorise \(9x^2-25\).", [r"\((9x-5)(x+5)\)", r"\((3x-5)^2\)", r"\((3x-5)(3x+5)\)", r"\((3x-25)(3x+1)\)"], 2, None, r"\((3x)^2-5^2=(3x-5)(3x+5)\)"),
        (r"Solve \(3(x-4)=2x+5\).", [r"\(x=9\)", r"\(x=17\)", r"\(x=7\)", r"\(x=-7\)"], 1, None, r"\(3x-12=2x+5\Rightarrow x=17\)"),
        (r"Solve \(\dfrac{2x-1}{3}=5\).", [r"\(x=7\)", r"\(x=9\)", r"\(x=8\)", r"\(x=14\)"], 2, None, r"\(2x-1=15\Rightarrow x=8\)"),
        (r"If \(a=-2\) and \(b=3\), evaluate \(a^2-2ab\).", [r"\(-8\)", r"\(16\)", r"\(8\)", r"\(-16\)"], 1, None, r"\((-2)^2-2(-2)(3)=4+12=16\)"),
        (r"The perimeter formula for a rectangle is \(P=2(l+w)\). Find \(w\) when \(P=30\) and \(l=9\).", [r"\(6\)", r"\(12\)", r"\(15\)", r"\(21\)"], 0, None,
         r"\(30=2(9+w)\Rightarrow15=9+w\Rightarrow w=6\)"),
    ],
    sa=[
        dict(intro='Simplify.', parts=[
            (r"\(4x^2y-3xy^2-x^2y+5xy^2\)", 2, r"\(3x^2y+2xy^2\)", None),
            (r"\((x-7)(x+4)\)", 2, r"\(x^2+4x-7x-28=x^2-3x-28\)", None),
            (r"\(3(2a-b)+2(a+4b)\)", 2, r"\(6a-3b+2a+8b=8a+5b\)", None),
        ]),
        dict(intro='Expand and simplify.', parts=[
            (r"\((3x-2)(2x+5)\)", 2, r"\(6x^2+15x-4x-10=6x^2+11x-10\)", None),
            (r"\((x+6)^2-(x-2)(x+2)\)", 2, r"\(x^2+12x+36-(x^2-4)=12x+40\)", None),
        ]),
        dict(intro='Factorise fully.', parts=[
            (r"\(15a^2b-20ab^2\)", 1, r"\(5ab(3a-4b)\)", None),
            (r"\(x^2-3x-54\)", 1, r"\((x-9)(x+6)\)", None),
            (r"\(x^2-49\)", 1, r"\((x-7)(x+7)\)", None),
            (r"\(2x^2-32\)", 2, r"\(2(x^2-16)=2(x-4)(x+4)\)", None),
            (r"\(5xy+10x-3y-6\)", 1, r"\(5x(y+2)-3(y+2)=(5x-3)(y+2)\)", None),
        ]),
        dict(intro='Solve.', parts=[
            (r"\(5(2x-3)=3x+13\)", 2, r"\(10x-15=3x+13\Rightarrow7x=28\Rightarrow x=4\)", None),
            (r"\(\dfrac{x+7}{3}-\dfrac{x-1}{2}=1\)", 3, r"\(\times6:\ 2(x+7)-3(x-1)=6\Rightarrow-x+17=6\Rightarrow x=11\)", None),
            (r"\(x^2=49\)", 1, r"\(x=7\) or \(x=-7\)", None),
        ]),
        dict(intro='', parts=[
            (r"A formula is \(T=5n^2-3n\). Find \(T\) when \(n=-2\).", 2, r"\(5(4)-3(-2)=20+6=26\)", None),
            (r"A formula is \(A=\dfrac{1}{2}(a+b)h\). Find \(b\) when \(A=36\), \(a=5\) and \(h=8\).", 3, r"\(36=4(5+b)\Rightarrow9=5+b\Rightarrow b=4\)", None),
        ]),
        dict(intro='', parts=[
            (r"The sum of three consecutive whole numbers is \(78\). Find the smallest number.", 2, r"\(n+(n+1)+(n+2)=78\Rightarrow3n=75\Rightarrow n=25\)", None),
            (r"The length of a rectangle is \((2x+3)\) cm and its width is \((x-1)\) cm. The perimeter is \(58\) cm. Write an equation, solve it to find \(x\), and find the area of the rectangle.", 3,
             r"\(2(3x+2)=58\Rightarrow x=9\); length \(21\) cm, width \(8\) cm; area \(=168\ \text{cm}^2\)", None),
        ]),
        dict(intro='Simplify each expression.', parts=[
            (r"\(\dfrac{x^2-9}{x+3}\)", 2, r"\(\dfrac{(x-3)(x+3)}{x+3}=x-3\)", None),
            (r"\(\dfrac{a}{3}+\dfrac{2a}{5}\)", 2, r"\(\dfrac{5a}{15}+\dfrac{6a}{15}=\dfrac{11a}{15}\)", None),
        ]),
        dict(intro='Factorise.', parts=[
            (r"\(2x^2+7x+3\)", 2, r"\((2x+1)(x+3)\)", None),
            (r"\(3x^2-12x-36\)", 2, r"\(3(x^2-4x-12)=3(x-6)(x+2)\)", None),
        ]),
    ])

PAPERS = [PAPER_A, PAPER_B]
