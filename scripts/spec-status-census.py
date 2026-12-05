#!/usr/bin/env python3
'''Classify every page in docs/product-spec by what it can prove.

A page earns `done` only when three things hold: it cites an implementation path
under apps/ or packages/, that path exists, something in the tree reaches it, and
a test file whose own name names the module imports it. Anything weaker is
`unproven`, `unwired` or `absent`; a page that names nothing checkable is
`unspecified` and is not counted as unfinished.

Run from anywhere: python3 scripts/spec-status-census.py [--details out.json]
'''
import os, re, json, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
SPEC = os.path.join(ROOT, 'docs/product-spec')
impl_re = re.compile(r'((?:apps/(?:web|desktop|mobile)|packages/[A-Za-z0-9_-]+)/[A-Za-z0-9_./\[\]@-]+?\.(?:tsx|jsx|ts|js))')
test_re = re.compile(r'([A-Za-z0-9_./\[\]@-]+\.(?:test|spec)\.(?:tsx|ts|jsx|js))')
entry_re = re.compile(r'^apps/web/app/.*/(page|layout|route|template|error|not-found|loading)\.(tsx|ts)$')
imp_re = re.compile(r"""from\s+['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]""")

rel = []
for dp, dn, fn in os.walk(ROOT):
    if '/node_modules' in dp or '/.git' in dp:
        continue
    for f in fn:
        rel.append(os.path.relpath(os.path.join(dp, f), ROOT))
relset = set(rel)

reach = set()
# module path -> list of test files that import it
test_imports = {}
EXT = ('', '.ts', '.tsx', '.js', '.jsx', '/index.ts', '/index.tsx')

for r in rel:
    if not r.endswith(('.ts', '.tsx')) or r.startswith('docs/'):
        continue
    try:
        t = open(os.path.join(ROOT, r), encoding='utf-8', errors='ignore').read()
    except Exception:
        continue
    isspec = ('.test.' in r) or ('.spec.' in r)
    for m in imp_re.finditer(t):
        s = m.group(1) or m.group(2)
        if not s:
            continue
        targets = []
        if s.startswith('.'):
            base = os.path.normpath(os.path.join(os.path.dirname(r), s))
            for e in EXT:
                cand = base + e
                if cand in relset:
                    targets.append(cand)
                    break
        else:
            targets.append(s)
        for cand in targets:
            reach.add(cand)
            if isspec:
                test_imports.setdefault(cand, []).append(r)


def specs(p):
    base = re.sub(r'\.(tsx|jsx|ts|js)$', '', p)
    out = set()
    if '/src/' in base:
        pre, rest = base.split('/src/', 1)
        out.add('@/' + rest)
        if pre.startswith('packages/'):
            out.add('@learning-hub/' + pre.split('/')[1] + '/' + rest)
    return out


def reachable(p):
    if entry_re.match(p) or p in reach:
        return True
    return any(s in reach for s in specs(p))


def is_test(p):
    return '.test.' in p or '.spec.' in p


def fixpath(p):
    if '/../' not in p:
        return p
    tail = p.rsplit('/../', 1)[1]
    if tail in relset:
        return tail
    return os.path.normpath(p)


def excluded(rp):
    return rp.startswith('research/') or '-as-built/' in rp or '/' not in rp


def stem(p):
    return os.path.basename(re.sub(r'\.(tsx|jsx|ts|js)$', '', p))


pages = [os.path.relpath(os.path.join(dp, f), SPEC)
         for dp, dn, fn in os.walk(SPEC) for f in fn if f.endswith('.md')]

C = {'done': 0, 'unproven': 0, 'unwired': 0, 'absent': 0, 'unspecified': 0}
D = {k: [] for k in C}
loose_done = 0
strong_done = 0

for rp in pages:
    if excluded(rp):
        continue
    t = open(os.path.join(SPEC, rp), encoding='utf-8', errors='ignore').read()
    impls = sorted(set(fixpath(p) for p in (m.group(1) for m in impl_re.finditer(t)) if not is_test(fixpath(p))))
    tests = sorted(set(m.group(1) for m in test_re.finditer(t)))
    if not impls and not tests:
        C['unspecified'] += 1
        D['unspecified'].append(rp)
        continue
    ex = [p for p in impls if p in relset]
    if impls and not ex:
        C['absent'] += 1
        D['absent'].append([rp, impls[:3]])
        continue
    if not ex:
        C['unspecified'] += 1
        D['unspecified'].append(rp)
        continue
    if not any(reachable(p) for p in ex):
        C['unwired'] += 1
        D['unwired'].append([rp, ex[:2]])
        continue
    loose_proof = None
    strong_proof = None
    for p in ex:
        cands = []
        if p in test_imports:
            cands.extend(test_imports[p])
        for s in specs(p):
            cands.extend(test_imports.get(s, []))
        for x in tests:
            if x in relset:
                cands.append(x)
        if cands and not loose_proof:
            loose_proof = cands[0]
        st = stem(p)
        for c in cands:
            if st and st in os.path.basename(c):
                strong_proof = c
                break
        if strong_proof:
            break
    if loose_proof:
        loose_done += 1
    if strong_proof:
        strong_done += 1
        C['done'] += 1
        D['done'].append([rp, ex[:2], strong_proof])
    else:
        C['unproven'] += 1
        D['unproven'].append([rp, ex[:2], loose_proof or ''])
    C['done'] = strong_done

tot = sum(C.values())
print(json.dumps({
    'counts': C,
    'promise': tot,
    'strong_done': strong_done,
    'loose_done': loose_done,
    'strong_pct': round(100 * strong_done / tot, 1),
    'loose_pct': round(100 * loose_done / tot, 1),
}, indent=1))
if '--details' in sys.argv:
    json.dump(D, open(sys.argv[sys.argv.index('--details') + 1], 'w'))
