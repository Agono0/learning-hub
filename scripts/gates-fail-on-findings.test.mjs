// Run: node --test scripts/gates-fail-on-findings.test.mjs   (needs tsx, as the gates do)
//
// A gate that prints a finding and exits 0 is a report, not a gate. Each case runs the real script
// against a scratch tree (LH_GATE_ROOT) and reads the exit code: a clean tree passes (the control, so
// a pass here means something), a planted finding fails, and a baseline entry naming a file that does
// not exist fails. The motion gate also has to fail on the other half of the same slack: a baseline
// entry whose file still exists but no longer has a finding.
//
// Read the gate's rule set before writing a fixture. A gate that ignores what you believe is a
// violation is not evidence of a defect until you have read its rules: `check-number-formatting`
// polices `direct-intl`, `number-plus-noun`, `formatnumber-arity` and the locale rules, so a bare
// JSX number is outside its remit and exiting 0 on one is correct behaviour. The first draft of this
// file's number case was `<span>{1234.5}</span>`, which would have been written up as a gate that
// cannot fail and would have been wrong. Anyone extending this harness hits that trap in the first
// hour.
//
// Coverage when this file was extended: 35 `check:` scripts read a baseline file and 5 of them were
// covered here. The set below grows one gate at a time, dict-of-allowances baselines first, because
// an empty-looking top-level count can hide entries (`surface-lane-baseline.json`'s 20 allowances
// live one level down, in `literalOnlyLanes`). A gate whose baseline is a dict of per-file counts is
// the case where "0 rows" and "20 allowances" are the same file.
//
// check-baseline-quantity is deliberately not registered here: its own test observes the failure path
// at check-baseline-quantity.test.mjs:151, :162 and :170, where the real script is spawned through
// LH_BASELINE_ROOT and its exit code is asserted. A case here would be a second copy of an observed
// fact, and a short list is not an incomplete one.
//
// `stale` is optional. A gate that documents "fewer than the baseline is a pass" has no stale half to
// test, and asserting one would invent a contract the gate never claimed: `check-logical-direction`
// and `check-mount-count` are both like that, and both print the slack instead.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { SOURCE_ROOTS } from './check-load-failure-adoption.mjs'
import { fileURLToPath } from 'node:url'

const scripts = dirname(fileURLToPath(import.meta.url))

function scratch(files) {
  const root = mkdtempSync(join(tmpdir(), 'lh-gate-'))
  for (const dir of ['apps/web/app', 'apps/web/src', 'packages', 'scripts'])
    mkdirSync(join(root, dir), { recursive: true })
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true })
    writeFileSync(join(root, path), text)
  }
  return root
}

function run(script, root, args = []) {
  const result = spawnSync(process.execPath, ['--import', 'tsx', join(scripts, script), ...args], {
    env: { ...process.env, LH_GATE_ROOT: root },
    encoding: 'utf8',
    cwd: join(scripts, '..'),
  })
  return { status: result.status, out: `${result.stdout}${result.stderr}` }
}

const GATES = [
  {
    name: 'check-motion-adoption',
    script: 'check-motion-adoption.mjs',
    baseline: ['scripts/motion-baseline.json', (entries) => JSON.stringify({ files: entries })],
    clean: { 'apps/web/src/Ok.tsx': "import { x } from '@/motion'\nexport const a = 1\n" },
    planted: { 'apps/web/src/Bad.tsx': "export const a = 'transition-all'\n" },
    stale: 'apps/web/src/lib/does-not-exist.tsx',
  },
  {
    name: 'check-touch-targets',
    script: 'check-touch-targets.mjs',
    baseline: [
      'scripts/touch-targets-baseline.json',
      (entries) => JSON.stringify(Object.fromEntries(entries.map((e) => [e, 1]))),
    ],
    clean: {
      'apps/web/src/Ok.tsx': 'export const a = <button className="min-h-11 min-w-11">x</button>\n',
    },
    planted: {
      'apps/web/src/Bad.tsx': 'export const a = <button className="h-6 w-6">x</button>\n',
    },
    stale: 'apps/web/src/lib/does-not-exist.tsx',
  },
  {
    name: 'check-copy-objects',
    script: 'check-copy-objects.mjs',
    baseline: [
      'scripts/copy-object-baseline.json',
      (entries) => JSON.stringify({ ceiling: entries.length, entries }),
    ],
    clean: { 'apps/web/src/Ok.tsx': 'export const a = 1\n' },
    planted: { 'apps/web/src/Bad.tsx': 'const COPY = { en: {}, ar: {} }\n' },
    stale: 'apps/web/src/lib/does-not-exist.tsx:COPY',
  },
  {
    name: 'check-plural-args',
    script: 'check-plural-args.mjs',
    baseline: ['scripts/plural-args-baseline.json', (entries) => JSON.stringify({ entries })],
    clean: {
      'apps/web/src/Ok.tsx': "export const a = t('planner.day.blocksCount', { count: 3 })\n",
    },
    planted: {
      'apps/web/src/Bad.tsx':
        "export const a = t('planner.day.blocksCount', { count: String(n) })\n",
    },
    stale: 'apps/web/src/lib/does-not-exist.tsx|planner.day.blocksCount|count',
  },
  {
    name: 'check-component-mocks',
    script: 'check-component-mocks.mjs',
    baseline: [
      'scripts/component-mocks-baseline.json',
      (entries) =>
        JSON.stringify({
          note: 'harness',
          entries: entries.map((key) => ({ key, why: 'planted by this harness' })),
        }),
    ],
    clean: {
      'apps/web/src/components/Ok.tsx': 'export function Ok() {\n  return null\n}\n',
      'apps/web/tests/ok.test.tsx': "import { Ok } from '@/components/Ok'\n",
    },
    planted: {
      'apps/web/src/components/Bad.tsx': 'export function Bad() {\n  return null\n}\n',
      'apps/web/tests/bad.test.tsx':
        "import { vi } from 'vitest'\nvi.mock('@/components/Bad', () => ({ Bad: () => null }))\n",
    },
    stale: 'apps/web/src/components/does-not-exist.tsx',
  },

  {
    name: 'check-load-failure-adoption',
    script: 'check-load-failure-adoption.mjs',
    baseline: [
      'scripts/load-failure-adoption-baseline.json',
      (entries) => JSON.stringify({ generatedAt: '2026-12-07', files: entries }),
    ],
    clean: {
      'apps/web/src/Ok.tsx':
        'import { LoadFailure } from \'@/ui/LoadFailure\'\nexport const a = () => <LoadFailure error={null} what="failure.what.this" />\n',
    },
    planted: {
      'apps/web/src/Bad.tsx':
        "import { loadFailureText } from '@/lib/load-failure'\nexport const a = () => loadFailureText(new Error('x'), 'failure.what.this')\n",
    },
    stale: 'apps/web/src/lib/does-not-exist.tsx',
  },
  {
    // Per-file counts, keyed by repo-relative path: `{file: n}`.
    name: 'check-logical-direction',
    script: 'check-logical-direction.mjs',
    baseline: [
      'scripts/logical-direction-baseline.json',
      (entries) => JSON.stringify(Object.fromEntries(entries.map((e) => [e, 1]))),
    ],
    clean: {
      'apps/web/src/Ok.tsx': 'export const a = <div className="ms-2 pe-3 text-start" />\n',
    },
    planted: { 'apps/web/src/Bad.tsx': 'export const a = <div className="ml-4 pl-2" />\n' },
    // No stale case: this gate's header says "fewer is fine: run with --update to lower the
    // baseline", so an entry the tree no longer reaches is a pass by design, and the gate prints the
    // slack rather than failing. Measured, not assumed.
    stale: null,
  },
  {
    // Per-file, per-rule counts: `{file: {rule: n}}`.
    name: 'check-number-formatting',
    script: 'check-number-formatting.mjs',
    baseline: [
      'scripts/number-formatting-baseline.json',
      (entries) =>
        JSON.stringify(Object.fromEntries(entries.map((e) => [e, { 'direct-intl': 1 }]))),
    ],
    clean: {
      'apps/web/src/Ok.ts':
        "import { formatAppNumber } from '@/lib/format'\nexport const a = formatAppNumber(1234)\n",
    },
    // `new Intl.NumberFormat('en-US')` is the `direct-intl` rule, which is what this gate polices.
    // A bare `<span>{1234.5}</span>` is not: see the header.
    planted: { 'apps/web/src/Bad.ts': "export const fmt = new Intl.NumberFormat('en-US')\n" },
    // The stale half is real here: an allowance the tree no longer spends fails through
    // `reportSlack`, because that is allowance a regression could spend unnoticed.
    stale: 'apps/web/src/Ok.ts',
    staleMatch: /gone: apps\/web\/src\/Ok\.ts/,
  },
  {
    // Per-component records: `{components: {name: {def, lines, routes}}}`. The package script runs
    // it with --strict, so the harness does too: without the flag this gate reports and exits 0.
    name: 'check-mount-count',
    script: 'check-mount-count.mjs',
    args: ['--strict'],
    baseline: [
      'scripts/mount-count-baseline.json',
      (entries) =>
        JSON.stringify({
          generatedAt: '2026-12-07',
          multiMounted: entries.length,
          components: Object.fromEntries(entries.map((e) => [e, { def: e, lines: 1, routes: [] }])),
        }),
    ],
    clean: {
      'apps/web/src/components/Panel.tsx':
        "import { useState } from 'react'\nexport function Panel() {\n  const [n] = useState(0)\n  return <div>{n}</div>\n}\n",
      'apps/web/app/alpha/page.tsx':
        "import { Panel } from '@/components/Panel'\nexport default function Page() {\n  return <Panel />\n}\n",
    },
    // The same stateful component rendered by two routes: two copies, two pieces of state.
    planted: {
      'apps/web/app/beta/page.tsx':
        "import { Panel } from '@/components/Panel'\nexport default function Page() {\n  return <Panel />\n}\n",
    },
    // No stale case: the gate prints "now single-mounted: 8" on this tree and exits 0 (measured
    // 2026-12-07), so a baseline entry the tree no longer reaches is a report, not a failure.
    stale: null,
  },
  {
    name: 'check-i18n-coverage',
    script: 'check-i18n-coverage.mjs',
    baseline: [
      'scripts/i18n-coverage-baseline.json',
      (entries) => JSON.stringify(Object.fromEntries(entries.map((file) => [file, 1]))),
    ],
    // A studio that prints a key and no English prose: nothing grew past the empty baseline.
    clean: {
      'apps/web/src/components/FooStudio.tsx':
        "export function FooStudio({ t }: { t: (k: string) => string }) {\n  return <p>{t('save')}</p>\n}\n",
    },
    // The same studio with a sentence a reader sees. The gate counts strings, not translator calls,
    // which is the whole point of it (#2457), so one call and one English sentence is a finding.
    planted: {
      'apps/web/src/components/FooStudio.tsx':
        "export function FooStudio({ t }: { t: (k: string) => string }) {\n  return <p>Save changes {t('save')}</p>\n}\n",
    },
    // A baseline row for a file the tree no longer has prints "gone ..." and exits 0 by this gate's
    // own contract, so there is no stale half to assert.
    stale: null,
  },
  {
    name: 'check-t-scope',
    script: 'check-t-scope.mjs',
    // No baseline: this gate decides on the scopes it reads, one call at a time.
    baseline: null,
    // A component that takes the translator and calls it.
    clean: {
      'apps/web/src/components/FooStudio.tsx':
        "import { useAppTranslator } from '@/lib/use-app-translator'\n\nexport function FooStudio() {\n  const { t } = useAppTranslator()\n  return <p>{t('foo.title')}</p>\n}\n",
    },
    // The same call with no translator in scope: the ReferenceError shape the two studios shipped.
    planted: {
      'apps/web/src/components/FooStudio.tsx':
        "export function FooStudio() {\n  return <p>{t('foo.title')}</p>\n}\n",
    },
    stale: null,
  },
  {
    name: 'check-list-scope',
    script: 'check-list-scope.mjs',
    baseline: [
      'scripts/list-scope-baseline.json',
      (entries) =>
        JSON.stringify({ measuredAt: 'fixture', count: entries.length, unspent: entries, reasons: {} }),
    ],
    // A list route that hands its workspace to a repository function which puts it in the predicate.
    clean: {
      'apps/web/src/server/handlers/notes/route.ts':
        "import { listNotes } from '@learning-hub/db/repos/notes'\n\nexport const GET = async () => Response.json(await listNotes('ws-1'))\n",
      'packages/db/src/repos/notes.ts':
        'export function listNotes(workspaceId: string) {\n  return db.select().from(notes).where(eq(notes.workspaceId, workspaceId))\n}\n',
    },
    // The same route with the predicate gone: the scope is an argument, not a filter, which is the
    // `updateNote` class the gate exists for. This is the case a count-only gate would miss.
    planted: {
      'packages/db/src/repos/notes.ts':
        'export function listNotes(workspaceId: string) {\n  return db.select().from(notes)\n}\n',
    },
    // A pair the tree no longer reaches prints "the baseline can be lowered" and exits 0, by the
    // gate's own contract, so there is no stale half to assert here.
    stale: null,
  },
  {
    name: 'check-ink-on-fill',
    script: 'check-ink-on-fill.mjs',
    // No baseline file: this gate decides on a measured ratio rather than on a list of allowances,
    // so there is nothing to encode and nothing that can go stale.
    baseline: null,
    // White on amber-700 measures 5.03:1, over AA for body text.
    clean: {
      'apps/web/src/Card.tsx':
        'export const Card = () => <div className="bg-amber-700 text-white">ok</div>\n',
    },
    // White on amber-600 measures 3.20:1 - the exact site the shade-based proxy this gate replaced
    // waved through, and the reason the gate exists.
    planted: {
      'apps/web/src/Card.tsx':
        'export const Card = () => <div className="bg-amber-600 text-white">no</div>\n',
    },
    stale: null,
  },
  {
    name: 'check-access-declarations',
    script: 'check-access-declarations.mjs',
    // No baseline file: this gate reads handlers one at a time and decides on each.
    baseline: null,
    // A handler that calls the gate and declares what it proves.
    clean: {
      'apps/web/src/server/handlers/notes/route.ts':
        "import { requirePrincipal } from '@/lib/auth'\nexport const GET = withRoute(async (req: Request) => {\n  requirePrincipal(req, { capability: 'content.read' })\n  return Response.json({})\n})\n\nconst access = { public: false, scope: 'actor', capability: 'content.read' }\n",
    },
    // The same handler with the declaration gone: it gates, and nothing says what the gate proves,
    // which is #6667. The gate's own test proves checkTree() returns this problem; what has never
    // been read is the exit code of the script that decides the landing.
    planted: {
      'apps/web/src/server/handlers/notes/route.ts':
        "import { requirePrincipal } from '@/lib/auth'\nexport const GET = withRoute(async (req: Request) => {\n  requirePrincipal(req, { capability: 'content.read' })\n  return Response.json({})\n})\n",
    },
    stale: null,
  },
]

for (const gate of GATES) {
  // A gate that decides on what it reads rather than on a baseline has no file to write.
  const [baselinePath, encode] = gate.baseline ?? []
  const args = gate.args ?? []
  const build = (files, entries = []) =>
    scratch(baselinePath ? { ...files, [baselinePath]: encode(entries) } : files)

  test(`${gate.name}: a clean tree passes (the control)`, () => {
    const root = build(gate.clean)
    const { status, out } = run(gate.script, root, args)
    rmSync(root, { recursive: true })
    assert.equal(status, 0, out)
  })

  test(`${gate.name}: a planted finding exits non-zero`, () => {
    const root = build({ ...gate.clean, ...gate.planted })
    const { status, out } = run(gate.script, root, args)
    rmSync(root, { recursive: true })
    assert.notEqual(status, 0, `the gate printed findings and exited 0:\n${out}`)
  })

  if (gate.stale) {
    test(`${gate.name}: a baseline entry naming a missing file exits non-zero`, () => {
      const root = build(gate.clean, [gate.stale])
      const { status, out } = run(gate.script, root, args)
      rmSync(root, { recursive: true })
      assert.notEqual(status, 0, `a stale baseline entry passed:\n${out}`)
      // What "stale" prints differs by gate: a missing file for the list-shaped baselines, an
      // allowance the tree no longer spends for the per-rule ones.
      assert.match(out, gate.staleMatch ?? /does-not-exist/)
    })
  }
}

test('check-motion-adoption: a baseline entry whose file has no finding exits non-zero', () => {
  const gate = GATES.find((g) => g.name === 'check-motion-adoption')
  assert.ok(gate, 'the motion gate is in GATES')
  const [baselinePath, encode] = gate.baseline
  // Ok.tsx is clean, so baselining it is an entry with nothing left to excuse.
  const root = scratch({ ...gate.clean, [baselinePath]: encode(['apps/web/src/Ok.tsx']) })
  const { status, out } = run(gate.script, root)
  rmSync(root, { recursive: true })
  assert.notEqual(status, 0, `a baseline entry with no finding passed:\n${out}`)
  assert.match(out, /Ok\.tsx/)
})

for (const [label, tag] of [
  ['English prose', '<LocalizedLoadFailure error={null} what="the ratings" />'],
  ['a catalog key', '<LocalizedLoadFailure error={null} what="failure.what.ratings" />'],
  [
    'a plain noun on the component that translates it',
    '<LoadFailure error={null} what="your channels" />',
  ],
]) {
  test(`check-load-failure-adoption: ${label} as the noun exits non-zero`, () => {
    const gate = GATES.find((g) => g.name === 'check-load-failure-adoption')
    assert.ok(gate, 'the load-failure gate is in GATES')
    const [baselinePath, encode] = gate.baseline
    const root = scratch({
      ...gate.clean,
      [baselinePath]: encode([]),
      'apps/web/src/Bad.tsx': `export const a = () => ${tag}\n`,
    })
    const { status, out } = run(gate.script, root)
    rmSync(root, { recursive: true })
    assert.notEqual(status, 0, `the gate printed a noun finding and exited 0:\n${out}`)
    assert.match(out, /noun\(s\) written in the source/)
  })
}

for (const rootName of SOURCE_ROOTS) {
  test(`check-load-failure-adoption: a literal noun under apps/web/${rootName} exits non-zero`, () => {
    const gate = GATES.find((g) => g.name === 'check-load-failure-adoption')
    assert.ok(gate, 'the load-failure gate is in GATES')
    const [baselinePath, encode] = gate.baseline
    // One planted finding per declared root: the noun scan's first version read `src` alone and
    // missed nine call sites in `app`, so a root dropped from the walk has to fail here rather than
    // quietly shrink what the gate reads.
    const root = scratch({
      ...gate.clean,
      [baselinePath]: encode([]),
      [`apps/web/${rootName}/Bad.tsx`]:
        'export const a = () => <LocalizedLoadFailure error={null} what="the ratings" />\n',
    })
    const { status, out } = run(gate.script, root)
    rmSync(root, { recursive: true })
    assert.notEqual(status, 0, `the gate read no finding under apps/web/${rootName}:\n${out}`)
    assert.match(out, /noun\(s\) written in the source/)
  })
}

test('check-load-failure-adoption: a baseline entry whose file renders the component exits non-zero', () => {
  const gate = GATES.find((g) => g.name === 'check-load-failure-adoption')
  assert.ok(gate, 'the load-failure gate is in GATES')
  const [baselinePath, encode] = gate.baseline
  // Ok.tsx renders <LoadFailure>, so baselining it is an entry with nothing left to excuse.
  const root = scratch({ ...gate.clean, [baselinePath]: encode(['apps/web/src/Ok.tsx']) })
  const { status, out } = run(gate.script, root)
  rmSync(root, { recursive: true })
  assert.notEqual(status, 0, `a baseline entry with no finding passed:\n${out}`)
  assert.match(out, /Ok\.tsx/)
})

test('check-i18n-coverage: a studio that prints more English than the baseline exits 1', () => {
  const gate = GATES.find((g) => g.name === 'check-i18n-coverage')
  assert.ok(gate, 'the i18n-coverage gate is in GATES')
  const [baselinePath, encode] = gate.baseline
  const root = scratch({ ...gate.planted, [baselinePath]: encode([]) })
  const { status, out } = run(gate.script, root)
  rmSync(root, { recursive: true })
  assert.equal(status, 1, out)
  assert.match(out, /print more untranslated English than the baseline/)
test('check-t-scope: a tree with no source file exits 2 rather than passing', () => {
  const gate = GATES.find((g) => g.name === 'check-t-scope')
  assert.ok(gate, 'the t-scope gate is in GATES')
  // Nothing under the web roots: the scan compared nothing, which the gate calls "could not run"
  // rather than a pass. An empty scan that exits 0 is the shape this whole file exists to catch.
  const root = scratch({})
  const { status, out } = run(gate.script, root)
  rmSync(root, { recursive: true })
  assert.equal(status, 2, out)
  assert.match(out, /nothing was compared: an empty scan is not a pass/)
})

test('check-list-scope: a tree with no list route exits 2 rather than passing', () => {
  const gate = GATES.find((g) => g.name === 'check-list-scope')
  assert.ok(gate, 'the list-scope gate is in GATES')
  const [baselinePath, encode] = gate.baseline
  // Nothing under the handler root: the scan compared nothing, which the gate calls "could not run"
  // rather than a pass. A gate that reads no route and exits 0 is the shape this whole file exists
  // to catch, so it is asserted here rather than left to the control case.
  const root = scratch({ [baselinePath]: encode([]) })
  const { status, out } = run(gate.script, root)
  rmSync(root, { recursive: true })
  assert.equal(status, 2, out)
  assert.match(out, /nothing was compared: an empty scan is not a pass/)
})

test('check-ink-on-fill: a fill the table does not name is a could-not-run, not a pass', () => {
  const gate = GATES.find((g) => g.name === 'check-ink-on-fill')
  assert.ok(gate, 'the ink-on-fill gate is in GATES')
  // The `unmeasured` kind: a fill nobody has measured is a finding, not a pass. The planted case
  // above exercises a fill with a ratio; a regression that let an unmeasured fill through would
  // still read green without this one. This gate exits 2 for a run holding only unmeasured fills -
  // its own contract since #7560 and #7998, which `run-checks.mjs` reports as COULD-NOT-RUN - so
  // the assertion is that code, not a pass and not a plain 1.
  const root = scratch({
    ...gate.clean,
    'apps/web/src/Card.tsx':
      'export const Card = () => <div className="bg-fuchsia-600 text-white">no</div>\n',
  })
  const { status, out } = run(gate.script, root)
  rmSync(root, { recursive: true })
  assert.equal(status, 2, out)
  assert.match(out, /not in WHITE_ON_FILL/)
})

test('check-ink-on-fill: a class map whose name does not say CLASS is a finding, not silence', () => {
  const gate = GATES.find((g) => g.name === 'check-ink-on-fill')
  assert.ok(gate, 'the ink-on-fill gate is in GATES')
  // The first class-map rule keyed on the variable's name, so a `Record<DayMark, string>` named
  // anything else was read by nothing and the gate reported green on it: a pass that observed
  // nothing. This plants that shape in a file with no className in it and reads the exit code,
  // because the exit code is the only thing that proves the name is not the rule again.
  const root = scratch({
    ...gate.clean,
    'apps/web/src/Marks.tsx':
      "export const MARK_LABEL: Record<string, string> = {\n  amulet: 'bg-violet-500 text-white',\n}\n",
  })
  const { status, out } = run(gate.script, root)
  rmSync(root, { recursive: true })
  assert.equal(status, 1, out)
})

test('check-access-declarations: a gated handler that declares nothing exits 1 and names the paste', () => {
  const gate = GATES.find((g) => g.name === 'check-access-declarations')
  assert.ok(gate, 'the access-declarations gate is in GATES')
  const root = scratch(gate.planted)
  const { status, out } = run(gate.script, root)
  rmSync(root, { recursive: true })
  assert.equal(status, 1, out)
  assert.match(out, /declares no access: add/)
})
