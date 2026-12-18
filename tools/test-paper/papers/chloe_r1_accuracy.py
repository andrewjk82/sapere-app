"""Chloe Sia Kim — 4-week REVIEW set, Review 1: accuracy slips (money/percent, decimals, time, integers, indices).
Built from Chloe's actual wrong answers in the daily/calc challenges (Nov–Dec 2026). Easy = the same mistakes with friendlier
numbers; Hard = multi-step versions. The 'source' tag in the answer key names the mistake being reviewed. Text-only."""

YEAR = 'Year 7–8 · Review 1'
SLUG = 'Chloe_R1_Accuracy'
TOPICS = ['Percent of money (discount, service charge, GST)', 'Dividing by decimals', 'Adding &amp; subtracting decimals',
          'Multi-step decimal problems', 'Time (before / after / duration)', 'Integers &amp; order of operations',
          'Index laws', 'Division with remainders', 'Units &amp; recurring decimals']

PAPER_E = dict(
    code='Easy', kind='Review · Easy',
    title='Year 7–8 Mathematics — Review 1 (Easy)',
    sub='Accuracy: money, decimals, time, integers &amp; indices',
    mc=[
        (r"A jacket costs \(\$310\). It is discounted by \(20\%\). What is the sale price?", [r"\(\$247\)", r"\(\$248\)", r"\(\$62\)", r"\(\$250\)"], 1,
         'her error: percent of money', r"\(310\times0.8=248\)"),
        (r"A meal costs \(\$50\). A \(25\%\) service charge is added. What is the total to pay?", [r"\(\$62.50\)", r"\(\$62.60\)", r"\(\$75\)", r"\(\$12.50\)"], 0,
         'her error: percent of money', r"\(50\times1.25=62.50\)"),
        (r"Calculate \(31\div0.25\).", [r"\(124\)", r"\(125\)", r"\(7.75\)", r"\(12.4\)"], 0, 'her error: dividing by a decimal',
         r"\(31\div0.25=31\times4=124\)"),
        (r"Calculate \(10\div0.4\).", [r"\(4\)", r"\(25\)", r"\(26\)", r"\(250\)"], 1, 'her error: dividing by a decimal', r"\(100\div4=25\)"),
        (r"Calculate \(8.02-0.8\).", [r"\(7.22\)", r"\(7.23\)", r"\(7.94\)", r"\(0.22\)"], 0, 'her error: decimal subtraction',
         r"\(8.02-0.80=7.22\)"),
        (r"Calculate \(8.15-1.95\).", [r"\(6.4\)", r"\(6.2\)", r"\(6.1\)", r"\(10.1\)"], 1, 'her error: decimal subtraction', r"\(8.15-1.95=6.20\)"),
        (r"What time was it \(50\) minutes before \(11:15\)?", [r"\(10:35\)", r"\(10:25\)", r"\(10:15\)", r"\(10:05\)"], 1, 'her error: time before',
         r"\(11:15-15\text{ min}=11:00\); \(11:00-35\text{ min}=10:25\)"),
        (r"Evaluate \(5^2\times5^3\).", [r"\(625\)", r"\(3125\)", r"\(25\)", r"\(15\,625\)"], 1, 'her error: index laws', r"\(5^{2+3}=5^5=3125\)"),
        (r"Calculate \(828\div13\).", [r"\(63\) remainder \(7\)", r"\(63\) remainder \(9\)", r"\(64\) remainder \(7\)", r"\(62\) remainder \(9\)"], 1,
         'her error: division with remainder', r"\(13\times63=819\); \(828-819=9\)"),
        (r"The temperature at 6 am is \(-7^\circ\text{C}\). It rises by \(12^\circ\text{C}\). What is the new temperature?",
         [r"\(-19^\circ\text{C}\)", r"\(-5^\circ\text{C}\)", r"\(5^\circ\text{C}\)", r"\(19^\circ\text{C}\)"], 2, 'her error: integers', r"\(-7+12=5\)"),
    ],
    sa=[
        dict(intro='', parts=[
            (r"A jacket costs \(\$310\) and is discounted by \(20\%\). Find the sale price.", 2, r"\(310\times0.8=\$248\)", 'her error: percent of money'),
            (r"A meal costs \(\$130\). A \(20\%\) service charge is added. Find the total to pay.", 2, r"\(130\times1.2=\$156\)", 'her error: percent of money'),
        ]),
        dict(intro='Calculate.', parts=[
            (r"\(31\div0.25\)", 1, r"\(31\times4=124\)", 'her error: dividing by a decimal'),
            (r"\(10\div0.4\)", 1, r"\(100\div4=25\)", 'her error: dividing by a decimal'),
            (r"\(6.3\div0.7\)", 1, r"\(63\div7=9\)", 'her error: dividing by a decimal'),
            (r"\(0.9\div0.03\)", 1, r"\(90\div3=30\)", 'her error: dividing by a decimal'),
        ]),
        dict(intro='Calculate.', parts=[
            (r"\(8.02-0.8\)", 1, r"\(7.22\)", 'her error: decimal subtraction'),
            (r"\(8.15-1.95\)", 1, r"\(6.2\)", 'her error: decimal subtraction'),
            (r"\(0.7+6.7\)", 1, r"\(7.4\)", 'her error: decimals'),
            (r"\(12.5-4.75\)", 1, r"\(7.75\)", 'her error: decimal subtraction'),
        ]),
        dict(intro=r'A builder mixes \(0.7\) kg of sand with \(6.7\) kg more sand. She needs this amount of mixture for each of \(2\) jobs. She already has \(4.3\) kg of mixture ready.', parts=[
            (r"How much mixture is needed for one job?", 1, r"\(0.7+6.7=7.4\) kg", 'her error: multi-step decimals'),
            (r"How much mixture is needed for \(2\) jobs?", 1, r"\(7.4\times2=14.8\) kg", 'her error: multi-step decimals'),
            (r"How many more kilograms must she make?", 1, r"\(14.8-4.3=10.5\) kg", 'her error: multi-step decimals'),
        ]),
        dict(intro='', parts=[
            (r"What time was it \(50\) minutes before \(11:15\)?", 2, r"\(11:15\to11:00\) is \(15\) min; \(35\) min more gives \(10:25\)", 'her error: time before'),
            (r"How much time passes from \(5:20\) pm to \(8:05\) pm?", 2, r"\(5:20\to8:00\) is \(2\) h \(40\) min, plus \(5\) min: \(2\) h \(45\) min", 'her error: time elapsed'),
        ]),
        dict(intro='Calculate.', parts=[
            (r"\(-7+12\)", 1, r"\(5\)", 'her error: integers'),
            (r"\(-4-9\)", 1, r"\(-13\)", 'her error: integers'),
            (r"\(6-11\)", 1, r"\(-5\)", 'her error: integers'),
            (r"\((-3)\times(-4)\)", 1, r"\(12\)", 'her error: integers'),
        ]),
        dict(intro='Write each answer as a single number.', parts=[
            (r"\(5^2\times5^3\)", 1, r"\(5^5=3125\)", 'her error: index laws'),
            (r"\(2^3\times2^4\)", 1, r"\(2^7=128\)", 'her error: index laws'),
            (r"\(3^4\div3^2\)", 1, r"\(3^2=9\)", 'her error: index laws'),
            (r"\(\left(2^3\right)^2\)", 1, r"\(2^6=64\)", 'her error: index laws'),
        ]),
        dict(intro='', parts=[
            (r"Calculate \(828\div13\), giving the quotient and the remainder.", 2, r"\(13\times63=819\); \(63\) remainder \(9\)", 'her error: division with remainder'),
            (r"Calculate \(500\div7\), giving the quotient and the remainder.", 2, r"\(7\times71=497\); \(71\) remainder \(3\)", 'her error: division with remainder'),
        ]),
        dict(intro='', parts=[
            (r"Write \(7.5\%\) as a decimal.", 1, r"\(0.075\)", 'her error: percent to decimal'),
            (r"Write \(\dfrac{1}{9}\) as a recurring decimal.", 1, r"\(0.\dot{1}\)", 'her error: recurring decimals'),
            (r"Convert \(3.5\ \text{cm}^3\) to \(\text{mm}^3\).", 1, r"\(1\ \text{cm}^3=1000\ \text{mm}^3\), so \(3500\ \text{mm}^3\)", 'her error: volume units'),
        ]),
        dict(intro='', parts=[
            (r"Sand and cement are mixed in the ratio \(1:5\). A builder uses \(36\) kg of the mixture. How many kilograms of cement are used?", 2,
             r"\(36\div6=6\) kg per part; cement \(=5\times6=30\) kg", 'her error: ratio problem'),
            (r"Three packs of pencils cost \(\$4.85\) each. Sam pays with a \(\$20\) note. How much change does he get?", 2, r"\(3\times4.85=14.55\); \(20-14.55=\$5.45\)", 'her error: decimals'),
            (r"A cake needs \(0.35\) kg of flour. How much flour is needed for \(12\) cakes?", 2, r"\(0.35\times12=4.2\) kg", 'her error: decimals'),
        ]),
    ])

PAPER_H = dict(
    code='Hard', kind='Review · Hard',
    title='Year 7–8 Mathematics — Review 1 (Hard)',
    sub='Accuracy: money, decimals, time, integers &amp; indices · multi-step',
    mc=[
        (r"A jacket costs \(\$480\). It is discounted by \(15\%\) and then \(10\%\) GST is added to the sale price. What is the final price?",
         [r"\(\$448.80\)", r"\(\$432\)", r"\(\$468\)", r"\(\$456.20\)"], 0, 'her error: percent of money', r"\(480\times0.85=408\); \(408\times1.1=\$448.80\)"),
        (r"Calculate \(72\div0.045\).", [r"\(16\)", r"\(160\)", r"\(1600\)", r"\(16\,000\)"], 2, 'her error: dividing by a decimal', r"\(72\,000\div45=1600\)"),
        (r"Calculate \(18.06\div0.07\).", [r"\(25.8\)", r"\(258\)", r"\(2580\)", r"\(2.58\)"], 1, 'her error: dividing by a decimal', r"\(1806\div7=258\)"),
        (r"Calculate \(9.4-3.275-1.88\).", [r"\(4.245\)", r"\(4.345\)", r"\(5.145\)", r"\(4.255\)"], 0, 'her error: decimal subtraction', r"\(9.400-3.275=6.125\); \(6.125-1.880=4.245\)"),
        (r"What time is \(70\) minutes after \(11:50\) pm?", [r"\(12:60\) am", r"\(12:50\) am", r"\(1:00\) am", r"\(1:10\) am"], 2, 'her error: time after',
         r"\(11:50\text{ pm}+10\text{ min}=12:00\); \(+60\text{ min}=1:00\) am"),
        (r"A film starts at \(7:45\) pm and ends at \(10:20\) pm. How long is the film?", [r"\(2\) h \(25\) min", r"\(2\) h \(35\) min", r"\(3\) h \(25\) min", r"\(2\) h \(45\) min"], 1,
         'her error: time elapsed', r"\(7:45\to10:00\) is \(2\) h \(15\) min; plus \(20\) min \(=2\) h \(35\) min"),
        (r"Evaluate \(-3+4\times(-2)-(-5)\).", [r"\(-6\)", r"\(3\)", r"\(-14\)", r"\(-16\)"], 0, 'her error: order of operations / integers',
         r"\(-3-8+5=-6\)"),
        (r"Simplify \(\dfrac{3^2\times3^4}{3^3}\).", [r"\(9\)", r"\(27\)", r"\(81\)", r"\(729\)"], 1, 'her error: index laws', r"\(\dfrac{3^6}{3^3}=3^3=27\)"),
        (r"\(7.2\) L of paint costs \(\$54.00\). What is the cost of \(1\) L?", [r"\(\$6.50\)", r"\(\$7.50\)", r"\(\$7.25\)", r"\(\$8.50\)"], 1, 'her error: dividing decimals', r"\(54\div7.2=7.5\)"),
        (r"Which number is closest to \(48.9\times2.02\)?", [r"\(10\)", r"\(98\)", r"\(980\)", r"\(9.8\)"], 1, 'her error: estimation', r"\(49\times2\approx98\)"),
    ],
    sa=[
        dict(intro=r"A jacket costs \(\$310\).", parts=[
            (r"It is discounted by \(20\%\) and then \(10\%\) GST is added to the sale price. Find the final price.", 3, r"\(310\times0.8=248\); \(248\times1.1=\$272.80\)", 'her error: percent of money'),
            (r"What percentage of the original price is the final price?", 1, r"\(\dfrac{272.80}{310}=88\%\)", 'her error: percent of money'),
            (r"A meal costs \(\$130\) and a \(20\%\) service charge is added. The bill is split equally among \(4\) people. How much does each person pay?", 2,
             r"\(130\times1.2=156\); \(156\div4=\$39\)", 'her error: percent of money'),
        ]),
        dict(intro='Calculate.', parts=[
            (r"\(31\div0.25\)", 1, r"\(124\)", 'her error: dividing by a decimal'),
            (r"\(10\div0.4\)", 1, r"\(25\)", 'her error: dividing by a decimal'),
            (r"\(0.072\div0.0006\)", 1, r"\(720\div6=120\)", 'her error: dividing by a decimal'),
            (r"\(5.6\times0.35\)", 1, r"\(56\times35=1960\); three decimal places: \(1.96\)", 'her error: decimals'),
            (r"\(12.6-3.85+0.475\)", 1, r"\(8.75+0.475=9.225\)", 'her error: decimals'),
        ]),
        dict(intro=r'A builder has \(6.8\) kg of sand and adds \(5.3\) kg more. She needs this total amount for each of \(4\) jobs. She has already bagged \(0.1\) kg towards the total.', parts=[
            (r"How many more kilograms of sand does she need to bag for the \(4\) jobs?", 3, r"\(6.8+5.3=12.1\); \(12.1\times4=48.4\); \(48.4-0.1=48.3\) kg", 'her error: multi-step decimals'),
            (r"The \(48.3\) kg is put into \(2.5\) kg bags. How many full bags can be made and how much sand is left over?", 3,
             r"\(48.3\div2.5=19.32\), so \(19\) full bags use \(47.5\) kg; left over \(0.8\) kg", 'her error: multi-step decimals'),
        ]),
        dict(intro='', parts=[
            (r"A train leaves at \(9:50\) pm and arrives at \(1:15\) am the next day. How long is the journey?", 2, r"\(9:50\text{ pm}\to12:00\) is \(2\) h \(10\) min; plus \(1\) h \(15\) min \(=3\) h \(25\) min", 'her error: time elapsed'),
            (r"A film lasting \(2\) h \(48\) min starts at \(6:35\) pm. At what time does it finish?", 2, r"\(6:35+2\text{ h}=8:35\); \(+48\) min \(=9:23\) pm", 'her error: time after'),
            (r"What time was it \(50\) minutes before \(11:15\) am?", 1, r"\(10:25\) am", 'her error: time before'),
        ]),
        dict(intro='', parts=[
            (r"Evaluate \(-3+4\times(-2)-(-5)\).", 2, r"\(-3-8+5=-6\)", 'her error: integers'),
            (r"Evaluate \((-12+8)\div(-2)\).", 1, r"\((-4)\div(-2)=2\)", 'her error: integers'),
            (r"A diver is at \(-18\) m. She rises \(7\) m and then dives \(12\) m. What is her final depth?", 2, r"\(-18+7=-11\); \(-11-12=-23\) m", 'her error: integers'),
        ]),
        dict(intro='', parts=[
            (r"Write \(2^5\times2^3\) as a single number.", 1, r"\(2^8=256\)", 'her error: index laws'),
            (r"Simplify \(\dfrac{3^2\times3^4}{3^3}\) and write the answer as a single number.", 2, r"\(3^{6-3}=3^3=27\)", 'her error: index laws'),
            (r"A cell divides into \(2\) cells every hour. How many cells are there after \(11\) hours, starting from one cell?", 1, r"\(2^{11}=2048\)", 'her error: powers'),
            (r"How many factors does \(2^{12}\times3^5\) have?", 1, r"\((12+1)(5+1)=78\)", 'her error: factors'),
        ]),
        dict(intro='', parts=[
            (r"Sand and cement are mixed in the ratio \(1:5\). A builder uses \(36\) kg of the mixture. How many kilograms of cement are used?", 2, r"\(36\div6=6\); cement \(=30\) kg", 'her error: ratio problem'),
            (r"A country has a population of \(39\,190\,000\) and an area of \(504\,780\ \text{km}^2\). Find the population density in people per \(\text{km}^2\), to the nearest whole number.", 2,
             r"\(39\,190\,000\div504\,780\approx77.6\approx78\)", 'her error: density / rates'),
        ]),
        dict(intro='', parts=[
            (r"Convert \(3.5\ \text{cm}^3\) to \(\text{mm}^3\).", 1, r"\(3500\ \text{mm}^3\)", 'her error: volume units'),
            (r"Convert \(4.2\ \text{m}^2\) to \(\text{cm}^2\).", 1, r"\(4.2\times10\,000=42\,000\ \text{cm}^2\)", 'her error: area units'),
            (r"Write \(\dfrac{2}{9}\) as a recurring decimal.", 1, r"\(0.\dot{2}\)", 'her error: recurring decimals'),
            (r"Write \(7.5\%\) as a decimal.", 1, r"\(0.075\)", 'her error: percent to decimal'),
        ]),
    ])

PAPERS = [PAPER_E, PAPER_H]
