"""Chloe Sia Kim — 4-week REVIEW set, Review 2: fractions, mixed numerals, ratios and multi-step fraction problems.
Built from Chloe's actual wrong answers in the daily/calc challenges (Nov–Dec 2026). Easy = same mistakes with friendlier
numbers; Hard = multi-step versions. The 'source' tag in the answer key names the mistake being reviewed. Text-only."""

YEAR = 'Year 7–8 · Review 2'
SLUG = 'Chloe_R2_Fractions_Ratios'
TOPICS = ['Multiplying &amp; dividing fractions', 'Adding &amp; subtracting mixed numerals', 'Ratios (simplifying, sharing)',
          'Fractions of a quantity', 'Fractions, decimals &amp; percentages', 'Ordering fractions',
          'Multi-step fraction problems']

PAPER_E = dict(
    code='Easy', kind='Review · Easy',
    title='Year 7–8 Mathematics — Review 2 (Easy)',
    sub='Fractions, mixed numerals &amp; ratios',
    mc=[
        (r"Calculate \(\dfrac{5}{3}\times\dfrac{5}{4}\).", [r"\(\dfrac{25}{12}\)", r"\(\dfrac{10}{7}\)", r"\(\dfrac{25}{7}\)", r"\(\dfrac{5}{12}\)"], 0,
         'her error: multiplying fractions', r"\(\dfrac{5\times5}{3\times4}=\dfrac{25}{12}\)"),
        (r"Calculate \(\dfrac{2}{7}\div\dfrac{3}{8}\).", [r"\(\dfrac{16}{21}\)", r"\(\dfrac{3}{28}\)", r"\(\dfrac{21}{16}\)", r"\(\dfrac{2}{21}\)"], 0,
         'her error: dividing fractions', r"\(\dfrac{2}{7}\times\dfrac{8}{3}=\dfrac{16}{21}\)"),
        (r"Calculate \(1\dfrac{2}{3}-1\dfrac{1}{4}\).", [r"\(\dfrac{5}{12}\)", r"\(\dfrac{1}{12}\)", r"\(\dfrac{7}{12}\)", r"\(\dfrac{1}{2}\)"], 0,
         'her error: mixed numerals', r"\(\dfrac{20}{12}-\dfrac{15}{12}=\dfrac{5}{12}\)"),
        (r"Calculate \(2\dfrac{2}{3}\times\dfrac{3}{5}\).", [r"\(1\dfrac{3}{5}\)", r"\(6\dfrac{2}{15}\)", r"\(1\dfrac{1}{5}\)", r"\(\dfrac{8}{15}\)"], 0,
         'her error: mixed numerals', r"\(\dfrac{8}{3}\times\dfrac{3}{5}=\dfrac{8}{5}=1\dfrac{3}{5}\)"),
        (r"Simplify the ratio \(1\dfrac{1}{2}:2\dfrac{1}{4}\).", [r"\(2:3\)", r"\(3:2\)", r"\(1:2\)", r"\(4:9\)"], 0,
         'her error: ratios with fractions', r"\(\dfrac{3}{2}:\dfrac{9}{4}=6:9=2:3\)"),
        (r"\(36\) kg of sand and cement is mixed in the ratio \(1:5\). How many kilograms is the larger share?", [r"\(6\) kg", r"\(30\) kg", r"\(7.2\) kg", r"\(180\) kg"], 1,
         'her error: sharing in a ratio', r"\(36\div6=6\); larger share \(=5\times6=30\)"),
        (r"Calculate \(3\dfrac{3}{4}+2\dfrac{2}{3}\).", [r"\(6\dfrac{5}{12}\)", r"\(5\dfrac{5}{7}\)", r"\(6\dfrac{1}{2}\)", r"\(6\dfrac{7}{12}\)"], 0,
         'her error: adding mixed numerals', r"\(\dfrac{45}{12}+\dfrac{32}{12}=\dfrac{77}{12}=6\dfrac{5}{12}\)"),
        (r"Which of these fractions is the smallest?", [r"\(\dfrac{5}{7}\)", r"\(\dfrac{12}{21}\)", r"\(\dfrac{2}{3}\)", r"\(\dfrac{9}{14}\)"], 1,
         'her error: ordering fractions', r"Decimals: \(0.714,\ 0.571,\ 0.667,\ 0.643\). Smallest is \(\dfrac{12}{21}\)."),
        (r"Find \(66\dfrac{2}{3}\%\) of \(525\).", [r"\(350\)", r"\(330\)", r"\(375\)", r"\(35\)"], 0,
         'her error: fraction percentages', r"\(66\dfrac{2}{3}\%=\dfrac{2}{3}\); \(525\div3\times2=350\)"),
        (r"Write \(7.5\%\) as a decimal.", [r"\(0.75\)", r"\(0.075\)", r"\(7.5\)", r"\(0.0075\)"], 1,
         'her error: percent to decimal', r"\(7.5\div100=0.075\)"),
    ],
    sa=[
        dict(intro='Calculate. Give each answer as a fraction in simplest form or as a mixed numeral.', parts=[
            (r"\(\dfrac{2}{3}\times\dfrac{1}{4}+\dfrac{1}{4}\)", 2, r"\(\dfrac{1}{6}+\dfrac{1}{4}=\dfrac{2}{12}+\dfrac{3}{12}=\dfrac{5}{12}\)", 'her error: multi-step fractions'),
            (r"\(\dfrac{5}{6}\div\dfrac{2}{3}\)", 2, r"\(\dfrac{5}{6}\times\dfrac{3}{2}=\dfrac{15}{12}=1\dfrac{1}{4}\)", 'her error: dividing fractions'),
        ]),
        dict(intro='Calculate.', parts=[
            (r"\(4\dfrac{1}{2}-2\dfrac{3}{4}\)", 2, r"\(\dfrac{18}{4}-\dfrac{11}{4}=\dfrac{7}{4}=1\dfrac{3}{4}\)", 'her error: mixed numerals'),
            (r"\(2\dfrac{1}{5}\times1\dfrac{2}{3}\)", 2, r"\(\dfrac{11}{5}\times\dfrac{5}{3}=\dfrac{11}{3}=3\dfrac{2}{3}\)", 'her error: mixed numerals'),
        ]),
        dict(intro='', parts=[
            (r"Simplify the ratio \(1\dfrac{1}{2}:3\).", 1, r"\(\dfrac{3}{2}:3=3:6=1:2\)", 'her error: ratios with fractions'),
            (r"Share \(36\) kg in the ratio \(1:5\).", 2, r"\(36\div6=6\); shares are \(6\) kg and \(30\) kg", 'her error: sharing in a ratio'),
            (r"Share \(\$45\) in the ratio \(2:3\). How much is the smaller share?", 1, r"\(45\div5=9\); smaller share \(=2\times9=\$18\)", 'her error: sharing in a ratio'),
        ]),
        dict(intro='A baker has \(2\) kg of dough. She uses \(\dfrac{3}{5}\) of it to make bread.', parts=[
            (r"How much dough is used for bread?", 2, r"\(\dfrac{3}{5}\times2=\dfrac{6}{5}=1\dfrac{1}{5}\) kg", 'her error: baker dough (fraction of a quantity)'),
            (r"How much dough is left?", 2, r"\(2-\dfrac{6}{5}=\dfrac{4}{5}\) kg", 'her error: baker dough (fraction of a quantity)'),
        ]),
        dict(intro='A tank holds \(60\) litres when full. It is \(\dfrac{1}{4}\) full.', parts=[
            (r"How many litres of water are in the tank?", 1, r"\(60\div4=15\) L", 'her error: tank problem'),
            (r"\(\dfrac{2}{5}\) of the water is used. How many litres are used?", 1, r"\(15\div5\times2=6\) L", 'her error: tank problem'),
            (r"How many litres of water remain in the tank?", 2, r"\(15-6=9\) L", 'her error: tank problem'),
        ]),
        dict(intro='', parts=[
            (r"Write \(\dfrac{3}{8}\) as a percentage.", 1, r"\(3\div8=0.375=37.5\%\)", 'her error: fraction to percent'),
            (r"Write \(7.5\%\) as a decimal.", 1, r"\(0.075\)", 'her error: percent to decimal'),
            (r"Find \(66\dfrac{2}{3}\%\) of \(525\).", 2, r"\(\dfrac{2}{3}\times525=350\)", 'her error: fraction percentages'),
        ]),
        dict(intro='', parts=[
            (r"Write \(\dfrac{5}{7},\ \dfrac{12}{21},\ \dfrac{2}{3},\ \dfrac{9}{14}\) in order from smallest to largest.", 2,
             r"Decimals: \(0.571,\ 0.643,\ 0.667,\ 0.714\). Order: \(\dfrac{12}{21},\ \dfrac{9}{14},\ \dfrac{2}{3},\ \dfrac{5}{7}\)", 'her error: ordering fractions'),
            (r"Which is larger, \(\dfrac{7}{12}\) or \(\dfrac{5}{9}\)? Show your working.", 2, r"Common denominator \(36\): \(\dfrac{21}{36}\) and \(\dfrac{20}{36}\). So \(\dfrac{7}{12}\) is larger.", 'her error: comparing fractions'),
        ]),
        dict(intro=r'Liam reads \(\dfrac{5}{9}\) of his book on Saturday and \(\dfrac{2}{9}\) of it on Sunday. The book has \(270\) pages.', parts=[
            (r"What fraction of the book has he read?", 1, r"\(\dfrac{5}{9}+\dfrac{2}{9}=\dfrac{7}{9}\)", 'her error: Liam fraction problem'),
            (r"What fraction of the book is left to read?", 1, r"\(1-\dfrac{7}{9}=\dfrac{2}{9}\)", 'her error: Liam fraction problem'),
            (r"How many pages are left?", 2, r"\(270\div9\times2=60\) pages", 'her error: Liam fraction problem'),
        ]),
        dict(intro='Red and white paint are mixed in the ratio \(2:3\).', parts=[
            (r"A painter uses \(10\) litres of red paint. How many litres of white paint are needed?", 1, r"\(10\div2\times3=15\) L", 'her error: ratio problem'),
            (r"How many litres of paint are in the mixture altogether?", 1, r"\(10+15=25\) L", 'her error: ratio problem'),
            (r"What fraction of the mixture is red paint?", 1, r"\(\dfrac{2}{5}\)", 'her error: ratio to fraction'),
        ]),
        dict(intro=r'A garden of area \(240\ \text{m}^2\) is divided: \(\dfrac{1}{2}\) vegetables, \(\dfrac{1}{3}\) flowers and the rest lawn.', parts=[
            (r"What fraction of the garden is lawn?", 2, r"\(1-\dfrac{1}{2}-\dfrac{1}{3}=\dfrac{6}{6}-\dfrac{3}{6}-\dfrac{2}{6}=\dfrac{1}{6}\)", 'her error: garden fraction problem'),
            (r"What is the area of the lawn?", 1, r"\(240\div6=40\ \text{m}^2\)", 'her error: garden fraction problem'),
            (r"How many square metres larger is the vegetable area than the flower area?", 2, r"\(120-80=40\ \text{m}^2\)", 'her error: garden fraction problem'),
        ]),
    ])

PAPER_H = dict(
    code='Hard', kind='Review · Hard',
    title='Year 7–8 Mathematics — Review 2 (Hard)',
    sub='Fractions, ratios &amp; multi-step problems',
    mc=[
        (r"Calculate \(\dfrac{3}{4}\div\dfrac{5}{6}\).", [r"\(\dfrac{9}{10}\)", r"\(\dfrac{5}{8}\)", r"\(\dfrac{10}{9}\)", r"\(\dfrac{2}{5}\)"], 0,
         'her error: dividing fractions', r"\(\dfrac{3}{4}\times\dfrac{6}{5}=\dfrac{18}{20}=\dfrac{9}{10}\)"),
        (r"Calculate \(4\dfrac{1}{6}-1\dfrac{5}{8}\).", [r"\(2\dfrac{13}{24}\)", r"\(3\dfrac{11}{24}\)", r"\(2\dfrac{1}{2}\)", r"\(2\dfrac{11}{24}\)"], 0,
         'her error: mixed numerals', r"\(\dfrac{25}{6}-\dfrac{13}{8}=\dfrac{100}{24}-\dfrac{39}{24}=\dfrac{61}{24}=2\dfrac{13}{24}\)"),
        (r"Calculate \(1\dfrac{3}{5}\div\dfrac{2}{3}\).", [r"\(2\dfrac{2}{5}\)", r"\(1\dfrac{1}{15}\)", r"\(2\dfrac{1}{5}\)", r"\(1\dfrac{3}{10}\)"], 0,
         'her error: dividing mixed numerals', r"\(\dfrac{8}{5}\times\dfrac{3}{2}=\dfrac{24}{10}=2\dfrac{2}{5}\)"),
        (r"\(A:B=3:4\) and \(B:C=6:5\). Find \(A:B:C\).", [r"\(9:12:10\)", r"\(3:4:5\)", r"\(3:6:5\)", r"\(18:24:5\)"], 0,
         'her error: ratio chains', r"Make \(B\) equal: \(A:B=9:12\) and \(B:C=12:10\), so \(A:B:C=9:12:10\)"),
        (r"Write \(\dfrac{5}{16}\) as a percentage.", [r"\(31.25\%\)", r"\(3.125\%\)", r"\(32.5\%\)", r"\(0.3125\%\)"], 0,
         'her error: fraction to percent', r"\(5\div16=0.3125=31.25\%\)"),
        (r"A price rises by \(20\%\) and then falls by \(20\%\). What is the overall change?", [r"No change", r"\(4\%\) decrease", r"\(4\%\) increase", r"\(40\%\) decrease"], 1,
         'her error: successive percentages', r"\(1.2\times0.8=0.96\), a \(4\%\) decrease"),
        (r"Find \(\dfrac{2}{5}\) of \(\dfrac{3}{4}\) of \(80\).", [r"\(24\)", r"\(30\)", r"\(48\)", r"\(12\)"], 0,
         'her error: fraction of a fraction', r"\(\dfrac{3}{4}\times80=60\); \(\dfrac{2}{5}\times60=24\)"),
        (r"Calculate \(\dfrac{2}{3}+\dfrac{3}{4}\div\dfrac{9}{8}\).", [r"\(1\dfrac{1}{3}\)", r"\(1\dfrac{7}{27}\)", r"\(\dfrac{4}{9}\)", r"\(1\dfrac{1}{9}\)"], 0,
         'her error: order of operations', r"Divide first: \(\dfrac{3}{4}\times\dfrac{8}{9}=\dfrac{2}{3}\); then \(\dfrac{2}{3}+\dfrac{2}{3}=\dfrac{4}{3}=1\dfrac{1}{3}\)"),
        (r"Write \(\dfrac{5}{6}\) as a recurring decimal.", [r"\(0.8\dot{3}\)", r"\(0.\dot{8}\)", r"\(0.83\)", r"\(0.\dot{8}\dot{3}\)"], 0,
         'her error: recurring decimals', r"\(5\div6=0.8333\ldots=0.8\dot{3}\)"),
        (r"Increase \(240\) by \(12.5\%\).", [r"\(270\)", r"\(252\)", r"\(268\)", r"\(30\)"], 0,
         'her error: percent increase', r"\(240\times1.125=270\)"),
    ],
    sa=[
        dict(intro='Calculate. Give each answer in simplest form.', parts=[
            (r"\(3\dfrac{1}{3}\times2\dfrac{1}{4}\)", 2, r"\(\dfrac{10}{3}\times\dfrac{9}{4}=\dfrac{90}{12}=7\dfrac{1}{2}\)", 'her error: mixed numerals'),
            (r"\(5\dfrac{1}{6}-2\dfrac{3}{4}\)", 2, r"\(\dfrac{62}{12}-\dfrac{33}{12}=\dfrac{29}{12}=2\dfrac{5}{12}\)", 'her error: mixed numerals'),
            (r"\(2\dfrac{1}{4}\div1\dfrac{1}{8}\)", 2, r"\(\dfrac{9}{4}\times\dfrac{8}{9}=2\)", 'her error: dividing mixed numerals'),
        ]),
        dict(intro='A baker makes \(3\) kg of dough. She uses \(\dfrac{2}{5}\) of it for bread and \(\dfrac{3}{4}\) of what remains for rolls.', parts=[
            (r"How much dough is used for bread?", 1, r"\(\dfrac{2}{5}\times3=\dfrac{6}{5}=1.2\) kg", 'her error: baker dough (multi-step)'),
            (r"How much dough remains after the bread?", 1, r"\(3-\dfrac{6}{5}=\dfrac{9}{5}=1.8\) kg", 'her error: baker dough (multi-step)'),
            (r"How much dough is used for rolls?", 2, r"\(\dfrac{3}{4}\times\dfrac{9}{5}=\dfrac{27}{20}=1\dfrac{7}{20}\) kg", 'her error: baker dough (multi-step)'),
            (r"How much dough is left over at the end?", 1, r"\(\dfrac{9}{5}-\dfrac{27}{20}=\dfrac{36}{20}-\dfrac{27}{20}=\dfrac{9}{20}\) kg", 'her error: baker dough (multi-step)'),
        ]),
        dict(intro='A tank is \(\dfrac{2}{5}\) full. After \(18\) litres are added it is \(\dfrac{7}{10}\) full.', parts=[
            (r"What fraction of the tank do the \(18\) litres fill?", 2, r"\(\dfrac{7}{10}-\dfrac{2}{5}=\dfrac{7}{10}-\dfrac{4}{10}=\dfrac{3}{10}\)", 'her error: tank problem (multi-step)'),
            (r"What is the capacity of the tank?", 2, r"\(\dfrac{3}{10}\) is \(18\) L, so \(\dfrac{1}{10}\) is \(6\) L and the capacity is \(60\) L", 'her error: tank problem (multi-step)'),
            (r"Then \(\dfrac{1}{4}\) of the water in the tank is used. How many litres is that?", 2, r"Water in tank \(=\dfrac{7}{10}\times60=42\) L; \(42\div4=10.5\) L", 'her error: tank problem (multi-step)'),
        ]),
        dict(intro=r'Anna, Ben and Cara share \(\$360\) in the ratio \(2:3:4\).', parts=[
            (r"How much does each person receive?", 2, r"\(360\div9=40\); Anna \(\$80\), Ben \(\$120\), Cara \(\$160\)", 'her error: sharing in a ratio'),
            (r"Anna gives \(\dfrac{1}{4}\) of her share to Ben. Write the new ratio of Anna : Ben : Cara in simplest form.", 3,
             r"Anna gives \(\$20\): Anna \(\$60\), Ben \(\$140\), Cara \(\$160\). Ratio \(60:140:160=3:7:8\)", 'her error: ratio chains'),
        ]),
        dict(intro=r'A garden is divided: \(\dfrac{3}{8}\) vegetables, \(\dfrac{1}{4}\) flowers and the rest lawn. The lawn has area \(90\ \text{m}^2\).', parts=[
            (r"What fraction of the garden is lawn?", 2, r"\(1-\dfrac{3}{8}-\dfrac{2}{8}=\dfrac{3}{8}\)", 'her error: garden fraction problem'),
            (r"What is the total area of the garden?", 1, r"\(\dfrac{3}{8}\) is \(90\), so \(\dfrac{1}{8}\) is \(30\) and the total is \(240\ \text{m}^2\)", 'her error: garden fraction problem'),
            (r"What is the area of the flower bed?", 1, r"\(\dfrac{1}{4}\times240=60\ \text{m}^2\)", 'her error: garden fraction problem'),
            (r"What is the area of the vegetable patch?", 1, r"\(\dfrac{3}{8}\times240=90\ \text{m}^2\)", 'her error: garden fraction problem'),
        ]),
        dict(intro=r'Liam has \(\$360\). He spends \(\dfrac{5}{9}\) of it on a bike, then \(\dfrac{3}{8}\) of the money that is left on a helmet.', parts=[
            (r"How much does the bike cost?", 2, r"\(360\div9\times5=\$200\)", 'her error: Liam fraction problem'),
            (r"How much does the helmet cost?", 2, r"Left after bike \(=\$160\); \(160\div8\times3=\$60\)", 'her error: Liam fraction problem'),
            (r"How much money does Liam have left?", 1, r"\(160-60=\$100\)", 'her error: Liam fraction problem'),
        ]),
        dict(intro='', parts=[
            (r"Increase \(240\) by \(12.5\%\).", 2, r"\(240\times1.125=270\)", 'her error: percent increase'),
            (r"An item costs \(\$64\). It is reduced by \(25\%\), and the sale price is then reduced by a further \(10\%\). Find the final price.", 2,
             r"\(64\times0.75=48\); \(48\times0.9=\$43.20\)", 'her error: successive percentages'),
        ]),
        dict(intro='', parts=[
            (r"Write \(\dfrac{5}{16}\) as a percentage.", 1, r"\(5\div16=0.3125=31.25\%\)", 'her error: fraction to percent'),
            (r"Write \(0.62,\ \dfrac{5}{8},\ 61\%,\ \dfrac{3}{5}\) in order from smallest to largest.", 2,
             r"As decimals: \(0.62,\ 0.625,\ 0.61,\ 0.6\). Order: \(\dfrac{3}{5},\ 61\%,\ 0.62,\ \dfrac{5}{8}\)", 'her error: ordering fractions'),
            (r"Which is larger, \(\dfrac{7}{12}\) or \(\dfrac{4}{7}\)?", 1, r"\(\dfrac{49}{84}\) and \(\dfrac{48}{84}\), so \(\dfrac{7}{12}\) is larger", 'her error: comparing fractions'),
        ]),
    ])

PAPERS = [PAPER_E, PAPER_H]
