"""Hand-drawn SVG figures for angle / parallel-line / triangle papers (Y7-8).
Every label is placed by a collision check against ALL drawn segments (raises SystemExit if it touches one)."""
import math, re
from figs import STROKE, FONT, I, tri  # noqa: F401

W_NOTE = "<text x='{x}' y='{y}' text-anchor='end' font-family='Arial' font-size='10' fill='#555'>NOT TO SCALE</text>"


def _txt(x, y, s, italic=False):
    st = " font-style='italic'" if italic else ''
    return (f"<text x='{x:.1f}' y='{y:.1f}' text-anchor='middle' dominant-baseline='central' {FONT}{st} "
            f"stroke='#fff' stroke-width='3' paint-order='stroke'>{s}</text>")


def _plain(s):
    return re.sub('<[^>]+>', '', s)


def _seg_dist(px, py, a, b):
    ax, ay = a; bx, by = b
    dx, dy = bx - ax, by - ay
    t = 0 if dx == dy == 0 else max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)))
    return math.hypot(px - (ax + t * dx), py - (ay + t * dy))


def _check(boxes, segs, w, h):
    for (x, y, lab) in boxes:
        bw = max(8, len(_plain(lab)) * 7.6) / 2 + 3
        bh = 7 + 3
        if x - bw < 0 or y - bh < 0 or x + bw > w or y + bh > h:
            raise SystemExit(f'label {lab!r} outside viewBox')
        for (a, b) in segs:
            for k in range(0, 101):
                t = k / 100
                sx = a[0] + (b[0] - a[0]) * t; sy = a[1] + (b[1] - a[1]) * t
                if abs(sx - x) < bw and abs(sy - y) < bh:
                    raise SystemExit(f'label {lab!r} touches a line')
    for i in range(len(boxes)):
        for j in range(i + 1, len(boxes)):
            a, b = boxes[i], boxes[j]
            if abs(a[0] - b[0]) < (len(_plain(a[2])) + len(_plain(b[2]))) * 3.8 + 4 and abs(a[1] - b[1]) < 17:
                raise SystemExit(f'labels {a[2]!r} and {b[2]!r} overlap')


def _arc(V, a_deg, b_deg, r):
    """arc at V from direction a_deg to b_deg (maths angles, y up) going the short way."""
    d = (b_deg - a_deg + 540) % 360 - 180
    p1 = (V[0] + r * math.cos(math.radians(a_deg)), V[1] - r * math.sin(math.radians(a_deg)))
    p2 = (V[0] + r * math.cos(math.radians(a_deg + d)), V[1] - r * math.sin(math.radians(a_deg + d)))
    sweep = 0 if d > 0 else 1
    return f"<path d='M{p1[0]:.1f},{p1[1]:.1f} A{r},{r} 0 0 {sweep} {p2[0]:.1f},{p2[1]:.1f}' fill='none' stroke='{STROKE}' stroke-width='1.3'/>"


def _svg(w, h, body, note=True):
    n = W_NOTE.format(x=w - 6, y=h - 5) if note else ''
    return f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 {w} {h}' width='100%' style='max-width:{w}px'>{body}{n}</svg>"


def _line(a, b, wdt=2, dash=False, col=STROKE):
    d = " stroke-dasharray='5 4'" if dash else ''
    return f"<line x1='{a[0]:.1f}' y1='{a[1]:.1f}' x2='{b[0]:.1f}' y2='{b[1]:.1f}' stroke='{col}' stroke-width='{wdt}'{d}/>"


def _arrowhead(tip, frm, size=7):
    ang = math.atan2(tip[1] - frm[1], tip[0] - frm[0])
    p1 = (tip[0] - size * math.cos(ang - 0.45), tip[1] - size * math.sin(ang - 0.45))
    p2 = (tip[0] - size * math.cos(ang + 0.45), tip[1] - size * math.sin(ang + 0.45))
    return f"<polyline points='{p1[0]:.1f},{p1[1]:.1f} {tip[0]:.1f},{tip[1]:.1f} {p2[0]:.1f},{p2[1]:.1f}' fill='none' stroke='{STROKE}' stroke-width='1.4'/>"


# region -> (start dir, end dir) offsets relative to transversal angle t (maths degrees, y up)
def parallel_fig(t, marks, w=360, h=235, letters=None, extra=None):
    """Two parallel lines (drawn with arrow ticks) cut by a transversal rising to the right at t degrees.
    marks: list of (point 'P'|'Q', region 'RU'|'UL'|'LD'|'DR', label) ; regions are the four angles at that intersection
    (RU = between right ray and the upward transversal ray, UL = up-left, LD = left-down, DR = down-right).
    P is on the upper line, Q on the lower line. letters: dict name->(point, dx, dy) text labels like 'A'."""
    yP, yQ = 55, 175
    dxq = (yQ - yP) / math.tan(math.radians(t))          # Q is left of P (transversal rises to the right)
    P = (200.0, float(yP)); Q = (200.0 - dxq, float(yQ))
    ext = 60
    ux, uy = math.cos(math.radians(t)), -math.sin(math.radians(t))
    top = (P[0] + ux * ext, P[1] + uy * ext); bot = (Q[0] - ux * ext, Q[1] - uy * ext)
    L1 = ((20, yP), (w - 20, yP)); L2 = ((20, yQ), (w - 20, yQ))
    segs = [L1, L2, (top, bot)]
    body = [_line(*L1), _line(*L2), _line(top, bot)]
    for (a, b) in (L1, L2):
        body.append(_arrowhead(b, a)); 
        mid = ((a[0] + b[0]) / 2 + 60, a[1]); body.append(f"<polyline points='{mid[0]-4},{mid[1]-5} {mid[0]+3},{mid[1]} {mid[0]-4},{mid[1]+5}' fill='none' stroke='{STROKE}' stroke-width='1.4'/>")
    boxes = []
    base = {'RU': (0, t), 'UL': (t, 180), 'LD': (180, 180 + t), 'DR': (180 + t, 360)}
    for (pt, reg, lab) in marks:
        V = P if pt == 'P' else Q
        a, b = base[reg]
        body.append(_arc(V, a, b, 20))
        mid = math.radians((a + b) / 2)
        wedge = b - a
        r = 36 if wedge < 70 else 32
        while True:
            x, y = V[0] + r * math.cos(mid), V[1] - r * math.sin(mid)
            try:
                _check(boxes + [(x, y, lab)], segs, w, h); break
            except SystemExit:
                r += 3
                if r > 75: raise
        body.append(_txt(x, y, lab, italic=bool(re.fullmatch(r'[a-zα-ω]°?', lab)) or lab.startswith('<i>')))
        boxes.append((x, y, lab))
    for name, (pt, dx, dy) in (letters or {}).items():
        V = {'P': P, 'Q': Q, 'top': top, 'bot': bot}[pt]
        body.append(_txt(V[0] + dx, V[1] + dy, name, italic=True)); boxes.append((V[0] + dx, V[1] + dy, name))
    _check(boxes, segs, w, h)
    return _svg(w, h, ''.join(body))


def ext_tri(angB, angA, ext_label, w=340, h=185, labs=None):
    """Triangle ABC, side BC extended to D.  angB at B, angA at A (interior); exterior angle at C = angA+angB.
    labs: dict with keys 'A','B','ext' giving the text for each angle (use '' to hide)."""
    angC = 180 - angA - angB
    B = (30.0, 150.0)
    Cx = 190.0
    C = (Cx, 150.0)
    # A from the two base angles: AB direction at angB, AC direction from C at (180-angC) measured from CB
    tb, tc = math.tan(math.radians(angB)), math.tan(math.radians(180 - angC))
    # A = (x, y): y/(x - Bx) = tb ; y/(x - Cx) = tc  (y up)
    x = (tb * B[0] - tc * C[0]) / (tb - tc)
    y = tb * (x - B[0])
    A = (x, 150 - y)
    D = (w - 25.0, 150.0)
    segs = [(B, C), (C, D), (A, B), (A, C)]
    body = [f"<polygon points='{A[0]:.1f},{A[1]:.1f} {B[0]},{B[1]} {C[0]},{C[1]}' fill='none' stroke='{STROKE}' stroke-width='2' stroke-linejoin='round'/>",
            _line(C, D)]
    boxes = []
    dirs = lambda P, Q_: math.degrees(math.atan2(-(Q_[1] - P[1]), Q_[0] - P[0]))
    def mark(V, d1, d2, lab, r_arc=22, r_lab=40):
        body.append(_arc(V, d1, d2, r_arc))
        d = (d2 - d1 + 540) % 360 - 180
        mid = math.radians(d1 + d / 2)
        r = r_lab
        while True:
            xx, yy = V[0] + r * math.cos(mid), V[1] - r * math.sin(mid)
            try:
                _check(boxes + [(xx, yy, lab)], segs, w, h); break
            except SystemExit:
                r += 3
                if r > 110: raise
        body.append(_txt(xx, yy, lab, italic=lab in ('θ', 'x°', 'y°'))); boxes.append((xx, yy, lab))
    if labs.get('B'): mark(B, 0, dirs(B, A), labs['B'], r_lab=44)
    if labs.get('A'): mark(A, dirs(A, B), dirs(A, C), labs['A'], r_arc=20, r_lab=34)
    if labs.get('ext'): mark(C, 0, dirs(C, A), labs['ext'], r_arc=22, r_lab=40)
    for nm, P_, off in (('A', A, (0, -14)), ('B', B, (-10, 12)), ('C', C, (0, 14)), ('D', D, (10, 12))):
        body.append(_txt(P_[0] + off[0], P_[1] + off[1], nm, italic=True)); boxes.append((P_[0] + off[0], P_[1] + off[1], nm))
    _check(boxes, segs, w, h)
    return _svg(w, h, ''.join(body))


def quad(P, vlabels, ticks=(), angles=(), w=330, h=210):
    """Quadrilateral with vertex letters, equal-side ticks [(n1,n2)], angle labels [(vertex,text,prev,next)]."""
    names = list(P)
    segs = [(P[names[i]], P[names[(i + 1) % 4]]) for i in range(4)]
    pts = ' '.join(f'{P[n][0]:.1f},{P[n][1]:.1f}' for n in names)
    body = [f"<polygon points='{pts}' fill='none' stroke='{STROKE}' stroke-width='2' stroke-linejoin='round'/>"]
    boxes = []
    cx = sum(p[0] for p in P.values()) / 4; cy = sum(p[1] for p in P.values()) / 4
    for (n1, n2) in ticks:
        a, b = P[n1], P[n2]; mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
        ux, uy = b[0] - a[0], b[1] - a[1]; L = math.hypot(ux, uy); nx, ny = -uy / L, ux / L
        body.append(_line((mx - nx * 6, my - ny * 6), (mx + nx * 6, my + ny * 6), 1.6))
    for v in names:
        V = P[v]; ux, uy = V[0] - cx, V[1] - cy; L = math.hypot(ux, uy)
        x, y = V[0] + ux / L * 15, V[1] + uy / L * 15
        body.append(_txt(x, y, v, italic=True)); boxes.append((x, y, v))
    for (v, lab, p, n) in angles:
        V = P[v]
        d1 = math.degrees(math.atan2(-(P[p][1] - V[1]), P[p][0] - V[0]))
        d2 = math.degrees(math.atan2(-(P[n][1] - V[1]), P[n][0] - V[0]))
        body.append(_arc(V, d1, d2, 20))
        d = (d2 - d1 + 540) % 360 - 180; mid = math.radians(d1 + d / 2)
        r = 40
        while True:
            x, y = V[0] + r * math.cos(mid), V[1] - r * math.sin(mid)
            try:
                _check(boxes + [(x, y, lab)], segs, w, h); break
            except SystemExit:
                r += 3
                if r > 70: raise
        body.append(_txt(x, y, lab, italic=lab in ('x°', 'θ'))); boxes.append((x, y, lab))
    _check(boxes, segs, w, h)
    return _svg(w, h, ''.join(body))
