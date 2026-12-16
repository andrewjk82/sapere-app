"""Pick Selective MC questions for one student's personal Maths Reasoning / Thinking Skills papers.
Weights follow the student's weak question types (utils/selectiveTypes). Writes selection JSON."""
import json, random, re, sys, collections
ROOT = '/Users/andrewkim/Desktop/sapere1/'
d = json.load(open(ROOT + 'content/chapters/sch-selective.json'))
WRONG = set(json.load(open('/private/tmp/claude-501/s/454557619605/scratchpad/wrong.json')))
PLAN = {
 'Mathematical Reasoning': {'Space and geometry':4,'Unknowns and relationships':4,'Measurement and money':3,'Multiples, factors and patterns':6,
   'Perimeter and area':3,'Fractions and decimals':4,'Number and operations':3,'Data and graphs':5,'Chance and counting':3},
 'Thinking Skills': {'Number problem solving':6,'Whose reasoning is correct':8,'Ordering and logic puzzles':5,'Spatial reasoning':6,
   'Assumptions and mistakes':2,'Deduction':5,'Strengthen an argument':4,'Codes and patterns':3,'Weaken an argument':1},
}
norm = lambda s: re.sub(r'[\s\\$(){}]|dfrac|frac|text|mathbf|,', '', re.sub(r'<[^>]+>', '', str(s))).lower()
def verified(q):
    a = norm(q['options'][q['answer']])
    last = norm(' '.join(s.get('work','') + s.get('explain','') for s in q['steps'][-2:]))
    return len(a) > 0 and a in last
LOGIC = {'Whose reasoning is correct','Assumptions and mistakes','Strengthen an argument','Weaken an argument','Deduction','Ordering and logic puzzles'}
rng = random.Random(20261216)
out = {}
for topic in d['topics'][2:]:
    sec = topic['title']
    if sec not in PLAN: continue
    pools = collections.defaultdict(list)
    for q in topic['questions']:
        if q['type'] != 'mc' or q['id'] in WRONG: continue
        cat = q.get('meta', {}).get('category')
        if cat not in PLAN[sec] or not 4 <= len(q['options']) <= 5 or not q.get('steps'): continue
        if len({norm(o) for o in q['options']}) < len(q['options']): continue
        if not isinstance(q['answer'], int): continue
        if cat not in LOGIC and not verified(q): continue
        pools[cat].append(q)
    sel = []
    for cat, n in PLAN[sec].items():
        p = pools[cat]; rng.shuffle(p)
        rank = {'easy': 0, 'medium': 1, 'hard': 2, None: 1}
        # roughly 25% easy, 45% medium, 30% hard
        want = ['easy'] * (n // 4) + ['medium'] * (n // 2) ; want += ['hard'] * (n - len(want))
        chosen = []
        for lv in want:
            for q in p:
                if q not in chosen and (q.get('difficulty') or 'medium') == lv: chosen.append(q); break
        for q in p:
            if len(chosen) >= n: break
            if q not in chosen: chosen.append(q)
        print(sec[:6], cat, n, len(chosen), 'pool', len(p))
        sel += chosen[:n]
    out[sec] = [q['id'] for q in sel]
json.dump(out, open(ROOT + 'tools/test-paper/yena_selection.json', 'w'), indent=1)
