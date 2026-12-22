"""Draws the weekly learning loop used in the parent welcome email → public/email/loop-{ko,en}.png (2x).
Run: python3 tools/email/greeting_loop.py   (needs Google Chrome; email clients do not render SVG)."""
import math, os, subprocess, tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
W, H, TOP = 400, 370, 34  # TOP: empty space cut from above the first label
BLUE, INK, RED = '#1f3a8a', '#262b33', '#c0392b'
CX, CY, R = 200, 222, 92
LABELS = [(262, 66, 'start'), (306, 262, 'start'), (200, 352, 'middle'), (94, 262, 'end'), (138, 66, 'end')]  # one per arc, clockwise
ARCS = ['#1f3a8a', '#3552a8', '#5670bd', '#c0392b', '#7e93d1']  # 4th = mistake notes, in red
STEPS = {
    'ko': [('수업', ['한 학년 앞서', '개념 학습과 연습']), ('숙제', ['배운 내용을', '스스로 풀기']), ('채점과 피드백', ['선생님이 직접', '온라인 피드백']),
           ('오답노트', ['틀린 문제를', '다시 복습']), ('매일 연습', ['이전 학년', '과정 복습'])],
    'en': [('Lesson', ['One year ahead:', 'concepts + practice']), ('Homework', ['Try it on', 'their own']), ('Feedback', ['Online, from', 'me personally']),
           ('Mistake notes', ['Redo what', 'went wrong']), ('Daily practice', ['Revision of the', 'previous year'])],
}
CENTRE = {'ko': ['매주', '학습 루프'], 'en': ['Every', 'week']}

def point(deg, radius=R):
    return CX + radius * math.sin(math.radians(deg)), CY - radius * math.cos(math.radians(deg))


def xy(deg, radius=R):
    return '{:.1f} {:.1f}'.format(*point(deg, radius))


def text(x, y, t, size, fill, weight=400, anchor='middle', family=None):
    fam = f' font-family="{family}"' if family else ''
    return f'<text x="{x}" y="{y}" font-size="{size}" fill="{fill}" font-weight="{weight}" text-anchor="{anchor}"{fam}>{t}</text>'


def svg(lang):
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 {TOP} {W} {H}" font-family="\'Apple SD Gothic Neo\',Helvetica,Arial,sans-serif">',
           f'<rect y="{TOP}" width="{W}" height="{H}" fill="#fff"/>']
    for i, colour in enumerate(ARCS):  # thick arc, arrow head, step number
        start, end = i * 72 + 5, i * 72 + 67
        out.append(f'<path d="M{xy(start)}A{R} {R} 0 0 1 {xy(end)}" fill="none" stroke="{colour}" stroke-width="26"/>')
        out.append(f'<path d="M{xy(end + 1, R + 13)}L{xy(end + 8)}L{xy(end + 1, R - 13)}Z" fill="{colour}"/>')
        x, y = point(i * 72 + 36)
        out.append(text(round(x, 1), round(y + 5, 1), i + 1, 14, '#fff', 800, family='Georgia'))
    for i, ((x, y, anchor), (title, lines)) in enumerate(zip(LABELS, STEPS[lang])):
        out.append(text(x, y, title, 16 if lang == 'ko' else 14, RED if i == 3 else BLUE, 800, anchor))
        out += [text(x, y + 19 + k * 17, t, 12.5, INK, anchor=anchor) for k, t in enumerate(lines)]
    out += [text(CX, CY - 4 + k * 20, t, 15, INK, family='AppleMyungjo,Georgia,serif') for k, t in enumerate(CENTRE[lang])]
    return ''.join(out) + '</svg>'


for lang in STEPS:
    with tempfile.NamedTemporaryFile('w', suffix='.html', delete=False) as f:
        f.write(f'<meta charset="utf-8"><body style="margin:0">{svg(lang)}')
    out = os.path.join(ROOT, 'public', 'email', f'loop-{lang}.png')
    subprocess.run([CHROME, '--headless', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=2', f'--window-size={W},{H}', f'--screenshot={out}', f'file://{f.name}'], check=True, capture_output=True)
    os.unlink(f.name)
    print(out)
