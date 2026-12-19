"""Hand-drawn figures for the Y9 exam-level test B: coordinates computed from the real lengths/angles, every label placed
by a collision search and asserted clear by svgkit's check()."""
import math
from svgkit import Fig
from y9_ch7_figs import wedge, free, par_marks

I = lambda s: f"<tspan font-style='italic'>{s}</tspan>"


def put(f, cands, text, size=14, italic=False):
    """first candidate centre whose label box is clear of all drawn lines and labels"""
    w = max(8, len(text.replace("<tspan font-style='italic'>", '').replace('</tspan>', '')) * size * 0.52)
    for (x, y) in cands:
        if free(f, x, y, w, size):
            f.text(x, y, text, size=size, italic=italic)
            return
    raise SystemExit(f'no room for {text!r}')


def side(f, P, Q, text, away, size=14, italic=False):
    """label at the side's midpoint, pushed perpendicular to the side, on the side away from point `away`"""
    M = ((P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2)
    dx, dy = Q[0] - P[0], Q[1] - P[1]
    L = math.hypot(dx, dy)
    nx, ny = -dy / L, dx / L
    if (away[0] - M[0]) * nx + (away[1] - M[1]) * ny > 0:
        nx, ny = -nx, -ny
    put(f, [(M[0] + nx * r + dx / L * t, M[1] + ny * r + dy / L * t) for r in range(10, 40, 2) for t in (0, 8, -8, 16, -16)],
        text, size, italic)


def tower():
    """angles of elevation 32 deg and 51 deg from D and C, 40 m apart, tower BT (h unknown)"""
    k = 3.4
    h = 40 / (1 / math.tan(math.radians(32)) - 1 / math.tan(math.radians(51)))
    cb = h / math.tan(math.radians(51))
    D = (34, 200); C = (D[0] + 40 * k, 200); B = (C[0] + cb * k, 200); T = (B[0], 200 - h * k)
    f = Fig(int(B[0] + 46), 252, maxw=380, note='NOT TO SCALE')
    f.line(D, (B[0] + 20, 200)); f.line(B, T, sw=2.4); f.line(D, T); f.line(C, T)
    f.right_angle(B, (-1, 0), (0, -1))
    wedge(f, D, B, T, '32°', r=30, size=13)
    wedge(f, C, B, T, '51°', r=22, size=13)
    f.text(D[0] - 12, 200, I('D'), size=15); f.text(C[0], 216, I('C'), size=15); f.text(B[0] + 4, 216, I('B'), size=15)
    f.text(T[0] + 14, T[1], I('T'), size=15)
    side(f, B, T, I('h'), D, size=15)
    side(f, D, C, '40 m', T, size=13)
    return f.svg()


def pipe():
    """metal pipe: end view (outer r 5 cm, inner r 3 cm) and side view (length 20 cm). Scale 12 px per cm."""
    s = 12
    R, r, L = 5 * s, 3 * s, 20 * s
    cx, cy = 140, 112
    f = Fig(540, 210, maxw=500)
    f.circle((cx, cy), R); f.circle((cx, cy), r)
    f.circle((cx, cy), 2, sw=2)
    # dimension: outer radius on the right, inner radius on the left (dashed guides from the circles)
    xr, xl = cx + R + 22, cx - R - 22
    f.line((cx, cy - R), (xr + 6, cy - R), sw=1, dash='3 3', color='#94a3b8')
    f.line((cx + 4, cy), (xr + 6, cy), sw=1, dash='3 3', color='#94a3b8')
    f.line((cx - 4, cy), (xl - 6, cy), sw=1, dash='3 3', color='#94a3b8')
    f.line((cx, cy - r), (xl - 6, cy - r), sw=1, dash='3 3', color='#94a3b8')
    f.arrow((xr, cy - R / 2), (xr, cy - R + 1), sw=1.2, head=6); f.arrow((xr, cy - R / 2), (xr, cy - 1), sw=1.2, head=6)
    f.arrow((xl, cy - r / 2), (xl, cy - r + 1), sw=1.2, head=6); f.arrow((xl, cy - r / 2), (xl, cy - 1), sw=1.2, head=6)
    put(f, [(xr + 22, cy - R / 2)], '5 cm', size=13)
    put(f, [(xl - 22, cy - r / 2)], '3 cm', size=13)
    f.text(cx, cy + R + 22, 'end view', size=12)
    # side view
    x0, y0 = 276, cy - R
    f.poly([(x0, y0), (x0 + L, y0), (x0 + L, y0 + 2 * R), (x0, y0 + 2 * R)], close=True, fill='#dbeafe', opacity=0.5)
    f.line((x0, cy - r), (x0 + L, cy - r), sw=1.4, dash='4 3', color='#64748b')
    f.line((x0, cy + r), (x0 + L, cy + r), sw=1.4, dash='4 3', color='#64748b')
    f.arrow((x0 + L / 2, y0 + 2 * R + 14), (x0 + 1, y0 + 2 * R + 14), sw=1.2, head=6)
    f.arrow((x0 + L / 2, y0 + 2 * R + 14), (x0 + L - 1, y0 + 2 * R + 14), sw=1.2, head=6)
    put(f, [(x0 + L / 2, y0 + 2 * R + 30)], '20 cm', size=13)
    f.text(x0 + L / 2, y0 - 14, 'side view', size=12)
    return f.svg()


def garden():
    """rectangular garden w by (w+5) with a 1 m path all the way round"""
    f = Fig(360, 220, maxw=340)
    O = (30, 20); W, H = 300, 180; p = 28
    f.poly([O, (O[0] + W, O[1]), (O[0] + W, O[1] + H), (O[0], O[1] + H)], close=True, fill='#fef3c7', opacity=0.6)
    I0 = (O[0] + p, O[1] + p)
    f.poly([I0, (I0[0] + W - 2 * p, I0[1]), (I0[0] + W - 2 * p, I0[1] + H - 2 * p), (I0[0], I0[1] + H - 2 * p)], close=True,
           fill='#dcfce7', opacity=0.8)
    put(f, [(O[0] + W / 2, I0[1] + 18)], f"{I('w')} + 5", size=15)
    put(f, [(I0[0] + 18, O[1] + H / 2)], I('w'), size=15)
    f.text(O[0] + W / 2, O[1] + H / 2, 'garden', size=13)
    f.text(O[0] + W / 2, O[1] + H - p / 2, 'path', size=12)
    # 1 m: small dimension arrow across the path at the top right
    xa = O[0] + W - 40
    f.arrow((xa, O[1] + p / 2), (xa, O[1] + 1), sw=1.1, head=5); f.arrow((xa, O[1] + p / 2), (xa, I0[1] - 1), sw=1.1, head=5)
    put(f, [(xa - 22, O[1] + p / 2), (xa + 22, O[1] + p / 2)], '1 m', size=12)
    return f.svg()


def similar():
    """triangle ABC with DE parallel to BC: AD = 6, DB = 4, DE = 9, AE = x, EC = 3"""
    k = 17
    A = (150, 32); B = (28, 32 + 10 * k * 0.98); C = (310, B[1])
    D = (A[0] + (B[0] - A[0]) * 0.6, A[1] + (B[1] - A[1]) * 0.6)
    E = (A[0] + (C[0] - A[0]) * 0.6, A[1] + (C[1] - A[1]) * 0.6)
    f = Fig(340, int(B[1] + 48), maxw=330, note='NOT TO SCALE')
    f.poly([A, B, C], close=True, fill='#e0e7ff', opacity=0.45)
    f.line(D, E)
    par_marks(f, D, E, 1); par_marks(f, B, C, 1)
    put(f, [(A[0], A[1] - 13), (A[0] + 16, A[1] - 6), (A[0] - 16, A[1] - 6)], I('A'), size=15)
    f.text(B[0] - 12, B[1] + 6, I('B'), size=15); f.text(C[0] + 12, C[1] + 6, I('C'), size=15)
    put(f, [(D[0] - 16, D[1] - 2 + t) for t in (0, -6, 6, -10)], I('D'), size=15)
    put(f, [(E[0] + 16 + u, E[1] - 2 + t) for u in (0, 4, 8) for t in (0, -6, 6, -10)], I('E'), size=15)
    side(f, A, D, '6', C, size=14); side(f, D, B, '4', C, size=14)
    side(f, A, E, I('x'), B, size=15); side(f, E, C, '3', B, size=14)
    put(f, [((D[0] + E[0]) / 2 + t, D[1] - 12) for t in (0, 10, -10, 20, -20)], '9', size=14)
    return f.svg()


if __name__ == '__main__':
    import sys
    out = sys.argv[1]
    open(out, 'w').write('<html><body style="background:#fff">' + ''.join(
        f'<div style="margin:10px;border:1px solid #ddd;display:inline-block;width:420px">{g()}</div>' for g in (tower, pipe, garden, similar)) + '</body></html>')
