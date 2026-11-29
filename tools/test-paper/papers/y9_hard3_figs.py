"""Hand-drawn figures for the Y9 'Hard questions III' paper (all label-collision checked by svgkit)."""
import math
from svgkit import Fig, INK

I = lambda s: f"<tspan font-style='italic'>{s}</tspan>"


def bearing_PAB():
    f = Fig(340, 215, note=None)
    P, A, B = (80, 60), (260, 60), (80, 180)
    f.poly([P, A, B], close=True)
    f.right_angle(P, (1, 0), (0, 1))
    f.text(170, 42, '45 km'); f.text(40, 120, '30 km')
    f.text(64, 44, 'P', True); f.text(278, 56, 'A', True); f.text(80, 199, 'B', True)
    # north arrow
    f.arrow((305, 120), (305, 78)); f.text(305, 62, 'N', bold=True)
    f.line((290, 120), (320, 120), sw=1.2)
    return f.svg()


def pyth_proof():
    f = Fig(340, 195)
    D, A, C, E, B = (30, 140), (150, 140), (230, 140), (290, 140), (230, 40)
    f.line(D, E)
    f.line(D, B); f.line(A, B); f.line(B, E); f.line(B, C)
    f.right_angle(C, (-1, 0), (0, -1))
    f.text(90, 158, I('c')); f.text(190, 158, I('b')); f.text(260, 158, I('c') + '−' + I('b'))
    f.text(179, 81, I('c')); f.text(214, 90, I('a'))
    for P, s, dx, dy in ((D, 'D', -2, 36), (A, 'A', 0, 36), (C, 'C', 0, 36), (E, 'E', 4, 36), (B, 'B', 0, -14)):
        f.text(P[0] + dx, P[1] + dy, s, True)
    return f.svg()


def trig_abc():
    f = Fig(300, 185)
    L, R, T = (40, 140), (250, 140), (250, 40)
    f.poly([L, R, T], close=True)
    f.right_angle(R, (-1, 0), (0, -1))
    ang = math.degrees(math.atan2(100, 210))
    f.arc(L, 34, 0, -ang)
    f.text(L[0] + 70 * math.cos(math.radians(ang / 2)), L[1] - 70 * math.sin(math.radians(ang / 2)), 'θ', True)
    f.text(139, 77, I('c')); f.text(145, 160, I('b')); f.text(270, 90, I('a'))
    return f.svg()


def prism_hole():
    f = Fig(360, 215, note='NOT TO SCALE')
    s = 100
    F1 = (60, 80)                       # front square top-left
    dx, dy = 95, -48
    fl = [(F1[0], F1[1]), (F1[0] + s, F1[1]), (F1[0] + s, F1[1] + s), (F1[0], F1[1] + s)]
    bk = [(x + dx, y + dy) for x, y in fl]
    f.poly(fl, close=True, fill='#e0e7ff', opacity=0.5)
    f.poly([fl[0], bk[0], bk[1], fl[1]], close=True)               # top face
    f.poly([fl[1], bk[1], bk[2], fl[2]], close=True)               # right face
    f.line(bk[0], bk[3], dash='4 3', sw=1.3); f.line(bk[3], bk[2], dash='4 3', sw=1.3); f.line(bk[3], fl[3], dash='4 3', sw=1.3)
    c = (F1[0] + s / 2, F1[1] + s / 2); r = 33
    f.circle(c, r)
    cb = (c[0] + dx, c[1] + dy)
    f.circle(cb, r, dash='4 3', sw=1.3)
    f.line((c[0], c[1] - r), (cb[0], cb[1] - r), dash='4 3', sw=1.3)
    f.line((c[0], c[1] + r), (cb[0], cb[1] + r), dash='4 3', sw=1.3)
    f.text(36, F1[1] + s / 2, '2 m'); f.text(F1[0] + s / 2, F1[1] + s + 17, '2 m')
    f.text(F1[0] + s + dx / 2 + 17, F1[1] + s + dy / 2 + 14, '3 m')
    return f.svg()


def bearing_car():
    f = Fig(360, 278)
    sc = 20.0
    A = (40, 245)
    B = (A[0] + 10 * sc * math.sin(math.radians(30)), A[1] - 10 * sc * math.cos(math.radians(30)))
    D = (B[0], A[1])
    C = (D[0] + 5 * math.sqrt(3) * math.tan(math.radians(40)) * sc, A[1])
    f.line(A, C); f.line(A, B); f.line(B, C); f.line(B, D)
    f.line(A, (A[0], A[1] - 130), dash='2 3', sw=1.3); f.text(A[0], A[1] - 143, 'N', bold=True)
    f.line(B, (B[0], B[1] - 36), dash='2 3', sw=1.3); f.text(B[0], B[1] - 49, 'N', bold=True)
    f.right_angle(D, (-1, 0), (0, -1), 10)
    f.arc(A, 30, -90, -60)                       # 30° from north towards east
    f.text(A[0] + 26, A[1] - 97, '30°')
    f.arc(B, 24, -90, 40)                        # bearing 140° (clockwise from north)
    f.text(B[0] + 52, B[1] - 20, '140°')
    f.text(117, 165, '10 km', size=13)
    f.text(A[0] - 12, A[1] + 12, 'A', True); f.text(B[0] - 14, B[1] - 4, 'B', True)
    f.text(D[0], D[1] + 15, 'D', True); f.text(C[0] + 14, C[1] + 2, 'C', True)
    return f.svg()


def axes_P():
    f = Fig(360, 205)
    O = (180, 155); a = 110
    P = (O[0] + a * math.cos(math.radians(62)), O[1] - a * math.sin(math.radians(62)))
    A, B = (O[0] + a, O[1]), (O[0] - a, O[1])
    f.arrow((30, O[1]), (335, O[1])); f.arrow((O[0], 178), (O[0], 14))
    f.line(B, P); f.line(O, P); f.line(A, P)
    u1 = (A[0] - P[0], A[1] - P[1]); u2 = (B[0] - P[0], B[1] - P[1])
    n1 = math.hypot(*u1); n2 = math.hypot(*u2)
    f.right_angle(P, (u1[0] / n1, u1[1] / n1), (u2[0] / n2, u2[1] / n2), 9)
    f.text(345, O[1] + 2, I('x'), size=14); f.text(O[0] - 12, 10, I('y'), size=14)
    f.text(P[0] + 36, P[1] - 8, I('P') + '(' + I('x') + ', ' + I('y') + ')')
    f.text(B[0] - 6, O[1] + 20, I('B') + '(−' + I('a') + ', 0)'); f.text(A[0] + 8, O[1] + 20, I('A') + '(' + I('a') + ', 0)')
    f.text(O[0] - 12, O[1] + 14, I('O'))
    return f.svg()


def quarter_circle():
    f = Fig(270, 240)
    sc = 20.0
    O = (80, 215); R = 8 * sc
    p = (11 + math.sqrt(7)) / 2 * sc; q = (11 - math.sqrt(7)) / 2 * sc
    P = (O[0], O[1] - R); Q = (O[0] + R, O[1])
    A = (O[0], O[1] - p); C = (O[0] + q, O[1]); B = (C[0], A[1])
    f.arc(O, R, -90, 0, sw=3)
    f.line(O, P, sw=1.4); f.line(O, Q, sw=1.4)
    f.line(A, B, sw=1.4); f.line(B, C, sw=1.4); f.line(A, C, sw=3)
    f.line(P, A, sw=3); f.line(C, Q, sw=3)
    f.right_angle(O, (1, 0), (0, -1), 10)
    f.arrow((46, O[1] - 2), (46, P[1] + 2)); f.arrow((46, P[1] + 2), (46, O[1] - 2))
    f.text(24, (O[1] + P[1]) / 2, '8 cm', size=13)
    f.text(P[0] - 12, P[1] - 15, 'P', True); f.text(A[0] - 14, A[1] + 2, 'A', True); f.text(B[0] + 12, B[1] - 8, 'B', True)
    f.text(O[0] - 12, O[1] + 12, 'O', True); f.text(C[0], C[1] + 16, 'C', True); f.text(Q[0] + 14, Q[1] + 10, 'Q', True)
    return f.svg()


def buildings_sketch():
    """Solution diagram for the tight-rope sketch (exaggerated, NOT TO SCALE)."""
    f = Fig(340, 235, note='NOT TO SCALE')
    g = 205
    TL, TR = (110, 45), (230, 85)
    f.poly([(50, g), (50, TL[1]), TL, (110, g)], close=True, fill='#e0e7ff', opacity=0.5, sw=2)
    f.poly([(230, g), TR, (290, TR[1]), (290, g)], close=True, fill='#fef3c7', opacity=0.6, sw=2)
    f.line((30, g), (320, g), sw=2)
    f.line(TL, TR, sw=2.4, color='#7c3aed')
    f.line(TL, (TR[0] + 30, TL[1]), dash='4 3', sw=1.3)
    ang = math.degrees(math.atan2(TR[1] - TL[1], TR[0] - TL[0]))
    f.arc(TL, 70, 0, ang, color='#7c3aed')
    f.text(TL[0] + 98, TL[1] + 15, '2°')
    f.text(80, 135, '457 m'); f.text(260, 160, '454 m')
    f.arrow((268, TL[1]), (268, TR[1] - 0.5), head=6); f.arrow((268, TR[1] - 0.5), (268, TL[1]), head=6)
    f.text(314, 65, '3 m', size=13)
    f.text(160, 78, I('x'))
    return f.svg()
