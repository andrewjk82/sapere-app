"""Hand-drawn Chapter 7 figures (angles, congruence, quadrilaterals) with computed coordinates and the svgkit collision check."""
import math
from svgkit import Fig

I = lambda s: f"<tspan font-style='italic'>{s}</tspan>"


def ang(P, Q):
    """screen angle (degrees, y down) of the ray P->Q"""
    return math.degrees(math.atan2(Q[1] - P[1], Q[0] - P[0]))


def pt(P, a, r):
    return (P[0] + r * math.cos(math.radians(a)), P[1] + r * math.sin(math.radians(a)))


def free(f, x, y, w, h, gap=3.5):
    for (sx, sy) in f.segs:
        if abs(sx - x) < w / 2 + gap and abs(sy - y) < h / 2 + gap:
            return False
    for (bx, by, bw, bh, _l) in f.boxes:
        if abs(bx - x) < (bw + w) / 2 + 2 and abs(by - y) < (bh + bh) / 2 + 2:
            return False
    return x - w / 2 >= 0 and y - h / 2 >= 0 and x + w / 2 <= f.w and y + h / 2 <= f.h


def wedge(f, V, P1, P2, text, r=22, size=14, rmax=110):
    """arc at V between rays V->P1 and V->P2 (short way) and a label on the bisector, as close as it can sit clear of every line."""
    a1, a2 = ang(V, P1), ang(V, P2)
    d = (a2 - a1 + 540) % 360 - 180
    f.arc(V, r, a1, a1 + d)
    mid = a1 + d / 2
    w = max(8, len(text.replace('<tspan font-style=\'italic\'>', '').replace('</tspan>', '')) * size * 0.52)
    rr = r + 10
    while rr < rmax:
        for off in (0, 14, -14, 22, -22):
            if abs(off) > abs(d) / 2 - 4:
                continue
            x, y = pt(V, mid + off, rr)
            if free(f, x, y, w, size):
                f.text(x, y, text, size=size)
                return
        rr += 2
    raise SystemExit(f"no room for wedge label {text!r}")


def label(f, x, y, text, italic=True, size=15):
    f.text(x, y, text, italic=italic, size=size)


def vlabels(f, pts, names, d=15):
    cx = sum(p[0] for p in pts) / len(pts); cy = sum(p[1] for p in pts) / len(pts)
    for P, n in zip(pts, names):
        a = math.atan2(P[1] - cy, P[0] - cx)
        f.text(P[0] + d * math.cos(a), P[1] + d * math.sin(a), n, italic=True, size=15)


def ticks(f, A, B, n=1, size=6):
    M = ((A[0] + B[0]) / 2, (A[1] + B[1]) / 2)
    a = math.atan2(B[1] - A[1], B[0] - A[0]) + math.pi / 2
    for k in range(n):
        off = (k - (n - 1) / 2) * 5
        c = (M[0] + off * math.cos(a - math.pi / 2), M[1] + off * math.sin(a - math.pi / 2))
        f.line((c[0] - size * math.cos(a), c[1] - size * math.sin(a)), (c[0] + size * math.cos(a), c[1] + size * math.sin(a)), sw=1.6)


def par_marks(f, A, B, n=1):
    M = ((A[0] + B[0]) / 2, (A[1] + B[1]) / 2)
    a = math.atan2(B[1] - A[1], B[0] - A[0])
    for k in range(n):
        c = (M[0] + (k - (n - 1) / 2) * 7 * math.cos(a), M[1] + (k - (n - 1) / 2) * 7 * math.sin(a))
        f.line((c[0] - 5 * math.cos(a) - 4 * math.sin(a), c[1] - 5 * math.sin(a) + 4 * math.cos(a)), (c[0] + 4 * math.cos(a), c[1] + 4 * math.sin(a)), sw=1.5)
        f.line((c[0] - 5 * math.cos(a) + 4 * math.sin(a), c[1] - 5 * math.sin(a) - 4 * math.cos(a)), (c[0] + 4 * math.cos(a), c[1] + 4 * math.sin(a)), sw=1.5)


def poly(f, pts, **kw):
    f.poly(pts, close=True, **kw)


# ---------------------------------------------------------------- angles
def fig_parallel():
    """AB || CD, transversal; alternate interior angles (3x+15) and (5x-25)."""
    f = Fig(400, 210)
    yt, yb = 75, 155
    k = 75
    T = (240, yt); U = (T[0] - (yb - yt) / math.tan(math.radians(k)), yb)
    f.arrow((40, yt), (360, yt)); f.arrow((40, yb), (360, yb))
    f.line((U[0] - 28, yb + 28 * math.sin(math.radians(k))), (T[0] + 28 * math.cos(math.radians(k)), yt - 28 * math.sin(math.radians(k))))
    f.text(30, yt - 14, I('A')); f.text(370, yt - 14, I('B')); f.text(30, yb + 14, I('C')); f.text(370, yb + 14, I('D'))
    wedge(f, T, (T[0] - 60, T[1]), U, '(3' + I('x') + '+15)°', r=24, size=13)
    wedge(f, U, (U[0] + 60, U[1]), T, '(5' + I('x') + '−25)°', r=24, size=13)
    return f.svg()


def fig_ext():
    """Triangle ABC, exterior angle at C: A=2x, B=48, exterior 5x-12 (x=20)."""
    f = Fig(400, 245)
    Bp = (40, 215); BC = 150
    Aang, Bang = 40, 48
    Cang = 180 - Aang - Bang
    C = (Bp[0] + BC, Bp[1])
    t = BC * math.sin(math.radians(Cang)) / math.sin(math.radians(Aang))     # side AB via sine rule
    A = (Bp[0] + t * math.cos(math.radians(Bang)), Bp[1] - t * math.sin(math.radians(Bang)))
    D = (C[0] + 90, C[1])
    f.poly([Bp, C, A], close=True)
    f.line(C, D)
    vlabels(f, [Bp, C, A], [I('B'), I('C'), I('A')], d=16)
    f.text(D[0] + 4, D[1] + 16, I('D'))
    wedge(f, Bp, C, A, '48°', r=26, size=14)
    wedge(f, A, Bp, C, '2' + I('x') + '°', r=26, size=13)
    wedge(f, C, A, D, '(5' + I('x') + '−12)°', r=26, size=13)
    return f.svg()


def fig_iso_alg():
    """Isosceles ABC (AB=AC): base angles (3x+4) and (5x-16) (x=10: 34 deg)."""
    f = Fig(380, 210, note='NOT TO SCALE')
    B = (50, 175); C = (310, 175); A = (180, 175 - 130 * math.tan(math.radians(34)))
    f.poly([B, C, A], close=True)
    ticks(f, A, B, 1); ticks(f, A, C, 1)
    vlabels(f, [B, C, A], [I('B'), I('C'), I('A')], d=16)
    wedge(f, B, C, A, '(3' + I('x') + '+4)°', r=32, size=13)
    wedge(f, C, A, B, '(5' + I('x') + '−16)°', r=32, size=13)
    return f.svg()


def fig_quad_alg():
    """Quadrilateral with angles x, 2x, x+40, 2x+20 (x=50)."""
    import numpy as np
    A_, B_, C_, D_ = 50, 100, 90, 120
    heads = [0, 180 - B_, 180 - B_ + 180 - C_, 180 - B_ + 180 - C_ + 180 - D_]   # math heading of AB, BC, CD, DA (counter-clockwise)
    u = [(math.cos(math.radians(h)), math.sin(math.radians(h))) for h in heads]
    s1, s2 = 170, 120
    M = np.array([[u[2][0], u[3][0]], [u[2][1], u[3][1]]])
    rhs = -np.array([s1 * u[0][0] + s2 * u[1][0], s1 * u[0][1] + s2 * u[1][1]])
    s3, s4 = np.linalg.solve(M, rhs)
    P = [(0.0, 0.0)]
    for s, uu in zip((s1, s2, s3, s4), u):
        P.append((P[-1][0] + s * uu[0], P[-1][1] + s * uu[1]))
    pts = [(p[0], -p[1]) for p in P[:4]]
    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
    pts = [(p[0] - min(xs) + 50, p[1] - min(ys) + 40) for p in pts]
    f = Fig(360, int(max(p[1] for p in pts)) + 60, note='NOT TO SCALE')
    f.poly(pts, close=True)
    Aa, Bb, Cc, Dd = pts
    vlabels(f, pts, [I('A'), I('B'), I('C'), I('D')], d=16)
    wedge(f, Aa, Bb, Dd, I('x') + '°', r=24, size=14)
    wedge(f, Bb, Cc, Aa, '2' + I('x') + '°', r=24, size=14)
    wedge(f, Cc, Dd, Bb, '(' + I('x') + '+40)°', r=22, size=13, rmax=62)
    wedge(f, Dd, Aa, Cc, '(2' + I('x') + '+20)°', r=24, size=13, rmax=70)
    return f.svg()


# ---------------------------------------------------------------- congruence
def fig_sas():
    f = Fig(420, 215, note='NOT TO SCALE')
    sc = 17
    def tri(o):
        B = (o, 160); C = (o + 8 * sc, 160); A = (o + 6 * sc * math.cos(math.radians(50)), 160 - 6 * sc * math.sin(math.radians(50)))
        return A, B, C
    A, B, C = tri(25); D, E, F = tri(250)
    f.poly([A, B, C], close=True); f.poly([D, E, F], close=True)
    ticks(f, A, B, 1); ticks(f, D, E, 1); ticks(f, B, C, 2); ticks(f, E, F, 2)
    vlabels(f, [A, B, C], [I('A'), I('B'), I('C')], d=15); vlabels(f, [D, E, F], [I('D'), I('E'), I('F')], d=15)
    wedge(f, B, C, A, '50°', r=22, size=13); wedge(f, E, F, D, '50°', r=22, size=13)
    f.text((B[0] + C[0]) / 2, 178, '8 cm', size=12); f.text((E[0] + F[0]) / 2, 178, '8 cm', size=12)
    mx, my = (D[0] + F[0]) / 2 + 30, (D[1] + F[1]) / 2 - 8
    f.text(mx, my, '6.2 cm', size=12)
    f.text((A[0] + B[0]) / 2 - 24, (A[1] + B[1]) / 2 - 6, '6 cm', size=12); f.text((D[0] + E[0]) / 2 - 24, (D[1] + E[1]) / 2 - 6, '6 cm', size=12)
    return f.svg()


def fig_para_proof():
    f = Fig(360, 200)
    A = (30, 160); B = (90, 40); C = (300, 40); D = (240, 160)
    f.poly([A, B, C, D], close=True); f.line(B, D, dash='5 4', sw=1.5)
    ticks(f, A, B, 1); ticks(f, D, C, 1); ticks(f, A, D, 2); ticks(f, B, C, 2)
    vlabels(f, [A, B, C, D], [I('A'), I('B'), I('C'), I('D')], d=16)
    return f.svg()


def fig_iso_mid():
    f = Fig(360, 220)
    B = (50, 180); C = (310, 180); A = (180, 30); D = ((B[0] + C[0]) / 2, 180)
    f.poly([B, C, A], close=True); f.line(A, D)
    ticks(f, A, B, 1); ticks(f, A, C, 1); ticks(f, B, D, 2); ticks(f, D, C, 2)
    vlabels(f, [B, C, A], [I('B'), I('C'), I('A')], d=16); f.text(D[0], D[1] + 17, I('D'))
    return f.svg()


def fig_cross():
    f = Fig(360, 220)
    O = (180, 110)
    A = (O[0] - 110, O[1] - 70); B = (O[0] + 110, O[1] + 70)
    C = (O[0] - 90, O[1] + 80); D = (O[0] + 90, O[1] - 80)
    f.line(A, B); f.line(C, D)
    f.line(A, C, sw=1.6); f.line(B, D, sw=1.6)
    ticks(f, A, O, 1); ticks(f, O, B, 1); ticks(f, C, O, 2); ticks(f, O, D, 2)
    f.text(O[0] + 2, O[1] + 18, I('O'))
    f.text(A[0] - 14, A[1] - 6, I('A')); f.text(B[0] + 14, B[1] + 6, I('B')); f.text(C[0] - 14, C[1] + 8, I('C')); f.text(D[0] + 14, D[1] - 8, I('D'))
    return f.svg()


# ---------------------------------------------------------------- quadrilaterals
def fig_parallelogram():
    f = Fig(400, 210)
    A = (50, 170); B = (260, 170)
    D = (A[0] + 110 * math.cos(math.radians(68)) * 1.1, A[1] - 110 * math.sin(math.radians(68)))
    C = (B[0] + (D[0] - A[0]), D[1])
    f.poly([A, B, C, D], close=True)
    par_marks(f, A, B, 1); par_marks(f, D, C, 1); par_marks(f, A, D, 2); par_marks(f, B, C, 2)
    vlabels(f, [A, B, C, D], [I('A'), I('B'), I('C'), I('D')], d=16)
    wedge(f, A, B, D, '68°', r=26, size=14)
    return f.svg()


def fig_rhombus():
    f = Fig(360, 270)
    L = 130; half = 35
    Bt = (180, 25)
    A = (Bt[0] - L * math.sin(math.radians(half)), Bt[1] + L * math.cos(math.radians(half)))
    C = (Bt[0] + L * math.sin(math.radians(half)), Bt[1] + L * math.cos(math.radians(half)))
    D = (A[0] + C[0] - Bt[0], A[1] + C[1] - Bt[1])
    M = ((A[0] + C[0]) / 2, (A[1] + C[1]) / 2)
    f.poly([Bt, C, D, A], close=True)
    f.line(A, C, sw=1.6); f.line(Bt, D, sw=1.6)
    vlabels(f, [Bt, C, D, A], [I('B'), I('C'), I('D'), I('A')], d=16)
    f.text(M[0] + 14, M[1] - 10, I('M'), size=14)
    wedge(f, Bt, A, C, '70°', r=30, size=14)
    return f.svg()


def fig_rect():
    f = Fig(300, 280)
    w, h = 100, 160
    A = (100, 40); B = (100 + w, 40); C = (100 + w, 40 + h); D = (100, 40 + h)
    E = (A[0] + w / 2, A[1] + h / 2)
    f.poly([A, B, C, D], close=True); f.line(A, C, sw=1.6); f.line(B, D, sw=1.6)
    vlabels(f, [A, B, C, D], [I('A'), I('B'), I('C'), I('D')], d=16)
    f.text(E[0] + 14, E[1] + 2, I('E'), size=14)
    wedge(f, E, A, B, '64°', r=18, size=12)
    return f.svg()


def fig_kite():
    f = Fig(340, 290, note='NOT TO SCALE')
    A = (170, 25); L = 115
    B = (A[0] - L * math.sin(math.radians(40)), A[1] + L * math.cos(math.radians(40)))
    D = (A[0] + L * math.sin(math.radians(40)), B[1])
    half = (D[0] - B[0]) / 2
    C = (A[0], B[1] + half / math.tan(math.radians(30)))
    f.poly([A, D, C, B], close=True)
    ticks(f, A, B, 1); ticks(f, A, D, 1); ticks(f, C, B, 2); ticks(f, C, D, 2)
    vlabels(f, [A, B, C, D], [I('A'), I('B'), I('C'), I('D')], d=16)
    wedge(f, A, B, D, '80°', r=30, size=13)
    wedge(f, B, A, C, '110°', r=26, size=13)
    wedge(f, D, C, A, '110°', r=26, size=13)
    return f.svg()


def fig_trapezium():
    f = Fig(380, 200)
    A = (110, 40); B = (270, 40)
    D = (A[0] + 120 * math.cos(math.radians(110)), A[1] + 120 * math.sin(math.radians(110)))
    C = (B[0] - (D[0] - A[0]), D[1])
    f.poly([A, B, C, D], close=True)
    par_marks(f, A, B, 1); par_marks(f, D, C, 1); ticks(f, A, D, 1); ticks(f, B, C, 1)
    vlabels(f, [A, B, C, D], [I('A'), I('B'), I('C'), I('D')], d=16)
    wedge(f, A, B, D, '110°', r=26, size=13)
    return f.svg()
