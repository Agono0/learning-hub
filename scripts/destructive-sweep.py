#!/usr/bin/env python3
"""Sweep the app for destructive CONTROLS and record what stands between the click and the write (#3352).

The unit is the click path, not the mutation: #3352's finding is that a matched mutation is not a
one-click path until you follow who can call it.

Method, so the row set can be re-run and argued with:
1. find each mutation defined in a file (`const X = useMutation({ ... })`) whose body writes
   destructively (a DELETE, or a PUT/PATCH that stores null);
2. find where that mutation is invoked in the same file (`X.mutate(`);
3. look at the 25 lines before the invocation for a gate - an `ask({...})` question, an `if (ok)`
   confirm branch, or a confirm-state guard;
4. when the mutation is never invoked in its own file (it is passed as a prop), the verdict is
   `unknown`: the path to the control is in another file, and a static read of one file cannot see
   it. That miss is the subject of #3352, so it is recorded rather than guessed.
"""
import re
from pathlib import Path

ROOTS = [Path('apps/web/src/components'), Path('apps/web/app'), Path('apps/web/src/ui')]
DEF = re.compile(r'const\s+(\w+)\s*=\s*useMutation\(')
WRITE = re.compile(r"'DELETE'|method:\s*'DELETE'|learnerProfile:\s*null|purge|erase")
GATE = re.compile(r'\bask\(\{|if \(ok\)|confirmId|confirming|pendingDelete|pendingRemove|AlertDialogAction|AlertDialogContent|\.undo|undoable')


def blocks(src):
    """Yield (name, body) for each useMutation definition, body = text until the next definition."""
    starts = [(m.start(), m.group(1)) for m in DEF.finditer(src)]
    for i, (pos, name) in enumerate(starts):
        end = starts[i + 1][0] if i + 1 < len(starts) else len(src)
        yield name, src[pos:end]


def main() -> None:
    rows = []
    for root in ROOTS:
        if not root.exists():
            continue
        for p in root.rglob('*.tsx'):
            src = p.read_text(errors='ignore')
            if 'useMutation' not in src:
                continue
            lines = src.splitlines()
            for name, body in blocks(src):
                if not WRITE.search(body):
                    continue
                call = re.compile(rf'\b{name}\.mutate\(')
                sites = [i + 1 for i, l in enumerate(lines) if call.search(l)]
                write = next((l.strip() for l in body.splitlines() if WRITE.search(l)), '')
                if not sites:
                    rows.append((str(p), 0, write, 'unknown',
                                 'the mutation is passed as a prop; the control that fires it is in another file'))
                    continue
                for ln in sites:
                    window = '\n'.join(lines[max(0, ln - 30):ln])
                    gated = bool(GATE.search(window))
                    rows.append((str(p), ln, write,
                                 'gated' if gated else 'ungated',
                                 'a question or a confirm branch precedes the call' if gated
                                 else 'no question and no restore between the control and the write'))
    rows.sort(key=lambda r: (r[3] != 'ungated', r[0], r[1]))
    print(f'rows={len(rows)}')
    for v in ('ungated', 'unknown', 'gated'):
        print(f'{v}={sum(1 for r in rows if r[3] == v)}')
    print()
    for f, ln, write, verdict, why in rows:
        loc = f'`{f}:{ln}`' if ln else f'`{f}`'
        print(f'| {loc} | `{write.replace("|", "/")[:100]}` | {verdict} | {why} |')


if __name__ == '__main__':
    main()
