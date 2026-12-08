import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import {
  BUILD,
  MEMBERS,
  NOT_IN_RUNNER,
  TOOLS,
  classify,
  findingLines,
  firstLines,
  missingTools,
  renderTable,
  requiredTools,
  selectSteps,
} from './run-checks.mjs'

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))

test('exit 0 passes, a nonzero exit is a finding', () => {
  assert.equal(classify({ exitCode: 0, output: '' }), 'pass')
  assert.equal(classify({ exitCode: 1, output: '3 findings' }), 'FAIL')
})

test('a step that dies before its own code runs is NO-START, not FAIL and not a skip', () => {
  assert.equal(
    classify({ exitCode: 1, output: 'Error [ERR_MODULE_NOT_FOUND]: Cannot find module x' }),
    'NO-START',
  )
  assert.equal(classify({ exitCode: 126, output: '' }), 'NO-START')
  assert.equal(classify({ spawnError: new Error('boom'), exitCode: null, output: '' }), 'NO-START')
  assert.equal(classify({ exitCode: 1, output: 'error: Script not found "x"' }), 'NO-START')
})

test('a step that ran to a test summary is FAIL, whatever its output quotes (#6238)', () => {
  const summary = 'TAP version 13\n1..18\n# tests 18\n# fail 2\n'
  assert.equal(classify({ exitCode: 1, output: summary }), 'FAIL')
  // The same two failures, plus one assertion message that prints its fixture's module error. The
  // label used to flip to NO-START on that string alone.
  assert.equal(
    classify({
      exitCode: 1,
      output: `${summary}Error [ERR_MODULE_NOT_FOUND]: Cannot find module x\n`,
    }),
    'FAIL',
  )
  assert.equal(
    classify({ exitCode: 1, output: '1..3\n# tests 3\nCannot find module ./fixture\n' }),
    'FAIL',
  )
  // The case the pattern was written for keeps its label: no summary, nothing ran.
  assert.equal(classify({ exitCode: 1, output: 'Cannot find module ./fixture' }), 'NO-START')
})

test('a timeout is could-not-run, not a failure', () => {
  assert.equal(classify({ timedOut: true, exitCode: null, output: '' }), 'COULD-NOT-RUN')
  // A killed child still reports an exit code from the signal; the state must not follow it.
  assert.equal(
    classify({ timedOut: true, exitCode: 137, output: 'warn: something' }),
    'COULD-NOT-RUN',
  )
})

test('a missing dependency is NO-TOOL, even when the step reached a summary', () => {
  assert.equal(
    classify({
      exitCode: 1,
      output:
        "Error [ERR_MODULE_NOT_FOUND]: Cannot find package 'vitest' imported from /repo/node_modules/.bin/x\n1..3\n# tests 3\n",
    }),
    'NO-TOOL',
  )
  // A broken import of a repository path is still a failure of the code under test.
  assert.equal(
    classify({ exitCode: 1, output: 'Cannot find module ./fixture\n1..3\n# tests 3\n' }),
    'FAIL',
  )
})

test('the table counts the states apart', () => {
  const t = renderTable([
    { name: 'a', state: 'pass', exitCode: 0, ms: 1000 },
    { name: 'b', state: 'FAIL', exitCode: 1, ms: 1000 },
    { name: 'c', state: 'NO-START', exitCode: 1, ms: 1000 },
    { name: 'd', state: 'COULD-NOT-RUN', exitCode: 2, ms: 1000 },
  ])
  assert.match(t, /4 steps: 1 pass, 1 FAIL, 1 COULD-NOT-RUN, 1 NO-START/)
})

test('firstLines drops blank lines and the bun echo line', () => {
  assert.deepEqual(firstLines('$ node x\n\nfirst\nsecond', 5), ['first', 'second'])
})

test('firstLines names the finding, not the runner that wrapped it', () => {
  // The real shape from run 47523603733: the check printed its finding, then bun appended its own
  // line. The filter kept only the bun line, so nine of the eleven failing checks named no finding.
  const out =
    'stray python: 2 file(s)\n  scripts/x.py\n  scripts/y.py\nerror: script "check:stray-python" exited with code 1\n'
  assert.deepEqual(firstLines(out, 4), [
    'stray python: 2 file(s)',
    '  scripts/x.py',
    '  scripts/y.py',
  ])

  // A step that printed nothing says so, instead of an empty list that reads as no reason at all.
  assert.deepEqual(firstLines('error: script "check:x" exited with code 1\n', 4), [
    '(the step printed nothing before it exited)',
  ])

  // A long report keeps its top and its end, where the list and the count live.
  const long = Array.from({ length: 20 }, (_, i) => `line ${i + 1}`).join('\n')
  const picked = firstLines(long, 8)
  assert.equal(picked.length, 8)
  assert.equal(picked[0], 'line 1')
  assert.equal(picked.at(-1), 'line 20')
  assert.match(picked.join(' '), /more lines/)
})

test('firstLines keeps a verdict line and the finding it counts', () => {
  // The shape check:perf prints: the finding is marked in the list, and the FAIL line counts it. A
  // reader needs both - the count alone is what made "1 finding(s) are not in the baseline" a
  // sentence that named nothing.
  const out =
    'eager heavy packages: 287 pages scanned, 288 entries\n  ! zod (direct, 3 routes) via apps/web/app/courses/catalogue/page.tsx\nFAIL 1 finding(s) are not in the baseline.\n'
  assert.deepEqual(firstLines(out, 8), [
    'FAIL 1 finding(s) are not in the baseline.',
    'eager heavy packages: 287 pages scanned, 288 entries',
    '  ! zod (direct, 3 routes) via apps/web/app/courses/catalogue/page.tsx',
  ])
})

test('check:members is the runner, so the chain cannot come back', () => {
  assert.equal(pkg.scripts['check:members'], 'node scripts/run-checks.mjs')
})

test('every runner step is a real npm script and none is listed twice', () => {
  const all = [...MEMBERS, ...BUILD]
  assert.equal(new Set(all).size, all.length)
  for (const s of all) assert.ok(pkg.scripts[s], `${s} is not an npm script`)
})

test('every check:/test: script is a runner step or has a stated reason not to be', () => {
  const inRunner = new Set([...MEMBERS, ...BUILD])
  for (const name of Object.keys(pkg.scripts)) {
    if (!/^(check|test)(:|$)/.test(name)) continue
    assert.ok(
      inRunner.has(name) || NOT_IN_RUNNER[name],
      `${name} is in neither the runner nor NOT_IN_RUNNER in scripts/run-checks.mjs`,
    )
  }
  for (const name of Object.keys(NOT_IN_RUNNER))
    assert.ok(pkg.scripts[name], `${name} no longer exists`)
})

test('a missing tool is NO-TOOL with its own state, not a generic fail', () => {
  assert.equal(classify({ exitCode: 127, output: '' }), 'NO-TOOL')
  assert.equal(classify({ exitCode: 1, output: 'sh: 1: bun: not found' }), 'NO-TOOL')
  const enoent = Object.assign(new Error('spawn bun ENOENT'), { code: 'ENOENT' })
  assert.equal(classify({ spawnError: enoent, exitCode: null, output: '' }), 'NO-TOOL')
})

test('the preflight names every missing tool at once', () => {
  const gone = new Set(['bun', 'vitest'])
  assert.deepEqual(
    missingTools(TOOLS, (t) => !gone.has(t.name ?? t.bin)),
    ['bun', 'vitest'],
  )
})

test('the preflight requires bun only when bun is the runner', () => {
  // On a box without bun, pickRunner falls back to `npm run` and the steps do run. Requiring bun
  // anyway made a fully green board exit 1 on 2026-12-06, which is a verdict that says failure
  // when everything passed - worse than the missing tool it reported.
  const npmRunner = ['npm', ['run', '--silent']]
  const bunRunner = ['bun', ['run']]
  const names = (runner) => requiredTools(runner).map((t) => t.name ?? t.bin)
  assert.ok(!names(npmRunner).includes('bun'), 'a missing bun is not a preflight failure')
  assert.ok(names(npmRunner).includes('npm'), 'the runner that will actually run is required')
  assert.ok(names(bunRunner).includes('bun'), 'bun is required when bun runs the steps')
  assert.ok(!names(bunRunner).includes('npm'), 'npm is not required when bun runs the steps')
})

test('exit 2 is could-not-run, not a failed gate', () => {
  // check-merge-reverts with no merge base, check-wiring when its own controls fail, spec-map when
  // a control fails, check-scope-order when tsc is killed: each exits 2 and says it could not run.
  // On 2026-12-06 the board reported a killed tsc (exit 2) as FAIL, which says a gate failed when
  // nothing was checked - and a finding at exit 1 must still be a FAIL.
  assert.equal(
    classify({ exitCode: 2, output: 'merge-reverts: no merge base between origin/main and HEAD' }),
    'COULD-NOT-RUN',
  )
  assert.equal(classify({ exitCode: 1, output: '3 findings' }), 'FAIL')
  assert.equal(classify({ exitCode: 127, output: 'sh: 1: bun: not found' }), 'NO-TOOL')
  const table = renderTable([{ name: 'check:x', state: 'COULD-NOT-RUN', exitCode: 2, ms: 1000 }])
  assert.match(table, /1 COULD-NOT-RUN/)
  assert.match(table, /check:x\s+COULD-NOT-RUN\s+2/)
})

test('a failing step prints every finding it has, not the first eight', () => {
  // check:unused on 2026-12-05: fifteen findings, two named in the log, the rest replaced by
  // "... 13 more lines ..." and never written anywhere a person could read them.
  const output = Array.from(
    { length: 15 },
    (_, i) => `unused export thing${i}  src/f${i}.ts:1:1`,
  ).join('\n')
  const shown = findingLines(output)
  assert.equal(shown.length, 15)
  assert.equal(firstLines(output).length, 8, 'the table summary still keeps it short')
  assert.ok(
    firstLines(output).some((l) => /more lines/.test(l)),
    'the short form still says it left lines out',
  )
})

test('a finding longer than the cap says how much the artifact holds', () => {
  const output = Array.from({ length: 300 }, (_, i) => `violation ${i}`).join('\n')
  const shown = findingLines(output, 200)
  assert.equal(shown.length, 201)
  assert.match(shown[200], /100 more lines/)
  assert.match(shown[200], /artifact/)
})

test("the runner's own exit line is not a finding", () => {
  const shown = findingLines('error: script "check:unused" exited with code 1\nunused export x')
  assert.deepEqual(shown, ['unused export x'])
})

test('a failing step that printed nothing says so', () => {
  assert.deepEqual(findingLines(''), ['(the step printed nothing before it exited)'])
})

// #3863: the key scanner alone cannot catch stale manifest entries or subset omissions.
test('surface manifest invariants run as a required repository check', () => {
  assert.equal(
    pkg.scripts['check:surface-lane-manifests'],
    'node scripts/web-vitest.mjs tests/surface-lane-manifests.test.ts',
  )
  assert.equal(MEMBERS.filter((name) => name === 'check:surface-lane-manifests').length, 1)
  // Order, not adjacency. The manifests check has to run after the catalogs check because the
  // catalogs are what the manifests derive from; it does not have to run immediately after it.
  // This assertion used to pin adjacency, and it went red when check:surface-manifests was
  // inserted between the two - a change that was correct. A test that fails when somebody adds a
  // gate is a test the next person deletes instead of fixing.
  assert.ok(
    MEMBERS.indexOf('check:surface-lane-manifests') > MEMBERS.indexOf('check:surface-catalogs'),
    'check:surface-lane-manifests must run after check:surface-catalogs',
  )
  assert.ok(!NOT_IN_RUNNER['check:surface-lane-manifests'])
})

test('a member named positionally selects that member, and nothing else', () => {
  // The defect this pins: `node scripts/run-checks.mjs check:parses` used to run all 134 steps,
  // because a bare argument was ignored and the full group ran instead.
  assert.deepEqual(selectSteps(['check:parses']), ['check:parses'])
  assert.deepEqual(selectSteps(['--group', 'members', 'check:parses']), ['check:parses'])
  assert.deepEqual(selectSteps(['--only', 'check:gate-map,check:parses']), [
    'check:gate-map',
    'check:parses',
  ])
  assert.deepEqual(selectSteps([]), MEMBERS)
})

test('a name that is not in the group is refused rather than silently running the sweep', () => {
  assert.throws(() => selectSteps(['check:parse']), /unknown step check:parse/)
})
