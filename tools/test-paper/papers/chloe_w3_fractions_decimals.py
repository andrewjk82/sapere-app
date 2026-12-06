"""Chloe Sia Kim — 4-week practice plan, Week 3: fractions, decimals, percentage conversions & time (Y7 Ch4/Ch8, Y8 Ch2).
Test A = question-bank questions (ids given; time questions are new), Test B = harder, newly authored. Text-only."""

YEAR = 'Year 7–8 · Week 3'
SLUG = 'Chloe_W3_Fractions_Decimals'
TOPICS = ['Mixed numerals &amp; improper fractions', 'Adding &amp; subtracting fractions', 'Multiplying &amp; dividing fractions',
          'Fractions of a quantity', 'Decimal operations', 'Fraction · decimal · percentage', 'Money problems', 'Time calculations']

PAPER_A = dict(
    code='A',
    title='Year 7–8 Mathematics — Week 3 Practice Test A',
    sub='Fractions, decimals &amp; time · questions from the question bank',
    mc=[
        (r"Convert \(3\dfrac{5}{9}\) to an improper fraction.", [r"\(\dfrac{32}{9}\)", r"\(\dfrac{29}{9}\)", r"\(\dfrac{27}{9}\)", r"\(\dfrac{35}{9}\)"], 0, 'chs2023ass2-q07',
         r"\(3\times9+5=32\), so \(\dfrac{32}{9}\)"),
        (r"Convert \(\dfrac{47}{6}\) to a mixed numeral.", [r"\(7\dfrac{5}{6}\)", r"\(7\dfrac{1}{6}\)", r"\(8\dfrac{5}{6}\)", r"\(6\dfrac{5}{6}\)"], 0, 'y7-4-practice-q3',
         r"\(47=7\times6+5\), so \(7\dfrac{5}{6}\)"),
        (r"Evaluate \(\dfrac{5}{6}-\dfrac{2}{5}\).", [r"\(\dfrac{3}{1}\)", r"\(\dfrac{3}{30}\)", r"\(\dfrac{13}{30}\)", r"\(\dfrac{7}{30}\)"], 2, 'Rjzg82G5aOIqxsyZS0Nc',
         r"\(\dfrac{25}{30}-\dfrac{12}{30}=\dfrac{13}{30}\)"),
        (r"Evaluate \(\dfrac{2}{5}+\dfrac{3}{8}\).", [r"\(\dfrac{3}{4}\)", r"\(\dfrac{5}{13}\)", r"\(\dfrac{29}{40}\)", r"\(\dfrac{31}{40}\)"], 3, 'l0d081s7Ro9Lth56rJVk',
         r"\(\dfrac{16}{40}+\dfrac{15}{40}=\dfrac{31}{40}\)"),
        (r"Evaluate \(7\dfrac{1}{6}-3\dfrac{5}{6}\).", [r"\(4\dfrac{1}{3}\)", r"\(4\dfrac{2}{3}\)", r"\(3\dfrac{1}{3}\)", r"\(3\dfrac{2}{3}\)"], 2, 'RxkUZuPd2IGfQ83s9TaQ',
         r"\(6\dfrac{7}{6}-3\dfrac{5}{6}=3\dfrac{2}{6}=3\dfrac{1}{3}\)"),
        (r"Evaluate \(1\dfrac{7}{8}+3\dfrac{1}{2}\).", [r"\(4\dfrac{7}{8}\)", r"\(5\dfrac{3}{8}\)", r"\(4\dfrac{8}{10}\)", r"\(5\dfrac{1}{8}\)"], 1, 'jvVE3f5ZRyLvdml4mRc6',
         r"\(1\dfrac{7}{8}+3\dfrac{4}{8}=4\dfrac{11}{8}=5\dfrac{3}{8}\)"),
        (r"Evaluate \(1\dfrac{3}{8}\times2\dfrac{2}{11}\).", [r"\(2\dfrac{1}{4}\)", r"\(2\dfrac{3}{4}\)", r"\(3\dfrac{1}{8}\)", r"\(3\)"], 3, 'oMGPrSnIgCcOpodOvMnX',
         r"\(\dfrac{11}{8}\times\dfrac{24}{11}=3\)"),
        (r"Evaluate \(9\div1\dfrac{4}{5}\).", [r"\(5\)", r"\(16\dfrac{1}{5}\)", r"\(4\)", r"\(6\)"], 0, 'y8-2h-q3g', r"\(9\div\dfrac{9}{5}=9\times\dfrac{5}{9}=5\)"),
        (r"Evaluate \(9.2-2.013\).", [r"\(7.187\)", r"\(7.813\)", r"\(6.187\)", r"\(7.197\)"], 0, 'sgi-y7-2013-t3-nc-q10', r"\(9.200-2.013=7.187\)"),
        (r"Petrol costs \(137\) cents per litre. Find the cost of \(12\) litres.", [r"\(\$164.40\)", r"\(\$1.644\)", r"\(\$14.37\)", r"\(\$16.44\)"], 3, 'wghs-y7-2013-t3-c-q3',
         r"\(137\times12=1644\) cents \(=\$16.44\)"),
    ],
    sa=[
        dict(intro='Evaluate. Give each answer as a mixed numeral in simplest form.', parts=[
            (r"\(8\dfrac{3}{5}-4\dfrac{1}{3}\)", 2, r"\(8\dfrac{9}{15}-4\dfrac{5}{15}=4\dfrac{4}{15}\)", 'y8-2h-q2b'),
            (r"\(3\dfrac{3}{5}\div4\dfrac{1}{6}\) (give an improper or proper fraction)", 2, r"\(\dfrac{18}{5}\times\dfrac{6}{25}=\dfrac{108}{125}\)", 'y8-2h-q3f'),
        ]),
        dict(intro='Evaluate.', parts=[
            (r"\(\dfrac{4}{5}-\dfrac{1}{6}\)", 1, r"\(\dfrac{24}{30}-\dfrac{5}{30}=\dfrac{19}{30}\)", 'mYqba6kHwhUgKn3ElPjP'),
            (r"\(1\dfrac{4}{5}+2\dfrac{1}{2}\)", 2, r"\(3\dfrac{13}{10}\)? no: \(1\dfrac{8}{10}+2\dfrac{5}{10}=3\dfrac{13}{10}=4\dfrac{3}{10}\)", 'Dnv5AC0ahkalczpAmIoq'),
            (r"\(12\div\dfrac{8}{5}\)", 1, r"\(12\times\dfrac{5}{8}=\dfrac{15}{2}=7\dfrac{1}{2}\)", 'TQN5NH3GzfqLN2UT33Wp'),
        ]),
        dict(intro='', parts=[
            (r"There were \(80\) people at a party. \(\dfrac{1}{4}\) wore red, \(\dfrac{3}{8}\) wore blue and the rest wore white. How many people wore white?", 2,
             r"Red \(20\), blue \(30\); white \(=80-50=30\)", 'y8-2h-q6'),
            (r"\(\dfrac{5}{6}\) of a group of \(864\) students play sport. How many students is this?", 1, r"\(864\div6=144\); \(5\times144=720\)", 'IJghKyMJ65qtkGGj15C9'),
            (r"Find \(\dfrac{3}{8}\) of \(24\) km.", 1, r"\(24\div8=3\); \(3\times3=9\) km", 'FXsP352XgNWVQR3m3D17'),
        ]),
        dict(intro='Calculate.', parts=[
            (r"\(12.24+3.68\) and \(9.51-4.34\)", 2, r"\(15.92\) and \(5.17\)", 'sgi-y7-2017-q1e'),
            (r"\(86.55\div0.5\)", 1, r"\(865.5\div5=173.1\)", 'y7-7f-q1'),
            (r"\(0.02\times0.13\)", 1, r"\(2\times13=26\); four decimal places: \(0.0026\)", 'wghs-y7-2015-t3-s1-q3'),
            (r"\(2015-20.15\)", 1, r"\(1994.85\)", 'wghs-y7-2015-t3-s3-q11'),
        ]),
        dict(intro='', parts=[
            (r"A ribbon costs \(\$3.15\) per metre. What is the cost of \(4\) metres?", 1, r"\(3.15\times4=\$12.60\)", 'y7-7-practice-q9'),
            (r"Petrol costs \(137\) cents per litre. Find the cost of \(12\) litres in dollars.", 1, r"\(1644\) cents \(=\$16.44\)", 'wghs-y7-2013-t3-c-q3'),
            (r"Mia buys \(3\) notebooks at \(\$2.85\) each and pays with a \(\$20\) note. How much change does she receive?", 2, r"\(3\times2.85=\$8.55\); \(20-8.55=\$11.45\)", 'new (bank style)'),
        ]),
        dict(intro='', parts=[
            (r"Write \(0.75\) as a fraction in simplest form.", 1, r"\(\dfrac{75}{100}=\dfrac{3}{4}\)", 'y7-7b-q2'),
            (r"Write \(37.5\%\) as a decimal and as a fraction in simplest form.", 2, r"\(0.375\) and \(\dfrac{375}{1000}=\dfrac{3}{8}\)", 'y8-7a-q8i'),
            (r"Write \(2.63\) as a mixed numeral.", 1, r"\(2\dfrac{63}{100}\)", 'y7-7b-q4'),
        ]),
        dict(intro='Time calculations.', parts=[
            (r"How much time passes from \(5:20\) pm to \(8:05\) pm?", 2, r"\(5:20\to8:00\) is \(2\) h \(40\) min, plus \(5\) min: \(2\) h \(45\) min", 'new (calc-challenge style)'),
            (r"What time is \(40\) minutes after \(6:50\) am?", 1, r"\(6:50+10\) min \(=7:00\), plus \(30\) min \(=7:30\) am", 'new (calc-challenge style)'),
            (r"Write \(7:35\) pm in 24-hour time.", 1, r"\(19:35\)", 'new (calc-challenge style)'),
            (r"A film starts at \(6:45\) pm and lasts \(2\) hours \(35\) minutes. At what time does it finish?", 2, r"\(6:45+2\text{ h}=8:45\); \(+35\) min \(=9:20\) pm", 'new (calc-challenge style)'),
        ]),
        dict(intro='Fraction problems.', parts=[
            (r"A water tank starts full. \(\dfrac{2}{5}\) of the tank is used in the morning and \(\dfrac{1}{6}\) in the afternoon. What fraction of the tank is left?", 2,
             r"\(1-\dfrac{12}{30}-\dfrac{5}{30}=\dfrac{13}{30}\)", 'new (calc-challenge style)'),
            (r"Liam read \(\dfrac{5}{9}\) of a book on Monday and \(\dfrac{7}{9}\) of the book's pages... no: of a second book on Tuesday. How many books has he read in total? Give your answer as a mixed numeral.", 1,
             r"\(\dfrac{12}{9}=1\dfrac{3}{9}=1\dfrac{1}{3}\)", 'new (calc-challenge style)'),
            (r"A baker makes \(3\dfrac{1}{3}\) kg of dough. \(\dfrac{1}{5}\) kg is set aside and the rest is divided equally into \(3\) loaves. How heavy is each loaf? Give your answer as a mixed numeral.", 3,
             r"\(3\dfrac{1}{3}-\dfrac{1}{5}=\dfrac{50-3}{15}=\dfrac{47}{15}\); \(\dfrac{47}{15}\div3=\dfrac{47}{45}=1\dfrac{2}{45}\) kg", 'new (calc-challenge style)'),
        ]),
        dict(intro='', parts=[
            (r"Write \(\dfrac{2}{3}\) as a percentage.", 1, r"\(66\dfrac{2}{3}\%\)", 'new (bank style)'),
            (r"Write \(\dfrac{7}{8}\) as a percentage.", 1, r"\(87.5\%\)", 'new (bank style)'),
            (r"Write \(15\%\) as a fraction in simplest form.", 1, r"\(\dfrac{15}{100}=\dfrac{3}{20}\)", 'new (bank style)'),
        ]),
    ])

PAPER_B = dict(
    code='B',
    title='Year 7–8 Mathematics — Week 3 Practice Test B',
    sub='Fractions, decimals &amp; time · a little harder',
    mc=[
        (r"Convert \(7\dfrac{3}{8}\) to an improper fraction.", [r"\(\dfrac{56}{8}\)", r"\(\dfrac{59}{8}\)", r"\(\dfrac{73}{8}\)", r"\(\dfrac{21}{8}\)"], 1, None, r"\(7\times8+3=59\)"),
        (r"Evaluate \(\dfrac{3}{4}+\dfrac{5}{6}\).", [r"\(1\dfrac{5}{12}\)", r"\(1\dfrac{7}{12}\)", r"\(1\dfrac{1}{2}\)", r"\(1\dfrac{1}{12}\)"], 1, None,
         r"\(\dfrac{9}{12}+\dfrac{10}{12}=\dfrac{19}{12}=1\dfrac{7}{12}\)"),
        (r"Evaluate \(5\dfrac{1}{4}-2\dfrac{7}{8}\).", [r"\(3\dfrac{3}{8}\)", r"\(2\dfrac{5}{8}\)", r"\(2\dfrac{3}{8}\)", r"\(3\dfrac{5}{8}\)"], 2, None,
         r"\(\dfrac{42}{8}-\dfrac{23}{8}=\dfrac{19}{8}=2\dfrac{3}{8}\)"),
        (r"Evaluate \(2\dfrac{2}{3}\times1\dfrac{1}{8}\).", [r"\(2\dfrac{7}{12}\)", r"\(3\)", r"\(2\dfrac{11}{24}\)", r"\(3\dfrac{1}{3}\)"], 1, None,
         r"\(\dfrac{8}{3}\times\dfrac{9}{8}=3\)"),
        (r"Evaluate \(\dfrac{3}{5}\div6\).", [r"\(\dfrac{18}{5}\)", r"\(\dfrac{2}{5}\)", r"\(\dfrac{1}{10}\)", r"\(\dfrac{3}{11}\)"], 2, None, r"\(\dfrac{3}{5}\times\dfrac{1}{6}=\dfrac{3}{30}=\dfrac{1}{10}\)"),
        (r"Evaluate \(8.4-3.275\).", [r"\(5.225\)", r"\(5.175\)", r"\(4.125\)", r"\(5.125\)"], 3, None, r"\(8.400-3.275=5.125\)"),
        (r"Evaluate \(0.45\times0.6\).", [r"\(2.7\)", r"\(0.27\)", r"\(0.027\)", r"\(27\)"], 1, None, r"\(45\times6=270\); three decimal places: \(0.270=0.27\)"),
        (r"Evaluate \(7.2\div0.08\).", [r"\(9\)", r"\(900\)", r"\(90\)", r"\(0.9\)"], 2, None, r"\(720\div8=90\)"),
        (r"Which of these is the greatest?", [r"\(0.62\)", r"\(\dfrac{5}{8}\)", r"\(61\%\)", r"\(\dfrac{3}{5}\)"], 1, None, r"\(0.62,\ 0.625,\ 0.61,\ 0.6\): the greatest is \(\dfrac{5}{8}\)"),
        (r"A bus leaves at \(9:50\) am and the trip takes \(3\) hours \(25\) minutes. At what time does it arrive?", [r"\(12:75\) pm", r"\(1:05\) pm", r"\(1:15\) pm", r"\(1:25\) pm"], 2, None,
         r"\(9:50+3\text{ h}=12:50\); \(+25\) min \(=1:15\) pm"),
    ],
    sa=[
        dict(intro='Evaluate. Give each answer in simplest form.', parts=[
            (r"\(6\dfrac{1}{3}-2\dfrac{5}{6}\)", 2, r"\(\dfrac{38}{6}-\dfrac{17}{6}=\dfrac{21}{6}=3\dfrac{1}{2}\)", None),
            (r"\(2\dfrac{1}{4}\div1\dfrac{1}{8}\)", 2, r"\(\dfrac{9}{4}\times\dfrac{8}{9}=2\)", None),
        ]),
        dict(intro='Evaluate. Give each answer in simplest form.', parts=[
            (r"\(\dfrac{2}{3}+\dfrac{3}{4}-\dfrac{1}{6}\)", 2, r"\(\dfrac{8}{12}+\dfrac{9}{12}-\dfrac{2}{12}=\dfrac{15}{12}=1\dfrac{1}{4}\)", None),
            (r"\(\dfrac{3}{4}\times2\dfrac{2}{3}\div1\dfrac{1}{3}\)", 2, r"\(\dfrac{3}{4}\times\dfrac{8}{3}=2;\ 2\div\dfrac{4}{3}=\dfrac{3}{2}=1\dfrac{1}{2}\)", None),
        ]),
        dict(intro=r"A tank holds \(240\) L when full. It is \(\dfrac{5}{8}\) full.", parts=[
            (r"How many litres of water are in the tank?", 1, r"\(240\div8=30\); \(5\times30=150\) L", None),
            (r"\(\dfrac{3}{10}\) of the water in the tank is used. How many litres are left?", 2, r"\(\dfrac{7}{10}\) is left: \(150\times0.7=105\) L", None),
            (r"What fraction of the full tank is left? Give your answer in simplest form.", 2, r"\(\dfrac{105}{240}=\dfrac{7}{16}\)", None),
        ]),
        dict(intro='', parts=[
            (r"Calculate \(3.6\times0.25\).", 1, r"\(0.9\)", None),
            (r"Calculate \(12.6\div0.04\).", 1, r"\(1260\div4=315\)", None),
            (r"Write \(\dfrac{5}{8}\) as a decimal.", 1, r"\(0.625\)", None),
            (r"Write these in order from smallest to largest: \(0.62,\ \dfrac{5}{8},\ 61\%,\ \dfrac{3}{5}\).", 2, r"\(\dfrac{3}{5}\ (0.6),\ 61\%\ (0.61),\ 0.62,\ \dfrac{5}{8}\ (0.625)\)", None),
            (r"Round \(7.896\) to two decimal places.", 1, r"\(7.90\)", None),
        ]),
        dict(intro='', parts=[
            (r"Ethan buys \(2.5\) kg of apples at \(\$4.80\) per kg and \(1.5\) kg of grapes at \(\$7.90\) per kg. Find the total cost.", 2, r"\(12.00+11.85=\$23.85\)", None),
            (r"He pays with a \(\$50\) note. How much change does he receive?", 1, r"\(50-23.85=\$26.15\)", None),
            (r"Find the average cost per kilogram of all the fruit, to the nearest cent.", 1, r"\(23.85\div4=\$5.96\)", None),
        ]),
        dict(intro='Time calculations.', parts=[
            (r"A train leaves at \(10:35\) am and arrives at \(2:10\) pm. How long is the journey?", 2, r"\(10:35\to1:35\) is \(3\) h; \(1:35\to2:10\) is \(35\) min: \(3\) h \(35\) min", None),
            (r"A tennis match starts at \(4:50\) pm. The first set lasts \(1\) h \(40\) min, there is a \(25\) minute break, and the second set lasts \(1\) h \(15\) min. At what time does the match finish?", 3,
             r"\(4:50+1:40=6:30\); \(+0:25=6:55\); \(+1:15=8:10\) pm", None),
            (r"Write your answer to part (b) in 24-hour time.", 1, r"\(20:10\)", None),
        ]),
        dict(intro='', parts=[
            (r"Write \(\dfrac{7}{8}\) as a percentage.", 1, r"\(87.5\%\)", None),
            (r"Write \(18\) out of \(24\) as a percentage.", 1, r"\(\dfrac{18}{24}=75\%\)", None),
            (r"Write \(35\%\) as a fraction in simplest form.", 1, r"\(\dfrac{35}{100}=\dfrac{7}{20}\)", None),
            (r"Write \(\dfrac{2}{3}\) as a decimal using dot notation.", 1, r"\(0.\dot{6}\)", None),
            (r"Which is larger: \(0.7\) or \(\dfrac{5}{8}\)? Give a reason.", 1, r"\(0.7\): since \(\dfrac{5}{8}=0.625<0.7\)", None),
        ]),
        dict(intro=r"A bag of flour has mass \(2\dfrac{1}{2}\) kg. Mia uses \(\dfrac{3}{5}\) of the flour for bread and \(\dfrac{1}{4}\) kg for biscuits.", parts=[
            (r"Find the mass of flour used for bread.", 1, r"\(\dfrac{3}{5}\times2\dfrac{1}{2}=\dfrac{3}{5}\times\dfrac{5}{2}=1\dfrac{1}{2}\) kg", None),
            (r"Find the total mass of flour used.", 1, r"\(1\dfrac{1}{2}+\dfrac{1}{4}=1\dfrac{3}{4}\) kg", None),
            (r"Find the mass of flour left.", 2, r"\(2\dfrac{1}{2}-1\dfrac{3}{4}=\dfrac{3}{4}\) kg", None),
            (r"What fraction of the bag is left? Give your answer in simplest form.", 2, r"\(\dfrac{3}{4}\div2\dfrac{1}{2}=\dfrac{3}{4}\times\dfrac{2}{5}=\dfrac{3}{10}\)", None),
        ]),
    ])

PAPERS = [PAPER_A, PAPER_B]
