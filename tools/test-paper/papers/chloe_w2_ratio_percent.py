"""Chloe Sia Kim — 4-week practice plan, Week 2: ratios, rates, unitary method & percentages (Y7 Ch15, Y8 Ch7/Ch10).
Test A = question-bank questions (ids given), Test B = harder, newly authored. Text-only (no figures)."""

YEAR = 'Year 7–8 · Week 2'
SLUG = 'Chloe_W2_Ratio_Percent'
TOPICS = ['Simplifying ratios', 'Sharing in a ratio', 'Unitary method', 'Rates &amp; speed', 'Best buy',
          'Scale &amp; maps', 'Percentage of a quantity', 'Percentage increase / decrease', 'Discount &amp; GST']

PAPER_A = dict(
    code='A',
    title='Year 7–8 Mathematics — Week 2 Practice Test A',
    sub='Ratios, rates &amp; percentages · questions from the question bank',
    mc=[
        (r"Simplify the ratio \(16:56\).", [r"\(2:7\)", r"\(4:14\)", r"\(7:2\)", r"\(8:28\)"], 0, 'fsh-y8-2020-q11ai',
         r"Divide both by \(8\): \(2:7\)"),
        (r"Write the ratio \(3.5\ \text{kg}:4.2\ \text{kg}\) in its simplest form.", [r"\(6:5\)", r"\(35:42\)", r"\(7:8\)", r"\(5:6\)"], 3, 'y8-ep1-q1_ratio',
         r"\(3.5:4.2=35:42=5:6\)"),
        (r"Simplify \(4\ \text{g}:0.36\ \text{kg}\), giving your answer as a ratio without units.", [r"\(1:90\)", r"\(4:0.36\)", r"\(1:9\)", r"\(10:9\)"], 0,
         'form2an2020-q4f', r"\(0.36\ \text{kg}=360\ \text{g}\), so \(4:360=1:90\)"),
        (r"If \(4\) kg of tomatoes cost \(\$14\), how many kilograms of tomatoes can be bought for \(\$35\)?",
         [r"\(8\) kg", r"\(10\) kg", r"\(12\) kg", r"\(14\) kg"], 1, 'y8-10a-q5a', r"\(\$14\div4=\$3.50\) per kg; \(35\div3.5=10\) kg"),
        (r"On a map, \(6\) cm represents \(3\) km. How far apart are two suburbs that are \(22\) cm apart on the map?",
         [r"\(9\) km", r"\(11\) km", r"\(14\) km", r"\(16\) km"], 1, 'y8-10a-q3a', r"\(1\) cm \(=0.5\) km, so \(22\) cm \(=11\) km"),
        (r"Divide \(\$30\) in the ratio \(1:5\).", [r"\(\$5:\$25\)", r"\(\$6:\$24\)", r"\(\$10:\$20\)", r"\(\$1:\$29\)"], 0, 'khs23-y8-t4a-q6',
         r"\(1+5=6\) parts, each \(\$5\): \(\$5:\$25\)"),
        (r"Jack and Jill share a pack of \(60\) jelly beans in the ratio \(2:3\) respectively. How many jelly beans does Jack receive?",
         [r"\(12\)", r"\(20\)", r"\(24\)", r"\(36\)"], 2, 'sgs18-y8-q3b', r"\(60\div5=12\) per part; Jack gets \(2\times12=24\)"),
        (r"In \(15\) hours a train travels \(600\) km. How far will it travel in \(11\) hours at the same rate?",
         [r"\(420\) km", r"\(450\) km", r"\(440\) km", r"\(480\) km"], 2, 'wghs2023-y8-s2q10', r"\(600\div15=40\) km/h; \(40\times11=440\) km"),
        (r"A box of golf balls normally costs \(\$19.50\). In a sale the shop takes \(10\%\) off the price. What is the sale price?",
         [r"\(\$1.95\)", r"\(\$17.50\)", r"\(\$17.55\)", r"\(\$19.40\)"], 2, 'yr7-percentage-revision-77584', r"\(19.50\times0.9=\$17.55\)"),
        (r"Shania buys a dress that has been discounted by \(25\%\). The sale price is \(\$225\). What was the original price?",
         [r"\(\$281.25\)", r"\(\$250\)", r"\(\$300\)", r"\(\$56.25\)"], 2, 'wghs2018-y8-s2q3h', r"\(75\%\) of the original \(=225\), so original \(=225\div0.75=\$300\)"),
    ],
    sa=[
        dict(intro='Simplify each ratio.', parts=[
            (r"\(6:15\)", 1, r"\(2:5\)", 'wghs2023-y8-s2q1a'),
            (r"An athletics team has \(24\) boys and \(18\) girls. Write the ratio of boys to girls in simplest form.", 1, r"\(24:18=4:3\)", 'wghs2023-y8-s2q2a'),
            (r"\(4\ \text{cm}:2\ \text{m}\)", 1, r"\(2\ \text{m}=200\ \text{cm}\), so \(4:200=1:50\)", 'wghs2023-y8-s2q5'),
            (r"Sachin mixes \(2.5\) g of salt with \(100\) g of flour. Write the ratio of salt to flour in simplest form.", 1, r"\(2.5:100=1:40\)", 'f2a22-y8-q2e'),
        ]),
        dict(intro='Use the unitary method.', parts=[
            (r"\(8\) bananas cost \(\$3.60\). How many bananas can be bought for \(\$13.50\)?", 2, r"\(\$3.60\div8=\$0.45\) each; \(13.50\div0.45=30\)", 'y8-10a-q2a'),
            (r"A cake recipe uses \(6\) eggs and \(450\) g of flour. How many grams of flour are needed for \(15\) eggs?", 2, r"\(450\div6=75\) g per egg; \(75\times15=1125\) g", 'y8-10a-q3e'),
        ]),
        dict(intro='Which is the better buy: a \(1.5\) L bottle of lemonade for \(\$3.25\), or a \(375\) mL can for \(80\) cents?', parts=[
            (r"Work out the cost per litre of each, to the nearest cent, and state the better buy.", 3,
             r"Bottle: \(3.25\div1.5\approx\$2.17\) per L. Can: \(0.80\div0.375\approx\$2.13\) per L. The can is the better buy.", 'wghs2018-y8-s2q4c'),
        ]),
        dict(intro='', parts=[
            (r"'Hot Pink' paint is made by mixing red and white paint in the ratio \(5:3\). How much red paint is in a \(4\) L can of 'Hot Pink'?", 2,
             r"\(5+3=8\) parts, each \(0.5\) L; red \(=5\times0.5=2.5\) L", 'wghs2023-y8-s2q6'),
            (r"In a bowl of fruit the ratio of bananas to apples is \(4:3\). There are \(21\) pieces of fruit. How many apples are there?", 2,
             r"\(21\div7=3\) per part; apples \(=3\times3=9\)", 'form2an2020-q3e'),
        ]),
        dict(intro='', parts=[
            (r"Usain Bolt ran \(100\) m in \(9.58\) seconds. Find his average speed in km/h, correct to one decimal place.", 2,
             r"\(\dfrac{0.1\ \text{km}}{9.58\div3600\ \text{h}}\approx37.6\) km/h", 'fsh-y8-2020-q11b'),
            (r"A car travels \(156\) km in \(2\) hours \(24\) minutes. Find its average speed in km/h.", 2,
             r"\(2\text{ h }24\text{ min}=2.4\) h; \(156\div2.4=65\) km/h", 'new (bank style)'),
        ]),
        dict(intro='', parts=[
            (r"Decrease \(\$450\) by \(26\%\).", 2, r"\(450\times0.74=\$333\)", 'wghs2018-y8-s2q3d'),
            (r"The price of a phone is \(\$1085\) including \(10\%\) GST. Find the price without GST, to the nearest cent.", 3,
             r"\(1085\div1.1=\$986.36\)", 'wghs2018-y8-s2q3j'),
        ]),
        dict(intro='', parts=[
            (r"A hockey stick is reduced from \(\$220\) to \(\$165\). What percentage discount has been given?", 2, r"\(\dfrac{55}{220}=25\%\)", 'yr7-percentage-revision-08279'),
            (r"Lily buys a car for \(\$37\,000\) and later sells it for \(\$20\,350\). Calculate her percentage loss.", 2,
             r"Loss \(=\$16\,650\); \(\dfrac{16\,650}{37\,000}=45\%\)", 'khs23-y8-t4b-q22'),
        ]),
        dict(intro='', parts=[
            (r"Find the reduced price of a \(\$3459\) laptop after a discount of \(22\%\).", 2, r"\(3459\times0.78=\$2698.02\)", 'hghs-y7-t4-2024-pct-2'),
            (r"The selling price of a TV is \(\$650\) plus \(10\%\) GST. Find the GST and the total price.", 2, r"GST \(=\$65\); total \(=\$715\)", 'y8-ep1-q7a'),
        ]),
        dict(intro='', parts=[
            (r"In a class of \(28\) students, \(21\) own a mobile phone. What percentage of the class own a phone?", 2, r"\(\dfrac{21}{28}=75\%\)", 'yr7-percentage-revision-43521'),
            (r"Out of \(240\) students, \(12.5\%\) failed a fitness test. How many students passed?", 2, r"\(87.5\%\) passed: \(240\times0.875=210\)", 'khs23-y7-t2-q28'),
        ]),
        dict(intro='', parts=[
            (r"A drawing has a scale of \(1\ \text{cm}:500\ \text{m}\). How long is the line on the drawing that represents a real distance of \(6\) km?", 2,
             r"\(6\ \text{km}=6000\ \text{m}\); \(6000\div500=12\) cm", 'wghs16-y8-p1-s1-q2aiii'),
            (r"\(\dfrac{3}{4}\) of Finn's money equals \(\dfrac{1}{3}\) of Jackson's money. Jackson has \(\$35\) more than Finn. How much does Finn have?", 2,
             r"Jackson \(=\dfrac{9}{4}\) of Finn's; \(\dfrac{5}{4}F=35\Rightarrow F=\$28\)", 'y8-53entry-wm-q13'),
        ]),
    ])

PAPER_B = dict(
    code='B',
    title='Year 7–8 Mathematics — Week 2 Practice Test B',
    sub='Ratios, rates &amp; percentages · a little harder',
    mc=[
        (r"Simplify the ratio \(1.2\ \text{m}:40\ \text{cm}\).", [r"\(3:1\)", r"\(30:1\)", r"\(1:3\)", r"\(12:4\)"], 0, None, r"\(120\ \text{cm}:40\ \text{cm}=3:1\)"),
        (r"\(\$240\) is shared in the ratio \(3:5:4\). What is the largest share?", [r"\(\$80\)", r"\(\$120\)", r"\(\$100\)", r"\(\$60\)"], 2, None,
         r"\(3+5+4=12\) parts, each \(\$20\); largest \(=5\times20=\$100\)"),
        (r"A car uses \(7.5\) L of petrol per \(100\) km. How much petrol does it use for \(360\) km?", [r"\(24\) L", r"\(27\) L", r"\(30\) L", r"\(36\) L"], 1, None,
         r"\(7.5\times3.6=27\) L"),
        (r"Convert \(90\) km/h to metres per second.", [r"\(15\) m/s", r"\(30\) m/s", r"\(324\) m/s", r"\(25\) m/s"], 3, None,
         r"\(90\times1000\div3600=25\) m/s"),
        (r"After a \(20\%\) discount, a bag costs \(\$68\). What was the original price?", [r"\(\$81.60\)", r"\(\$88\)", r"\(\$85\)", r"\(\$90\)"], 2, None,
         r"\(80\%\) of original \(=68\), so original \(=68\div0.8=\$85\)"),
        (r"A price of \(\$60\) is increased by \(15\%\) and then the new price is decreased by \(15\%\). What is the final price?",
         [r"\(\$60\)", r"\(\$58.65\)", r"\(\$51\)", r"\(\$69\)"], 1, None, r"\(60\times1.15=69\); \(69\times0.85=\$58.65\)"),
        (r"The ratio of boys to girls in a class of \(36\) is \(5:7\). How many girls are in the class?", [r"\(15\)", r"\(18\)", r"\(21\)", r"\(25\)"], 2, None,
         r"\(36\div12=3\) per part; girls \(=7\times3=21\)"),
        (r"\(5\) pens cost \(\$6.50\). What is the cost of \(12\) pens at the same price?", [r"\(\$15.60\)", r"\(\$14.30\)", r"\(\$13.00\)", r"\(\$16.50\)"], 0, None,
         r"\(\$1.30\) each; \(12\times1.30=\$15.60\)"),
        (r"What percentage of \(\$3\) is \(45\) cents?", [r"\(1.5\%\)", r"\(13.5\%\)", r"\(15\%\)", r"\(135\%\)"], 2, None, r"\(\dfrac{45}{300}=15\%\)"),
        (r"Red : white \(=2:3\) and white : blue \(=6:5\). What is red : white : blue?", [r"\(2:3:5\)", r"\(4:6:5\)", r"\(2:6:5\)", r"\(4:3:5\)"], 1, None,
         r"Make white equal: \(2:3=4:6\), so red : white : blue \(=4:6:5\)"),
    ],
    sa=[
        dict(intro='Simplify each ratio.', parts=[
            (r"\(2.4\ \text{kg}:800\ \text{g}\)", 2, r"\(2400:800=3:1\)", None),
            (r"\(\dfrac{3}{4}:\dfrac{5}{6}\)", 2, r"\(\dfrac{9}{12}:\dfrac{10}{12}=9:10\)", None),
        ]),
        dict(intro=r"Three partners share a profit of \(\$2100\) in the ratio \(2:3:7\).", parts=[
            (r"Find each partner's share.", 3, r"\(2100\div12=175\); shares \(\$350,\ \$525,\ \$1225\)", None),
            (r"How much more does the largest share get than the smallest share?", 1, r"\(1225-350=\$875\)", None),
            (r"What percentage of the profit is the smallest share? Give your answer to one decimal place.", 1, r"\(\dfrac{2}{12}=16.7\%\)", None),
        ]),
        dict(intro='', parts=[
            (r"A runner takes \(4\) minutes \(30\) seconds to run \(1\) km. Find the speed in km/h, correct to one decimal place.", 2, r"\(4.5\) min \(=0.075\) h; \(1\div0.075\approx13.3\) km/h", None),
            (r"A tap fills \(12\) L in \(45\) seconds. How many litres per minute is this?", 1, r"\(12\times\dfrac{60}{45}=16\) L/min", None),
            (r"How long, in minutes and seconds, will it take to fill a \(60\) L tank?", 1, r"\(60\div16=3.75\) min \(=3\) min \(45\) s", None),
        ]),
        dict(intro=r'A shop sells cereal in three sizes: \(375\) g for \(\$4.50\), \(500\) g for \(\$5.80\) and \(750\) g for \(\$8.55\).', parts=[
            (r"Find the cost per kilogram of each size.", 3, r"\(\$12.00\), \(\$11.60\), \(\$11.40\) per kg", None),
            (r"Which size is the best buy?", 1, r"The \(750\) g box", None),
            (r"How much per kilogram does the best buy save compared with the \(375\) g box?", 1, r"\(12.00-11.40=\$0.60\) per kg", None),
        ]),
        dict(intro='', parts=[
            (r"A jacket costing \(\$240\) is reduced by \(35\%\). The sale price is then reduced by a further \(10\%\). Find the final price.", 3,
             r"\(240\times0.65=156\); \(156\times0.9=\$140.40\)", None),
            (r"Is this the same as a single discount of \(45\%\)? Show your working.", 2, r"No: \(240\times0.55=\$132\), which is not \(\$140.40\)", None),
        ]),
        dict(intro='', parts=[
            (r"A bill is \(\$528\) including \(10\%\) GST. Find the price before GST.", 2, r"\(528\div1.1=\$480\)", None),
            (r"A town's population increased by \(12\%\) to \(2240\). What was the population before the increase?", 2, r"\(2240\div1.12=2000\)", None),
        ]),
        dict(intro='', parts=[
            (r"Blue and yellow paint are mixed in the ratio \(3:5\). A painter uses \(2.4\) L of blue paint. How much yellow paint is used?", 2, r"\(2.4\div3=0.8\) L per part; yellow \(=5\times0.8=4\) L", None),
            (r"How many litres of paint are mixed altogether?", 1, r"\(2.4+4=6.4\) L", None),
            (r"The ratio of cats to dogs at a shelter is \(4:7\) and there are \(18\) more dogs than cats. How many cats and how many dogs are there?", 2,
             r"\(7-4=3\) parts \(=18\), so each part \(=6\); \(24\) cats and \(42\) dogs", None),
        ]),
        dict(intro='', parts=[
            (r"A train travels \(156\) km in \(1\) hour \(45\) minutes. Find its average speed in km/h, correct to one decimal place.", 2, r"\(156\div1.75\approx89.1\) km/h", None),
            (r"Another train travels \(300\) km at an average speed of \(80\) km/h. It leaves at \(8:50\) am. At what time does it arrive?", 2,
             r"\(300\div80=3.75\) h \(=3\) h \(45\) min; \(8:50+3:45=12:35\) pm", None),
        ]),
        dict(intro=r"A map has a scale of \(1:25\,000\).", parts=[
            (r"Two towns are \(3.6\) cm apart on the map. Find the real distance in metres.", 2, r"\(3.6\times25\,000=90\,000\) cm \(=900\) m", None),
            (r"The real distance between two lakes is \(2.4\) km. How far apart are they on the map, in centimetres?", 2, r"\(240\,000\) cm \(\div25\,000=9.6\) cm", None),
        ]),
    ])

PAPERS = [PAPER_A, PAPER_B]
