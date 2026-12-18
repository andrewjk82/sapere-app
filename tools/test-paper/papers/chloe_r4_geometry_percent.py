"""Chloe Sia Kim — 4-week REVIEW set, Review 4: geometry, coordinates, units, rates and percentage change.
Built from Chloe's actual wrong answers in the daily/calc challenges (Nov–Dec 2026). Easy = same mistakes with friendlier
numbers; Hard = multi-step versions. The 'source' tag in the answer key names the mistake being reviewed. Text-only
(every shape is fully described in words, so no figure can leak an answer)."""

YEAR = 'Year 7–8 · Review 4'
SLUG = 'Chloe_R4_Geometry_Percent'
TOPICS = ['Isosceles triangles', 'Pythagoras\' theorem', 'Circles (circumference &amp; area)', 'Coordinate geometry (midpoint, lines)',
          'Units &amp; conversions', 'Density &amp; speed', 'Integers', 'Profit, loss &amp; percentage change']

PAPER_E = dict(
    code='Easy', kind='Review · Easy',
    title='Year 7–8 Mathematics — Review 4 (Easy)',
    sub='Geometry, coordinates, units &amp; percentages',
    mc=[
        (r"An isosceles triangle has an angle of \(40^\circ\) between its two equal sides. What size is each of the other two angles?",
         [r"\(70^\circ\)", r"\(140^\circ\)", r"\(40^\circ\)", r"\(100^\circ\)"], 0, 'her error: isosceles base angles', r"\((180-40)\div2=70\)"),
        (r"A triangle has sides \(20\) cm, \(21\) cm and \(29\) cm. Which statement is correct?",
         [r"Right-angled, because \(20^2+21^2=29^2\)", r"Not right-angled, because \(20^2+21^2\ne29^2\)", r"Right-angled, because \(20+21>29\)", r"Not right-angled, because \(29\) is odd"], 0,
         'her error: Pythagoras check', r"\(400+441=841=29^2\)"),
        (r"A circle has diameter \(26\) cm. What is its circumference, to \(2\) decimal places?",
         [r"\(81.68\) cm", r"\(530.93\) cm", r"\(163.36\) cm", r"\(40.84\) cm"], 0,
         'her error: circumference vs area', r"\(C=\pi d=\pi\times26=81.68\). (\(530.93\) is the <i>area</i>.)"),
        (r"What is the midpoint of the points \((2,5)\) and \((8,-1)\)?",
         [r"\((5,2)\)", r"\((3,3)\)", r"\((10,4)\)", r"\((5,3)\)"], 0, 'her error: midpoint', r"\(\left(\dfrac{2+8}{2},\dfrac{5+(-1)}{2}\right)=(5,2)\)"),
        (r"What is the \(y\)-intercept of the line \(y=3x-7\)?", [r"\(-7\)", r"\(7\)", r"\(3\)", r"\(-3\)"], 0, 'her error: y-intercept', r"At \(x=0\), \(y=-7\)"),
        (r"Which line is parallel to the \(x\)-axis?", [r"\(y=4\)", r"\(x=4\)", r"\(y=x\)", r"\(y=4x\)"], 0, 'her error: horizontal lines', r"A horizontal line has the same \(y\)-value everywhere: \(y=4\)"),
        (r"Convert \(3.5\ \text{cm}^3\) to \(\text{mm}^3\).", [r"\(3500\ \text{mm}^3\)", r"\(350\ \text{mm}^3\)", r"\(35\ \text{mm}^3\)", r"\(35\,000\ \text{mm}^3\)"], 0,
         'her error: volume units', r"\(1\ \text{cm}^3=1000\ \text{mm}^3\)"),
        (r"A metal block has mass \(150\) g and volume \(20\ \text{cm}^3\). What is its density?",
         [r"\(7.5\ \text{g/cm}^3\)", r"\(0.133\ \text{g/cm}^3\)", r"\(3000\ \text{g/cm}^3\)", r"\(130\ \text{g/cm}^3\)"], 0, 'her error: density', r"\(150\div20=7.5\)"),
        (r"The temperature falls from \(3^\circ\text{C}\) to \(-5^\circ\text{C}\). By how many degrees does it fall?",
         [r"\(8\)", r"\(2\)", r"\(5\)", r"\(3\)"], 0, 'her error: integers / thermometer', r"\(3-(-5)=8\)"),
        (r"A phone is bought for \(\$80\) and sold for \(\$60\). What is the percentage loss?",
         [r"\(25\%\)", r"\(20\%\)", r"\(33\dfrac{1}{3}\%\)", r"\(75\%\)"], 0, 'her error: percentage loss', r"\(\dfrac{20}{80}\times100=25\%\) (loss is divided by the <i>cost</i>)"),
    ],
    sa=[
        dict(intro='Each triangle below is isosceles.', parts=[
            (r"The angle between the two equal sides is \(40^\circ\). Find each of the other two angles.", 1, r"\((180-40)\div2=70^\circ\)", 'her error: isosceles base angles'),
            (r"Each of the two equal angles is \(52^\circ\). Find the third angle.", 1, r"\(180-2\times52=76^\circ\)", 'her error: isosceles base angles'),
            (r"The angle between the two equal sides is three times the size of each base angle. Find all three angles.", 2,
             r"\(b+b+3b=180\); \(5b=180\); \(b=36\). Angles: \(36^\circ,\ 36^\circ,\ 108^\circ\)", 'her error: isosceles base angles'),
        ]),
        dict(intro='', parts=[
            (r"A triangle has sides \(20\) cm, \(21\) cm and \(29\) cm. Is it right-angled? Show your working.", 2, r"\(20^2+21^2=400+441=841=29^2\). Yes, it is right-angled.", 'her error: Pythagoras check'),
            (r"A right-angled triangle has shorter sides \(9\) cm and \(12\) cm. Find the hypotenuse.", 1, r"\(\sqrt{81+144}=\sqrt{225}=15\) cm", 'her error: Pythagoras'),
            (r"A right-angled triangle has hypotenuse \(17\) cm and one shorter side \(8\) cm. Find the other shorter side.", 1, r"\(\sqrt{289-64}=\sqrt{225}=15\) cm", 'her error: Pythagoras'),
        ]),
        dict(intro='A circle has diameter \(26\) cm. Give answers to \(2\) decimal places.', parts=[
            (r"Write down the radius.", 1, r"\(13\) cm", 'her error: circumference vs area'),
            (r"Find the circumference.", 1, r"\(\pi\times26=81.68\) cm", 'her error: circumference vs area'),
            (r"Find the area.", 2, r"\(\pi\times13^2=169\pi=530.93\ \text{cm}^2\)", 'her error: circumference vs area'),
        ]),
        dict(intro='Find the midpoint of each pair of points.', parts=[
            (r"\((2,5)\) and \((8,-1)\)", 2, r"\(\left(\dfrac{2+8}{2},\dfrac{5-1}{2}\right)=(5,2)\)", 'her error: midpoint'),
            (r"\((-4,3)\) and \((6,7)\)", 2, r"\(\left(\dfrac{-4+6}{2},\dfrac{3+7}{2}\right)=(1,5)\)", 'her error: midpoint'),
        ]),
        dict(intro='', parts=[
            (r"Write down the \(y\)-intercept of \(y=3x-7\).", 1, r"\(-7\)", 'her error: y-intercept'),
            (r"Write down the gradient of \(y=3x-7\).", 1, r"\(3\)", 'her error: gradient'),
            (r"Write the equation of the horizontal line through the point \((2,5)\).", 1, r"\(y=5\)", 'her error: horizontal lines'),
            (r"Write the equation of the vertical line through the point \((2,5)\).", 1, r"\(x=2\)", 'her error: vertical lines'),
        ]),
        dict(intro='Convert.', parts=[
            (r"\(3.5\ \text{cm}^3\) to \(\text{mm}^3\)", 1, r"\(3500\ \text{mm}^3\)", 'her error: volume units'),
            (r"\(2500\) mL to litres", 1, r"\(2.5\) L", 'her error: units'),
            (r"\(4.2\ \text{m}^2\) to \(\text{cm}^2\)", 1, r"\(4.2\times10\,000=42\,000\ \text{cm}^2\)", 'her error: area units'),
            (r"\(72\) km/h to m/s", 1, r"\(72\div3.6=20\) m/s", 'her error: speed units'),
        ]),
        dict(intro='', parts=[
            (r"A metal block has mass \(150\) g and volume \(20\ \text{cm}^3\). Find its density.", 2, r"\(150\div20=7.5\ \text{g/cm}^3\)", 'her error: density'),
            (r"Another metal has density \(8\ \text{g/cm}^3\). Find the mass of \(12.5\ \text{cm}^3\) of it.", 2, r"\(8\times12.5=100\) g", 'her error: density'),
        ]),
        dict(intro='Calculate.', parts=[
            (r"The temperature falls from \(3^\circ\text{C}\) to \(-5^\circ\text{C}\). By how many degrees does it fall?", 1, r"\(3-(-5)=8\)", 'her error: integers / thermometer'),
            (r"The temperature is \(-6^\circ\text{C}\) and rises by \(11^\circ\text{C}\). What is the new temperature?", 1, r"\(-6+11=5^\circ\text{C}\)", 'her error: integers / thermometer'),
            (r"Find the difference between \(-12\) and \(7\).", 1, r"\(7-(-12)=19\)", 'her error: integers'),
            (r"\(-3-(-8)\)", 1, r"\(-3+8=5\)", 'her error: integers'),
        ]),
        dict(intro='', parts=[
            (r"A phone is bought for \(\$80\) and sold for \(\$60\). Find the percentage loss.", 2, r"Loss \(=\$20\); \(\dfrac{20}{80}\times100=25\%\)", 'her error: percentage loss'),
            (r"A bag is bought for \(\$40\) and sold for \(\$50\). Find the percentage profit.", 2, r"Profit \(=\$10\); \(\dfrac{10}{40}\times100=25\%\)", 'her error: percentage profit'),
        ]),
        dict(intro='A rectangle is \(12\) cm long and \(5\) cm wide.', parts=[
            (r"Find the perimeter.", 1, r"\(2(12+5)=34\) cm", 'her error: perimeter'),
            (r"Find the area.", 1, r"\(12\times5=60\ \text{cm}^2\)", 'her error: area'),
            (r"Find the length of a diagonal.", 2, r"\(\sqrt{12^2+5^2}=\sqrt{169}=13\) cm", 'her error: Pythagoras'),
        ]),
    ])

PAPER_H = dict(
    code='Hard', kind='Review · Hard',
    title='Year 7–8 Mathematics — Review 4 (Hard)',
    sub='Geometry, coordinates, rates &amp; percentage change',
    mc=[
        (r"An isosceles triangle has one angle of \(100^\circ\). What size is each of the other two angles?",
         [r"\(40^\circ\)", r"\(80^\circ\)", r"\(50^\circ\)", r"\(100^\circ\)"], 0, 'her error: isosceles base angles', r"\(100^\circ\) must be the apex; \((180-100)\div2=40\)"),
        (r"Which set of three lengths (in cm) forms a right-angled triangle?", [r"\(6,\ 7,\ 9\)", r"\(8,\ 15,\ 17\)", r"\(5,\ 11,\ 12\)", r"\(9,\ 12,\ 16\)"], 1,
         'her error: Pythagoras check', r"\(8^2+15^2=64+225=289=17^2\)"),
        (r"A circle has area \(49\pi\ \text{cm}^2\). What is its circumference?", [r"\(14\pi\) cm", r"\(7\pi\) cm", r"\(49\pi\) cm", r"\(98\pi\) cm"], 0,
         'her error: circumference vs area', r"\(r^2=49\), \(r=7\); \(C=2\pi r=14\pi\)"),
        (r"A ladder leans against a vertical wall. Its foot is \(3.6\) m from the wall and its top is \(4.8\) m above the ground. How long is the ladder?",
         [r"\(6\) m", r"\(8.4\) m", r"\(3.2\) m", r"\(7.2\) m"], 0, 'her error: Pythagoras', r"\(\sqrt{3.6^2+4.8^2}=\sqrt{36}=6\)"),
        (r"The midpoint of \(AB\) is \((3,-2)\). \(A\) is the point \((1,4)\). What are the coordinates of \(B\)?", [r"\((5,-8)\)", r"\((2,1)\)", r"\((4,-3)\)", r"\((-1,10)\)"], 0,
         'her error: midpoint', r"\(\dfrac{1+x}{2}=3\Rightarrow x=5\); \(\dfrac{4+y}{2}=-2\Rightarrow y=-8\)"),
        (r"Which line passes through \((0,-3)\) and is parallel to \(y=2x+5\)?", [r"\(y=2x-3\)", r"\(y=-3x+2\)", r"\(y=2x+5\)", r"\(y=-\dfrac{1}{2}x-3\)"], 0,
         'her error: parallel lines', r"Same gradient \(2\); \(y\)-intercept \(-3\)"),
        (r"Convert \(72\) km/h to metres per second.", [r"\(20\) m/s", r"\(259.2\) m/s", r"\(2\) m/s", r"\(200\) m/s"], 0,
         'her error: speed units', r"\(72\times1000\div3600=20\)"),
        (r"A price increases by \(20\%\) and then decreases by \(30\%\). What is the overall change?", [r"\(16\%\) decrease", r"\(10\%\) decrease", r"\(16\%\) increase", r"\(10\%\) increase"], 0,
         'her error: successive percentages', r"\(1.2\times0.7=0.84\), a \(16\%\) decrease"),
        (r"Convert \(2.4\ \text{m}^3\) to \(\text{cm}^3\).", [r"\(2\,400\,000\ \text{cm}^3\)", r"\(240\,000\ \text{cm}^3\)", r"\(24\,000\ \text{cm}^3\)", r"\(2400\ \text{cm}^3\)"], 0,
         'her error: volume units', r"\(1\ \text{m}^3=1\,000\,000\ \text{cm}^3\)"),
        (r"A cyclist rides \(36\) km in \(1\) hour \(30\) minutes. What is the average speed?", [r"\(24\) km/h", r"\(36\) km/h", r"\(54\) km/h", r"\(27\) km/h"], 0,
         'her error: speed (time conversion)', r"\(1\) h \(30\) min \(=1.5\) h; \(36\div1.5=24\)"),
    ],
    sa=[
        dict(intro='', parts=[
            (r"A ladder \(6.5\) m long leans against a vertical wall. Its foot is \(2.5\) m from the wall. How high up the wall does it reach?", 2,
             r"\(\sqrt{6.5^2-2.5^2}=\sqrt{36}=6\) m", 'her error: Pythagoras'),
            (r"A triangle has sides \(20\) cm, \(21\) cm and \(29\) cm. Show that it is right-angled.", 2, r"\(20^2+21^2=841=29^2\)", 'her error: Pythagoras check'),
            (r"A rectangle has diagonal \(25\) cm and length \(24\) cm. Find its width.", 2, r"\(\sqrt{25^2-24^2}=\sqrt{49}=7\) cm", 'her error: Pythagoras'),
        ]),
        dict(intro='A circular pond has diameter \(26\) m. Give answers to \(2\) decimal places.', parts=[
            (r"Find the circumference of the pond.", 1, r"\(\pi\times26=81.68\) m", 'her error: circumference vs area'),
            (r"Find the area of the pond.", 2, r"\(\pi\times13^2=530.93\ \text{m}^2\)", 'her error: circumference vs area'),
            (r"A path \(1\) m wide is built around the outside of the pond. Find the area of the path.", 2,
             r"Outer radius \(14\) m: \(\pi\times14^2-\pi\times13^2=\pi(196-169)=27\pi=84.82\ \text{m}^2\)", 'her error: circle areas'),
        ]),
        dict(intro=r'\(A\) is the point \((-2,3)\) and \(B\) is the point \((6,-5)\).', parts=[
            (r"Find the midpoint \(M\) of \(AB\).", 2, r"\(\left(\dfrac{-2+6}{2},\dfrac{3-5}{2}\right)=(2,-1)\)", 'her error: midpoint'),
            (r"Find the gradient of \(AB\).", 2, r"\(\dfrac{-5-3}{6-(-2)}=\dfrac{-8}{8}=-1\)", 'her error: gradient'),
            (r"Find the equation of the line through \(M\) that is parallel to \(AB\).", 2, r"\(y=-x+c\); \(-1=-2+c\), so \(c=1\). \(y=-x+1\)", 'her error: parallel lines'),
        ]),
        dict(intro='', parts=[
            (r"Convert \(2.4\ \text{m}^3\) to \(\text{cm}^3\).", 1, r"\(2.4\times1\,000\,000=2\,400\,000\ \text{cm}^3\)", 'her error: volume units'),
            (r"A metal block is \(5\) cm by \(4\) cm by \(3\) cm and has mass \(468\) g. Find its density.", 2, r"Volume \(=60\ \text{cm}^3\); \(468\div60=7.8\ \text{g/cm}^3\)", 'her error: density'),
            (r"Another block of the same metal has volume \(0.25\) litres. Find its mass in kilograms. (\(1\) litre \(=1000\ \text{cm}^3\))", 2,
             r"\(0.25\) L \(=250\ \text{cm}^3\); \(250\times7.8=1950\) g \(=1.95\) kg", 'her error: density'),
        ]),
        dict(intro='', parts=[
            (r"A price increases by \(20\%\) and then decreases by \(30\%\). Show that the overall change is a \(16\%\) decrease.", 3,
             r"Start at \(100\): \(100\times1.2=120\); \(120\times0.7=84\). \(100\to84\) is a \(16\%\) decrease.", 'her error: successive percentages'),
            (r"An item costing \(\$250\) is sold at a profit of \(40\%\). Find the selling price.", 1, r"\(250\times1.4=\$350\)", 'her error: percentage profit'),
            (r"A phone is sold for \(\$270\) at a loss of \(10\%\). Find its cost price.", 1, r"\(270\div0.9=\$300\)", 'her error: percentage loss'),
        ]),
        dict(intro='A car travels \(150\) km at \(60\) km/h, and then \(90\) km at \(45\) km/h.', parts=[
            (r"How long does the first part take?", 1, r"\(150\div60=2.5\) h", 'her error: speed, distance, time'),
            (r"How long does the second part take?", 1, r"\(90\div45=2\) h", 'her error: speed, distance, time'),
            (r"What is the total time in hours?", 1, r"\(2.5+2=4.5\) h", 'her error: speed, distance, time'),
            (r"Find the average speed for the whole journey, to \(1\) decimal place.", 2, r"\(240\div4.5=53.3\) km/h", 'her error: average speed'),
        ]),
        dict(intro=r'In triangle \(ABC\), \(AB=AC\). Angle \(A\) is \((4x)^\circ\) and each base angle is \((x+30)^\circ\).', parts=[
            (r"Write an equation for the sum of the angles.", 1, r"\(4x+2(x+30)=180\)", 'her error: isosceles base angles'),
            (r"Solve it to find \(x\).", 1, r"\(6x+60=180\); \(x=20\)", 'her error: isosceles base angles'),
            (r"Find the three angles of the triangle.", 2, r"\(A=80^\circ\); base angles \(50^\circ\) and \(50^\circ\)", 'her error: isosceles base angles'),
        ]),
        dict(intro=r'At midnight the temperature is \(-8^\circ\text{C}\). By noon it has risen by \(15^\circ\text{C}\). By 6 pm it has fallen by \(11^\circ\text{C}\).', parts=[
            (r"What is the temperature at noon?", 1, r"\(-8+15=7^\circ\text{C}\)", 'her error: integers / thermometer'),
            (r"What is the temperature at 6 pm?", 1, r"\(7-11=-4^\circ\text{C}\)", 'her error: integers / thermometer'),
            (r"What is the difference between the highest and lowest of the three temperatures?", 2, r"Highest \(7\), lowest \(-8\); \(7-(-8)=15^\circ\text{C}\)", 'her error: integers / thermometer'),
        ]),
    ])

PAPERS = [PAPER_E, PAPER_H]
