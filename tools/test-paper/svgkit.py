"""Tiny hand-drawn-SVG kit with a built-in label collision check (CLAUDE.md figure rules).
Every text label is checked against every drawn line/arc/circle (>=3px clear), against other labels, and the viewBox.
Use Fig.line/poly/circle/arc for geometry, Fig.text for labels, then Fig.svg() (raises on any overlap)."""
import math, re

INK = '#334155'
FONT = "font-family='Times New Roman, serif' fill='#111'"


def _plain(s):
    return re.sub(r'<[^>]+>', '', s)


class Fig:
    def __init__(self, w, h, maxw=None, note=None):
        self.w, self.h, self.maxw = w, h, maxw or w
        self.el, self.segs, self.boxes = [], [], []
        if note:
            self.el.append(f"<text x='{w-6}' y='{h-5}' text-anchor='end' font-family='Arial' font-size='10' fill='#555'>{note}</text>")
            self.boxes.append((w - 6 - 38 * 3.0, h - 5, 38 * 6.0, 12, 'note'))

    # ---- geometry (all registered as obstacles) ----
    def _seg(self, a, b, n=120):
        for k in range(n + 1):
            t = k / n
            self.segs.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))

    def line(self, a, b, sw=2, color=INK, dash=None, obst=True, fill_arrow=False):
        d = f" stroke-dasharray='{dash}'" if dash else ''
        self.el.append(f"<line x1='{a[0]:.1f}' y1='{a[1]:.1f}' x2='{b[0]:.1f}' y2='{b[1]:.1f}' stroke='{color}' stroke-width='{sw}' stroke-linecap='round'{d}/>")
        if obst:
            self._seg(a, b)

    def poly(self, pts, sw=2, color=INK, close=False, fill='none', dash=None, obst=True, opacity=None):
        p = ' '.join(f'{x:.1f},{y:.1f}' for x, y in pts)
        tag = 'polygon' if close else 'polyline'
        d = f" stroke-dasharray='{dash}'" if dash else ''
        fo = f" fill-opacity='{opacity}'" if opacity is not None else ''
        self.el.append(f"<{tag} points='{p}' fill='{fill}'{fo} stroke='{color}' stroke-width='{sw}' stroke-linejoin='round'{d}/>")
        if obst:
            seq = pts + ([pts[0]] if close else [])
            for i in range(len(seq) - 1):
                self._seg(seq[i], seq[i + 1], 60)

    def circle(self, c, r, sw=2, color=INK, dash=None, obst=True):
        d = f" stroke-dasharray='{dash}'" if dash else ''
        self.el.append(f"<circle cx='{c[0]:.1f}' cy='{c[1]:.1f}' r='{r:.1f}' fill='none' stroke='{color}' stroke-width='{sw}'{d}/>")
        if obst:
            for k in range(240):
                a = 2 * math.pi * k / 240
                self.segs.append((c[0] + r * math.cos(a), c[1] + r * math.sin(a)))

    def arc(self, c, r, a0, a1, sw=1.4, color=INK, obst=True, dash=None):
        """Arc about c from screen-angle a0 to a1 (degrees, 0 = +x, 90 = down). Drawn the short way a0->a1."""
        x0, y0 = c[0] + r * math.cos(math.radians(a0)), c[1] + r * math.sin(math.radians(a0))
        x1, y1 = c[0] + r * math.cos(math.radians(a1)), c[1] + r * math.sin(math.radians(a1))
        sweep = 1 if (a1 - a0) % 360 < 180 else 0
        large = 1 if abs(a1 - a0) > 180 else 0
        d = f" stroke-dasharray='{dash}'" if dash else ''
        self.el.append(f"<path d='M{x0:.1f},{y0:.1f} A{r},{r} 0 {large} {sweep} {x1:.1f},{y1:.1f}' fill='none' stroke='{color}' stroke-width='{sw}'{d}/>")
        if obst:
            span = (a1 - a0) % 360 if sweep else -((a0 - a1) % 360)
            for k in range(61):
                a = math.radians(a0 + span * k / 60)
                self.segs.append((c[0] + r * math.cos(a), c[1] + r * math.sin(a)))

    def right_angle(self, v, u1, u2, s=11):
        """Right-angle square at vertex v between unit directions u1, u2 (screen coords)."""
        p1 = (v[0] + u1[0] * s, v[1] + u1[1] * s)
        p3 = (v[0] + u2[0] * s, v[1] + u2[1] * s)
        p2 = (p1[0] + u2[0] * s, p1[1] + u2[1] * s)
        self.poly([p1, p2, p3], sw=1.3)

    def arrow(self, a, b, sw=1.6, color=INK, head=9, obst=True):
        self.line(a, b, sw=sw, color=color, obst=obst)
        ang = math.atan2(b[1] - a[1], b[0] - a[0])
        p1 = (b[0] - head * math.cos(ang - 0.4), b[1] - head * math.sin(ang - 0.4))
        p2 = (b[0] - head * math.cos(ang + 0.4), b[1] - head * math.sin(ang + 0.4))
        self.poly([p1, b, p2], sw=sw, color=color, obst=False)

    # ---- labels ----
    def text(self, x, y, s, italic=False, anchor='middle', size=15, bold=False):
        plain = _plain(s)
        w = max(8, len(plain) * size * 0.52)
        h = size * 1.0
        st = (" font-style='italic'" if italic else '') + (" font-weight='bold'" if bold else '')
        self.el.append(f"<text x='{x:.1f}' y='{y:.1f}' text-anchor='{anchor}' dominant-baseline='central' {FONT} font-size='{size}'{st}>{s}</text>")
        cx = x if anchor == 'middle' else (x + w / 2 if anchor == 'start' else x - w / 2)
        self.boxes.append((cx, y, w, h, plain))

    # ---- output ----
    def check(self, gap=3.0):
        for (cx, cy, w, h, lab) in self.boxes:
            if lab == 'note':
                continue
            if cx - w / 2 < 0 or cy - h / 2 < 0 or cx + w / 2 > self.w or cy + h / 2 > self.h:
                raise SystemExit(f"label {lab!r} outside viewBox")
            for (x, y) in self.segs:
                if abs(x - cx) < w / 2 + gap and abs(y - cy) < h / 2 + gap:
                    raise SystemExit(f"label {lab!r} touches a line at ({x:.0f},{y:.0f})")
        n = len(self.boxes)
        for i in range(n):
            for j in range(i + 1, n):
                a, b = self.boxes[i], self.boxes[j]
                if abs(a[0] - b[0]) < (a[2] + b[2]) / 2 + 2 and abs(a[1] - b[1]) < (a[3] + b[3]) / 2 + 2:
                    raise SystemExit(f"labels {a[4]!r} and {b[4]!r} overlap")

    def svg(self):
        self.check()
        return (f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 {self.w} {self.h}' width='100%' style='max-width:{self.maxw}px'>"
                + ''.join(self.el) + '</svg>')
