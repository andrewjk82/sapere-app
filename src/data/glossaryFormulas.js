// Key formulas shown under a glossary term (word search + tap-a-word card), rendered with KaTeX.
// Keyed by the lower-case term exactly as it appears in keyConceptsData.js / glossaryExtra.js; every year level
// that has the term shows it. Always \dfrac for fractions. Add a term here and it appears everywhere.
const T = String.raw;
const f = {};
const add = (terms, tex) => { [].concat(terms).forEach((t) => { f[t.toLowerCase()] = tex; }); };

// Number & fractions
add(['Percentage'], T`\text{Percentage}=\dfrac{\text{part}}{\text{whole}}\times100\%`);
add(['Percentage of a quantity'], T`\dfrac{p}{100}\times\text{quantity}`);
add(['Percentage change'], T`\text{Percentage change}=\dfrac{\text{change}}{\text{original}}\times100\%`);
add(['Equivalent fractions'], T`\dfrac{a}{b}=\dfrac{a\times k}{b\times k}`);
add(['Multiply fractions'], T`\dfrac{a}{b}\times\dfrac{c}{d}=\dfrac{ac}{bd}`);
add(['Divide fractions'], T`\dfrac{a}{b}\div\dfrac{c}{d}=\dfrac{a}{b}\times\dfrac{d}{c}`);
add(['Reciprocal'], T`\text{reciprocal of }\dfrac{a}{b}=\dfrac{b}{a}`);
add(['Scientific notation'], T`a\times10^{n},\quad 1\le a<10`);
add(['Range'], T`\text{Range}=\text{highest}-\text{lowest}`);

// Indices, surds, logs
add(['Index laws', 'Exponent laws', 'Index laws review', 'Index laws extended'], T`a^m\times a^n=a^{m+n},\quad \dfrac{a^m}{a^n}=a^{m-n},\quad (a^m)^n=a^{mn}`);
add(['Zero index'], T`a^0=1`);
add(['Negative index'], T`a^{-n}=\dfrac{1}{a^n}`);
add(['Fractional index', 'Fractional indices'], T`a^{\frac{m}{n}}=\sqrt[n]{a^m}`);
add(['Surd', 'Simplify surds', 'Operations with surds'], T`\sqrt{ab}=\sqrt{a}\times\sqrt{b}`);
add(['Rationalise the denominator'], T`\dfrac{1}{\sqrt{a}}=\dfrac{\sqrt{a}}{a}`);
add(['Logarithm'], T`y=\log_a x\iff a^y=x`);
add(['Logarithm laws', 'Index and logarithm laws'], T`\log_a x+\log_a y=\log_a(xy),\quad \log_a x-\log_a y=\log_a\dfrac{x}{y},\quad \log_a x^n=n\log_a x`);
add(['Natural logarithm'], T`\ln x=\log_e x`);
add(['Euler\'s number', 'The number e'], T`e\approx2.71828`);
add(['Exponential function'], T`y=a^x`);
add(['Exponential growth', 'Exponential growth and decay', 'Exponential decay'], T`A=A_0\,e^{kt}`);
add(['Half-life'], T`A=A_0\left(\dfrac{1}{2}\right)^{\frac{t}{T}}`);
add(['Growth factor', 'Decay factor'], T`A=A_0\,r^{n}`);

// Algebra & graphs
add(['Difference of two squares'], T`a^2-b^2=(a-b)(a+b)`);
add(['Quadratic formula', 'The quadratic formula'], T`x=\dfrac{-b\pm\sqrt{b^2-4ac}}{2a}`);
add(['Discriminant', 'The discriminant'], T`\Delta=b^2-4ac`);
add(['Completing the square'], T`x^2+bx=\left(x+\dfrac{b}{2}\right)^2-\dfrac{b^2}{4}`);
add(['Axis of symmetry', 'Vertex of a parabola'], T`x=-\dfrac{b}{2a}`);
add(['Parabola', 'The parabola', 'Quadratic function'], T`y=ax^2+bx+c`);
add(['Roots of a quadratic', 'Sum and product of roots'], T`\alpha+\beta=-\dfrac{b}{a},\quad \alpha\beta=\dfrac{c}{a}`);
add(['Gradient', 'Gradient from two points'], T`m=\dfrac{y_2-y_1}{x_2-x_1}=\dfrac{\text{rise}}{\text{run}}`);
add(['Linear equation', 'Linear equation y = mx + c', 'Gradient–intercept form', 'Graph a line'], T`y=mx+c`);
add(['Find the equation of a line', 'Tangent line', 'Tangents and normals'], T`y-y_1=m(x-x_1)`);
add(['Parallel gradient'], T`m_1=m_2`);
add(['Perpendicular gradient'], T`m_1\times m_2=-1`);
add(['Midpoint', 'Midpoint formula'], T`M=\left(\dfrac{x_1+x_2}{2},\ \dfrac{y_1+y_2}{2}\right)`);
add(['Distance formula', 'Distance between two points'], T`d=\sqrt{(x_2-x_1)^2+(y_2-y_1)^2}`);
add(['Circle equation'], T`(x-a)^2+(y-b)^2=r^2`);
add(['The circle x² + y² = r²'], T`x^2+y^2=r^2`);
add(['Direct proportion', 'Directly proportional', 'Direct variation'], T`y=kx`);
add(['Inverse variation', 'Inversely proportional'], T`y=\dfrac{k}{x}`);
add(['Remainder theorem'], T`P(a)=\text{remainder when }P(x)\div(x-a)`);
add(['Factor theorem'], T`P(a)=0\iff(x-a)\text{ is a factor}`);
add(['Even function'], T`f(-x)=f(x)`);
add(['Odd function'], T`f(-x)=-f(x)`);
add(['Composite function'], T`(f\circ g)(x)=f\big(g(x)\big)`);
add(['Inverse function'], T`f\big(f^{-1}(x)\big)=x`);
add(['Absolute value'], T`|x|=\begin{cases}x,&x\ge0\\-x,&x<0\end{cases}`);
add(['Sigma notation'], T`\sum_{k=1}^{n}a_k=a_1+a_2+\cdots+a_n`);
add(['Break-even point'], T`\text{Revenue}=\text{Cost}`);

// Geometry & measurement
add(['Circumference'], T`C=2\pi r=\pi d`);
add(['Area of a circle'], T`A=\pi r^2`);
add(['Area of a rectangle'], T`A=l\times w`);
add(['Area of a triangle'], T`A=\dfrac{1}{2}bh`);
add(['Area of a parallelogram'], T`A=bh`);
add(['Trapezium'], T`A=\dfrac{1}{2}(a+b)h`);
add(['Rhombus', 'Kite'], T`A=\dfrac{1}{2}xy`);
add(['Volume of a rectangular prism'], T`V=l\times w\times h`);
add(['Volume of prisms'], T`V=Ah`);
add(['Volume of cylinders and prisms'], T`V_{\text{cylinder}}=\pi r^2h,\quad V_{\text{prism}}=Ah`);
add(['Volume of a sphere'], T`V=\dfrac{4}{3}\pi r^3`);
add(['Surface area of a sphere'], T`A=4\pi r^2`);
add(['Volume of a cone'], T`V=\dfrac{1}{3}\pi r^2h`);
add(['Pythagoras\' theorem', 'Pythagoras’ theorem', 'Hypotenuse', 'Find a shorter side'], T`a^2+b^2=c^2`);
add(['Hypotenuse formula'], T`c=\sqrt{a^2+b^2}`);
add(['Diagonal of a rectangle'], T`d=\sqrt{l^2+w^2}`);
add(['Triangle angle sum', 'Angles in a triangle'], T`a+b+c=180^\circ`);
add(['Angle sum of polygons'], T`S=(n-2)\times180^\circ`);
add(['Scale factor', 'Similarity and scale factor'], T`k=\dfrac{\text{new length}}{\text{original length}}`);
add(['Area scale factor'], T`\text{Area scale factor}=k^2`);
add(['Volume scale factor'], T`\text{Volume scale factor}=k^3`);
add(['Arc length'], T`l=\dfrac{\theta}{360}\times2\pi r`);
add(['Sector area'], T`A=\dfrac{\theta}{360}\times\pi r^2`);
add(['Arc length and sector area'], T`l=\dfrac{\theta}{360}\times2\pi r,\quad A=\dfrac{\theta}{360}\times\pi r^2`);
add(['Sector angle'], T`\text{Angle}=\dfrac{\text{part}}{\text{total}}\times360^\circ`);
add(['Radian', 'Radian measure'], T`\pi\text{ rad}=180^\circ,\quad \theta=\dfrac{l}{r}`);

// Trigonometry
add(['Sine'], T`\sin\theta=\dfrac{\text{opposite}}{\text{hypotenuse}}`);
add(['Cosine'], T`\cos\theta=\dfrac{\text{adjacent}}{\text{hypotenuse}}`);
add(['Tangent'], T`\tan\theta=\dfrac{\text{opposite}}{\text{adjacent}}`);
add(['Trigonometric ratios', 'SOH CAH TOA'], T`\sin\theta=\dfrac{\text{O}}{\text{H}},\quad \cos\theta=\dfrac{\text{A}}{\text{H}},\quad \tan\theta=\dfrac{\text{O}}{\text{A}}`);
add(['Sine rule'], T`\dfrac{a}{\sin A}=\dfrac{b}{\sin B}=\dfrac{c}{\sin C}`);
add(['Cosine rule'], T`c^2=a^2+b^2-2ab\cos C`);
add(['Area of a triangle (sine)'], T`A=\dfrac{1}{2}ab\sin C`);
add(['Pythagorean identity'], T`\sin^2\theta+\cos^2\theta=1`);
add(['Trigonometric identity', 'Trigonometric identities'], T`\tan\theta=\dfrac{\sin\theta}{\cos\theta},\quad \sin^2\theta+\cos^2\theta=1`);
add(['Double angle formula', 'Double-angle formulae'], T`\sin2\theta=2\sin\theta\cos\theta,\quad \cos2\theta=\cos^2\theta-\sin^2\theta`);
add(['Compound angle'], T`\sin(A+B)=\sin A\cos B+\cos A\sin B`);
add(['Unit circle'], T`x=\cos\theta,\quad y=\sin\theta`);
add(['Amplitude and period'], T`y=a\sin(bx):\quad \text{period}=\dfrac{2\pi}{b}`);

// Calculus
add(['Derivative', 'Differentiation from first principles'], T`f'(x)=\lim_{h\to0}\dfrac{f(x+h)-f(x)}{h}`);
add(['Differentiation rules', 'Differentiate'], T`\dfrac{d}{dx}\left(x^n\right)=nx^{n-1}`);
add(['The gradient of a tangent'], T`m=f'(a)`);
add(['Chain rule'], T`\dfrac{dy}{dx}=\dfrac{dy}{du}\times\dfrac{du}{dx}`);
add(['Product rule'], T`\dfrac{d}{dx}(uv)=u'v+uv'`);
add(['Quotient rule'], T`\dfrac{d}{dx}\left(\dfrac{u}{v}\right)=\dfrac{u'v-uv'}{v^2}`);
add(['Stationary point'], T`f'(x)=0`);
add(['Point of inflection'], T`f''(x)=0\ \text{and the concavity changes}`);
add(['Rate of change', 'Rates of change'], T`\dfrac{\text{change in }y}{\text{change in }x}`);
add(['Velocity'], T`v=\dfrac{dx}{dt}`);
add(['Acceleration'], T`a=\dfrac{dv}{dt}=\dfrac{d^2x}{dt^2}`);
add(['Related rates of change'], T`\dfrac{dA}{dt}=\dfrac{dA}{dr}\times\dfrac{dr}{dt}`);
add(['Indefinite integral', 'Anti-differentiation'], T`\int x^n\,dx=\dfrac{x^{n+1}}{n+1}+C`);
add(['Definite integral', 'The definite integral'], T`\int_a^b f(x)\,dx=F(b)-F(a)`);
add(['Area under a curve'], T`A=\int_a^b f(x)\,dx`);
add(['Area between curves'], T`A=\int_a^b\big[f(x)-g(x)\big]\,dx`);
add(['Fundamental theorem of calculus'], T`\dfrac{d}{dx}\int_a^x f(t)\,dt=f(x)`);
add(['Integration by substitution'], T`\int f\big(g(x)\big)g'(x)\,dx=\int f(u)\,du`);
add(['Trapezoidal rule', 'The trapezoidal rule'], T`\int_a^b f(x)\,dx\approx\dfrac{h}{2}\big[y_0+2(y_1+\cdots+y_{n-1})+y_n\big],\quad h=\dfrac{b-a}{n}`);
add(['Volume of revolution', 'Volumes of solids of revolution'], T`V=\pi\int_a^b y^2\,dx`);

// Sequences & series
add(['Arithmetic sequence'], T`T_n=a+(n-1)d`);
add(['Common difference'], T`d=T_n-T_{n-1}`);
add(['Geometric sequence'], T`T_n=ar^{\,n-1}`);
add(['Common ratio'], T`r=\dfrac{T_n}{T_{n-1}}`);
add(['Limiting sum', 'Infinite series', 'Convergent series'], T`S_\infty=\dfrac{a}{1-r},\quad |r|<1`);

// Statistics & probability
add(['Mean', 'Mean (average)'], T`\bar{x}=\dfrac{\sum x}{n}`);
add(['Mean of grouped data'], T`\bar{x}=\dfrac{\sum fx}{\sum f}`);
add(['Interquartile range'], T`\text{IQR}=Q_3-Q_1`);
add(['Standard deviation'], T`\sigma=\sqrt{\dfrac{\sum(x-\bar{x})^2}{n}}`);
add(['Variance'], T`\text{Var}(X)=E(X^2)-\big[E(X)\big]^2`);
add(['Z-score', 'z-scores'], T`z=\dfrac{x-\mu}{\sigma}`);
add(['Empirical rule'], T`\approx68\%,\ 95\%,\ 99.7\%\text{ within }1,\ 2,\ 3\text{ standard deviations}`);
add(['Expected value'], T`E(X)=\sum x\,P(x)`);
add(['Probability', 'Probability as a fraction', 'Theoretical probability'], T`P(\text{event})=\dfrac{\text{favourable outcomes}}{\text{total outcomes}}`);
add(['Complementary event', 'Complementary events', 'Probability of complement'], T`P(A')=1-P(A)`);
add(['Independent events', 'Probability of both events'], T`P(A\cap B)=P(A)\times P(B)`);
add(['Conditional probability'], T`P(A\mid B)=\dfrac{P(A\cap B)}{P(B)}`);
add(['Probability with Venn diagrams'], T`P(A\cup B)=P(A)+P(B)-P(A\cap B)`);
add(['Relative frequency'], T`\text{Relative frequency}=\dfrac{\text{frequency}}{\text{total}}`);
add(['Expected frequency'], T`\text{Expected}=P\times\text{number of trials}`);
add(['The binomial distribution', 'Binomial distribution'], T`P(X=k)=\dbinom{n}{k}p^k(1-p)^{n-k}`);
add(['Mean and variance of the binomial'], T`E(X)=np,\quad \text{Var}(X)=np(1-p)`);
add(['Sample proportions'], T`\hat{p}=\dfrac{X}{n}`);
add(['Confidence interval', 'Margin of error'], T`\hat{p}\pm z\sqrt{\dfrac{\hat{p}(1-\hat{p})}{n}}`);
add(['Permutation', 'Permutations'], T`{}^nP_r=\dfrac{n!}{(n-r)!}`);
add(['Combination', 'Combinations', 'Binomial coefficients'], T`\dbinom{n}{r}=\dfrac{n!}{r!\,(n-r)!}`);
add(['Factorial'], T`n!=n(n-1)(n-2)\cdots2\times1`);
add(['Binomial expansion'], T`(a+b)^n=\sum_{k=0}^{n}\dbinom{n}{k}a^{n-k}b^{k}`);

// Vectors & complex numbers
add(['Dot product'], T`\mathbf{a}\cdot\mathbf{b}=|\mathbf{a}||\mathbf{b}|\cos\theta`);
add(['Cross product'], T`|\mathbf{a}\times\mathbf{b}|=|\mathbf{a}||\mathbf{b}|\sin\theta`);
add(['Magnitude'], T`|\mathbf{a}|=\sqrt{x^2+y^2}`);
add(['Imaginary unit'], T`i^2=-1`);
add(['Conjugate'], T`\overline{a+bi}=a-bi`);
add(['Modulus'], T`|a+bi|=\sqrt{a^2+b^2}`);
add(['Modulus and argument'], T`z=r(\cos\theta+i\sin\theta)`);
add(['De Moivre’s theorem', 'De Moivre\'s theorem'], T`z^n=r^n(\cos n\theta+i\sin n\theta)`);

// Money
add(['Simple interest'], T`I=Prn`);
add(['Compound interest', 'Compound interest formula'], T`A=P(1+r)^n`);
add(['Future value'], T`FV=PV(1+r)^n`);
add(['Present value'], T`PV=\dfrac{FV}{(1+r)^n}`);
add(['Future and present value'], T`FV=PV(1+r)^n,\quad PV=\dfrac{FV}{(1+r)^n}`);
add(['Annuity formula'], T`A=\dfrac{M\left[(1+r)^n-1\right]}{r}`);
add(['Depreciation (compound)'], T`S=V_0(1-r)^n`);
add(['Profit'], T`\text{Profit}=\text{revenue}-\text{cost}`);
add(['Speed'], T`\text{Speed}=\dfrac{\text{distance}}{\text{time}}`);
add(['Rates'], T`\text{Rate}=\dfrac{\text{quantity}}{\text{time}}`);

// More: shapes, solids, angles
add(['Radius'], T`r=\dfrac{d}{2}`);
add(['Diameter'], T`d=2r`);
add(['Sphere'], T`V=\dfrac{4}{3}\pi r^3,\quad A=4\pi r^2`);
add(['Hemisphere'], T`V=\dfrac{2}{3}\pi r^3`);
add(['Cylinder'], T`V=\pi r^2h,\quad A=2\pi r^2+2\pi rh`);
add(['Cone'], T`V=\dfrac{1}{3}\pi r^2h`);
add(['Pyramid'], T`V=\dfrac{1}{3}Ah`);
add(['Cube'], T`V=s^3,\quad A=6s^2`);
add(['Rectangular prism'], T`V=l\times w\times h`);
add(['Prism'], T`V=Ah`);
add(['Area formulas'], T`A_{\text{rect}}=lw,\quad A_{\text{tri}}=\dfrac{1}{2}bh,\quad A_{\text{circle}}=\pi r^2`);
add(['Angles on a line'], T`a+b=180^\circ`);
add(['Angles at a point'], T`a+b+c+\cdots=360^\circ`);
add(['Angles in a quadrilateral'], T`a+b+c+d=360^\circ`);
add(['Cyclic quadrilateral'], T`\text{opposite angles add to }180^\circ`);

// More: money & ratio
add(['Discount and increase', 'Discount and mark-up'], T`\text{New amount}=\text{original}\times\left(1\pm\dfrac{p}{100}\right)`);
add(['Express one quantity as a percentage of another'], T`\dfrac{a}{b}\times100\%`);
add(['Divide a quantity in a ratio'], T`\text{Share}=\dfrac{a}{a+b}\times\text{total}`);
add(['GST'], T`\text{Price with GST}=\text{price}\times1.1`);
add(['Wage'], T`\text{Wage}=\text{hours}\times\text{hourly rate}`);
add(['Overtime'], T`\text{Pay}=\text{hours}\times\text{rate}\times1.5`);
add(['Commission'], T`\text{Commission}=\dfrac{p}{100}\times\text{sales}`);
add(['Appreciation', 'Inflation and appreciation'], T`A=P(1+r)^n`);
add(['Depreciation'], T`S=V_0(1-r)^n`);
add(['Annuity', 'Annuities', 'Annuities as a series'], T`FV=\dfrac{M\left[(1+r)^n-1\right]}{r}`);

// More: algebra & graphs
add(['Perfect squares'], T`(a\pm b)^2=a^2\pm2ab+b^2`);
add(['Expand binomial products'], T`(a+b)(c+d)=ac+ad+bc+bd`);
add(['Factorise quadratics'], T`x^2+bx+c=(x+p)(x+q),\quad pq=c,\ p+q=b`);
add(['Rise', 'Run'], T`m=\dfrac{\text{rise}}{\text{run}}`);
add(['x-intercept'], T`\text{set }y=0`);
add(['y-intercept'], T`\text{set }x=0`);
add(['Direct proportion graph'], T`y=kx`);
add(['Linear relationship', 'Linear function'], T`y=mx+c`);
add(['Line of best fit'], T`y=mx+c`);
add(['Hyperbola', 'Reciprocal function'], T`y=\dfrac{a}{x}`);
add(['Cubic function'], T`y=ax^3+bx^2+cx+d`);
add(['Polynomial division'], T`P(x)=D(x)\,Q(x)+R(x)`);
add(['Exponential equation'], T`a^x=a^y\implies x=y`);

// More: trigonometry
add(['Exact ratios', 'Exact value'], T`\sin30^\circ=\dfrac{1}{2},\quad \sin45^\circ=\dfrac{\sqrt{2}}{2},\quad \sin60^\circ=\dfrac{\sqrt{3}}{2}`);
add(['Reciprocal trig functions'], T`\sec\theta=\dfrac{1}{\cos\theta},\quad \csc\theta=\dfrac{1}{\sin\theta},\quad \cot\theta=\dfrac{1}{\tan\theta}`);
add(['Auxiliary angle'], T`a\sin x+b\cos x=R\sin(x+\alpha),\quad R=\sqrt{a^2+b^2}`);
add(['Half-angle and t-formulae'], T`t=\tan\dfrac{\theta}{2}:\quad \sin\theta=\dfrac{2t}{1+t^2},\quad \cos\theta=\dfrac{1-t^2}{1+t^2}`);
add(['Sum-to-product identities'], T`\sin A+\sin B=2\sin\dfrac{A+B}{2}\cos\dfrac{A-B}{2}`);

// More: calculus & motion
add(['Second derivative', 'The second derivative'], T`f''(x)=\dfrac{d^2y}{dx^2}`);
add(['Concave up'], T`f''(x)>0`);
add(['Concave down'], T`f''(x)<0`);
add(['Turning point'], T`f'(x)=0`);
add(['Normal to a curve'], T`m_{\text{normal}}=-\dfrac{1}{f'(a)}`);
add(['Derivative of trig, exp and log'], T`\dfrac{d}{dx}\sin x=\cos x,\quad \dfrac{d}{dx}e^x=e^x,\quad \dfrac{d}{dx}\ln x=\dfrac{1}{x}`);
add(['Exponential and log calculus'], T`\int e^x\,dx=e^x+C,\quad \int\dfrac{1}{x}\,dx=\ln|x|+C`);
add(['Integration of trig and inverse trig'], T`\int\sin x\,dx=-\cos x+C,\quad \int\cos x\,dx=\sin x+C`);
add(['Integration in motion'], T`x=\int v\,dt,\quad v=\int a\,dt`);
add(['Mean value'], T`\dfrac{1}{b-a}\int_a^b f(x)\,dx`);
add(['Logistic growth'], T`\dfrac{dP}{dt}=kP\left(1-\dfrac{P}{N}\right)`);
add(['Simple harmonic motion'], T`\ddot{x}=-n^2x`);
add(['Circular motion'], T`v=r\omega,\quad a=\dfrac{v^2}{r}`);

// More: statistics, vectors, complex
add(['Outlier', 'Outliers'], T`\text{outlier if }x<Q_1-1.5\times\text{IQR}\ \text{or}\ x>Q_3+1.5\times\text{IQR}`);
add(['Correlation coefficient'], T`-1\le r\le1`);
add(['Least-squares regression', 'Regression'], T`y=a+bx`);
add(['Mutually exclusive'], T`P(A\cup B)=P(A)+P(B)`);
add(['Normal distribution', 'The normal distribution', 'Standard normal distribution'], T`z=\dfrac{x-\mu}{\sigma}`);
add(['Normal approximation'], T`X\approx N\big(np,\ np(1-p)\big)`);
add(['Probability distribution'], T`\sum P(x)=1`);
add(['Probability density function'], T`\int_{-\infty}^{\infty}f(x)\,dx=1`);
add(['Roots of unity'], T`z^n=1\implies z=\cos\dfrac{2\pi k}{n}+i\sin\dfrac{2\pi k}{n}`);
add(['Vector equation of a line'], T`\mathbf{r}=\mathbf{a}+\lambda\mathbf{d}`);
add(['Vectors in three dimensions'], T`|\mathbf{a}|=\sqrt{x^2+y^2+z^2}`);
add(['Magnitude and direction'], T`|\mathbf{a}|=\sqrt{x^2+y^2},\quad \tan\theta=\dfrac{y}{x}`);

export const GLOSSARY_FORMULAS = f;
export const formulaFor = (term) => f[String(term || '').toLowerCase().trim().replace(/[’]/g, "'")] || f[String(term || '').toLowerCase().trim()] || '';
