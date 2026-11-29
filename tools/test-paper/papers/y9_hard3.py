"""Year 9 'Hard questions III' paper (2026-11-29): the user's own 30-question PDF, used as supplied
(blank Q3 and the duplicate Q18 dropped; obvious typos fixed — see the build notes in the chat).
Spec for tools/test-paper/build.py. Single paper, written questions only, so code='' and mc=[]."""
import y9_hard3_figs as F

YEAR = 'Year 9'
SLUG = 'Y9_Hard_Questions_III'
TOPICS = ['Algebraic fractions &amp; factorising', 'Indices &amp; fractional indices', 'Trigonometry &amp; true bearings',
          'Linear equations from word problems', 'Formulas &amp; changing the subject', 'Simultaneous equations',
          'Quadratic equations', 'Proof &amp; similar triangles', 'Coordinate geometry', 'Surface area &amp; volume',
          'Mean &amp; reasoning problems']

KEY_IDEAS = [
    r"<b>Algebraic fractions:</b> factorise first, find a common denominator, then simplify; collect a nested fraction from the inside out.",
    r"<b>Indices:</b> a negative power flips the fraction; \(a^{\frac{m}{n}}=\sqrt[n]{a^m}\); simplify numbers, then each pronumeral.",
    r"<b>Word problems:</b> define the pronumeral, write ONE equation from the words, solve, then check against the story.",
    r"<b>Trigonometry &amp; bearings:</b> draw the right-angled triangle, label O, A, H; bearings are clockwise from north.",
    r"<b>Formulas:</b> undo operations in reverse order; get the wanted pronumeral on its own.",
    r"<b>Proof:</b> state each fact with its reason (isosceles base angles, angle sum, similar triangles); finish with the conclusion asked.",
    r"<b>Coordinate geometry:</b> equal gradients = parallel; gradients multiply to \(-1\) = perpendicular; distance \(=\sqrt{(\Delta x)^2+(\Delta y)^2}\).",
    r"<b>Mensuration:</b> split into simple shapes; subtract holes; surface area = outside faces + any new inside surface.",
    r"<b>Quadratics:</b> rearrange to \(=0\), factorise or complete the square, and reject answers that make no sense.",
]

SRC = 'Y9 Hard questions III'

PAPER = dict(
    code='', kind='Hard Questions', sub='', mc=[], sa=[
        dict(parts=[(r"Simplify \(\dfrac{x}{a^2+ab}-\dfrac{x}{a^2-ab}\).", 3, '', SRC + ' Q1')]),
        dict(parts=[(r"Fully simplify \(\left(\dfrac{x^{16}}{100y^{8}z^{-6}}\right)^{-\frac{3}{2}}\).", 3, '', SRC + ' Q2')]),
        dict(intro=r"The sine of an acute angle \(\theta\) is known to equal \(\dfrac{3}{7}\).", parts=[
            (r"What is the exact value of \(\cos\theta\)?", 2, '', SRC + ' Q4a'),
            (r"What is the value of \(\cos\left(90^\circ-\theta\right)\)?", 1, '', SRC + ' Q4b')]),
        dict(intro=r"Two adjacent buildings are \(457\) m and \(454\) m tall respectively, separated by a short distance. A tight-rope walker decides to set up a rope between the top of each building. Standing at the top of the taller building, the tight-rope walker measures an angle of depression of \(2^\circ\) looking down at the top of the other building.", parts=[
            (r"Sketch a diagram of the situation, annotated with the given information.", 2, '', SRC + ' Q5a'),
            (r"What length of tight-rope is required to join the two buildings? Round to the nearest metre.", 3, '', SRC + ' Q5b')]),
        dict(parts=[(r"Michael's father is six times as old as Michael. In twenty years' time Michael's father will be twice as old as Michael. Let \(m\) be Michael's current age. By forming and solving an equation, find Michael's current age.", 3, '', SRC + ' Q6')]),
        dict(parts=[(r"Simplify \(\dfrac{\left(7a^{2}\times10^{3}\right)\times\left(2b^{4}\times10^{-2}\right)}{4a^{6}b^{-5}\times7a^{-3}b^{7}}\).", 3, '', SRC + ' Q7')]),
        dict(intro=r"Andrew has a certain number of 20-cent coins and twice as many 10-cent coins. The total value of the coins is \(\$12\). Let \(n\) be the number of 20-cent coins.", parts=[
            (r"Write an equation in \(n\) for the total value of the coins.", 2, '', SRC + ' Q8a'),
            (r"Solve your equation to find the number of 10-cent coins and the number of 20-cent coins.", 2, '', SRC + ' Q8b')]),
        dict(intro=r"Consider the formula \(A=\sqrt{s(s-a)(s-b)(s-c)}\).", parts=[
            (r"Find the value of \(A\) if \(a=2\), \(b=3\), \(c=4\) and \(s=6\).", 2, '', SRC + ' Q9a'),
            (r"Rearrange the formula to make \(c\) the subject.", 3, '', SRC + ' Q9b'),
            (r"Find the value of \(c\) if \(A=84\), \(s=21\), \(a=14\) and \(b=13\).", 3, '', SRC + ' Q9c')]),
        dict(intro=r"Tom drove at a constant speed of \(x\) km/h for \(4\) hours. He then increased his speed by \(20\) km/h and drove at this speed for \(2\dfrac{1}{2}\) hours. In total, he travelled a distance of \(427\) km.", parts=[
            (r"Form an equation to represent the information above.", 2, '', SRC + ' Q10a'),
            (r"By solving your equation from part (a), find Tom's original speed.", 3, '', SRC + ' Q10b')]),
        dict(parts=[(r"Simplify \(2x+6-\dfrac{12}{3-\dfrac{3x}{4+x}}\).", 3, '', SRC + ' Q11')]),
        dict(parts=[(r"Simplify \(\dfrac{\left(4x^{4}y^{-2}\right)^{3}}{(2x)^{-2}y^{2}}\times\dfrac{2xy^{-4}}{2x^{5}y}\).", 3, '', SRC + ' Q12')]),
        dict(parts=[(r"Factorise fully \(a(b+c)^{4}-a(b-c)^{4}\).", 3, '', SRC + ' Q13')]),
        dict(parts=[(r"If \(\dfrac{a}{b}=k\), express \(\dfrac{4a-5b}{\sqrt{18a^{2}-4b^{2}}}\) in terms of \(k\).", 3, '', SRC + ' Q14')]),
        dict(intro=r"The diagram shows the positions of boats \(A\) and \(B\) relative to port \(P\). \(A\) is \(45\) km due East of \(P\) and \(B\) is \(30\) km due South of \(P\).", fig=F.bearing_PAB(), parts=[
            (r"Find the true bearing of \(B\) from \(A\). Give your answer correct to the nearest degree.", 3, '', SRC + ' Q15')]),
        dict(intro=r"The following questions are designed to prove Pythagoras' theorem. Do not assume this result in answering the questions. Triangle \(ABC\) is right-angled at \(C\), with \(BC=a\), \(CA=b\) and \(AB=c\). Side \(CA\) is produced to \(D\) such that \(AD=c\), and side \(AC\) is produced to \(E\) such that \(CE=c-b\).", fig=F.pyth_proof(), parts=[
            (r"Prove that \(\triangle BCD\) is similar to \(\triangle ECB\).", 4, '', SRC + ' Q16a'),
            (r"Prove that \(\dfrac{a}{b+c}=\dfrac{c-b}{a}\).", 3, '', SRC + ' Q16b')]),
        dict(intro=r"A group of \(n\) students sat a test and the mean mark was calculated.", parts=[
            (r"When the mark of one student, Pierre, is excluded, the mean increases by \(1\). Find a simplified expression, in terms of \(n\), for Pierre's mark minus the mean of the other students' marks.", 3, '', SRC + ' Q17a'),
            (r"If instead Pierre's mark was halved, the mean would decrease by \(1\). Find a simplified expression, in terms of \(n\), for the mean of the test (including Pierre's mark).", 3, '', SRC + ' Q17b')]),
        dict(parts=[(r"Steven the seagull has found an open lunchbox full of grapes and strawberries. He eats grapes and strawberries at different but constant rates. It takes Steven two and a half minutes to eat five grapes and two strawberries, and four minutes and eighteen seconds to eat six grapes and five strawberries. Use simultaneous equations to determine how long it would take Steven to eat twenty strawberries.", 4, '', SRC + ' Q19')]),
        dict(intro=r"The diagram shows a right-angled triangle with hypotenuse \(c\), other sides \(a\) and \(b\), and an angle \(\theta\).", fig=F.trig_abc(), parts=[
            (r"Use the triangle to find an expression for \(\sin\theta\).", 1, '', SRC + ' Q20a'),
            (r"Show that \((\sin\theta)^{2}+(\cos\theta)^{2}=1\).", 2, '', SRC + ' Q20b')]),
        dict(parts=[(r"Find the equation of the circle with centre \((0,0)\) passing through the point \(\left(2\sqrt{3},\sqrt{6}\right)\).", 2, '', SRC + ' Q21')]),
        dict(parts=[(r"Consider a regular hexagon of side length \(x\). Find a simplified expression for the distance between any two parallel sides.", 2, '', SRC + ' Q22')]),
        dict(intro=r"Newton, Euler and Jock solve a problem together in \(x\) hours. Newton would have taken four hours longer to solve it on his own. Euler would have taken three hours longer to solve it on his own and Jock would have taken three times as long to solve it on his own.", parts=[
            (r"Show that \(x^{2}+\dfrac{7}{4}x-6=0\).", 4, '', SRC + ' Q23a'),
            (r"How long did it take them to solve the problem together? Give your answer in exact form.", 3, '', SRC + ' Q23b')]),
        dict(intro=r"A cylindrical hole is drilled through the prism so that it is open at both ends, as shown in the diagram. The remaining volume after the hole is removed is \(8\ \text{m}^3\).", fig=F.prism_hole(), parts=[
            (r"Show that the radius of the hole must be \(\dfrac{2}{\sqrt{3\pi}}\) m.", 3, '', SRC + ' Q24a'),
            (r"Hence calculate the exact total surface area of the prism.", 4, '', SRC + ' Q24b')]),
        dict(parts=[(r"Solve \(\dfrac{4}{x-1}-\dfrac{5}{x+2}=\dfrac{3}{x}\).", 4, '', SRC + ' Q25')]),
        dict(intro=r"In the diagram, a car is initially at point \(A\). From this point the car travels \(10\) km on a bearing of \(030^\circ\text{T}\) to reach point \(B\). The car then travels on a bearing of \(140^\circ\text{T}\) to point \(C\), which is due east of \(A\). The point \(D\) lies on \(AC\) such that \(BD\) is perpendicular to \(AC\).", fig=F.bearing_car(), parts=[
            (r"Find the length of \(AD\).", 2, '', SRC + ' Q26a'),
            (r"Find the exact length of \(BD\). Hence find the length of \(AC\), giving your answer correct to two decimal places.", 4, '', SRC + ' Q26b')]),
        dict(parts=[(r"The points \(A\left(2+\sqrt{2},-1\right)\), \(B\left(8+\sqrt{2},3\right)\), \(C\left(6+\sqrt{2},6\right)\) and \(D\left(\sqrt{2},2\right)\) are the vertices of the quadrilateral \(ABCD\). Prove that \(ABCD\) is a rectangle.", 4, '', SRC + ' Q27')]),
        dict(intro=r"On the number plane shown, points \(A\) and \(B\) have coordinates \((a,0)\) and \((-a,0)\) respectively, where \(a\) is a positive constant. Point \(P(x,y)\) lies in the first quadrant such that \(PA\) is perpendicular to \(PB\).", fig=F.axes_P(), parts=[
            (r"Show that \(x^{2}+y^{2}=a^{2}\).", 3, '', SRC + ' Q28a'),
            (r"If \(\angle BAP=75^\circ\), find the size of \(\angle BOP\), where \(O\) is the origin, giving clear geometric reasons.", 3, '', SRC + ' Q28b')]),
        dict(parts=[(r"Find an expression for \(b\) given \(\dfrac{2a+1}{b}+\dfrac{1}{c}=\dfrac{1}{3}\). Express your answer as a single fraction.", 3, '', SRC + ' Q29')]),
        dict(intro=r"In the diagram, arc \(PQ\) is one quarter of a circle with centre \(O\) and radius \(8\) cm. The perimeter of rectangle \(OABC\) is \(22\) cm.", fig=F.quarter_circle(), parts=[
            (r"Find the perimeter of the figure \(APBQC\). Give your answer correct to two decimal places.", 4, '', SRC + ' Q30')]),
    ])
PAPERS = [PAPER]

from y9_hard3_sol import SOLUTIONS as _S
SOLUTIONS = {'': _S}
