/**
 * The baseline registry's write path, and the three ways a baseline file can be accounted for.
 *
 * The check half has been exercised on every tree since it landed. The write half had no case of its
 * own, and it had the defect that matters: it advanced every entry's `measured` date to today
 * whether or not anything measured it, so one `--write` restamped 27 numbers that nobody had
 * re-run. The date and the command are in the file so a number can be traced to a measurement;
 * a date nothing measured is the opposite of that.
 *
 * The rest is the accounting this check exists for (#5213): a baseline-shaped file in the tree is
 * registered, or it is named as one that cannot state a quantity, or it is named as not a ratchet at
 * all - and the cases below plant each of those, plus the two records a per-entry check cannot see:
 * a `compared` that says nothing, and an aggregate that no longer equals the rows it adds up.
 *
 * Each case builds a fixture tree and runs the real script against it through `LH_BASELINE_ROOT`, so
 * what is tested is the script's behaviour and not a copy of it.
 *
 * `count` stopped being an assertion (#7263): the file holds its own count and the gate that owns the
 * file holds the ratchet, so a count that moved since the entry was last looked at is a reading the
 * gate prints, and the case below pins that it is not a failure - a lane that legitimately changes a
 * baseline must not have to hand-edit the registry before its own change can land.
 */
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'
import assert from 'node:assert/strict'

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), 'check-baseline-quantity.mjs')
const today = new Date().toISOString().slice(0, 10)

/**
 * A tree with a registry, the baseline files it names, and the measurer they point at. `files` are
 * paths from the root, so a case can plant a baseline outside `scripts/` - the half the check used to
 * miss, because it only walked one directory.
 */
function fixture(entries, files, { unstated = {}, notARatchet = {} } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'lh-baseline-'))
  mkdirSync(join(root, 'scripts'))
  writeFileSync(join(root, 'scripts', 'fixture-measurer.mjs'), '// a command that exists\n')
  writeFileSync(
    join(root, 'scripts', 'baseline-quantities.json'),
    JSON.stringify({ schemaVersion: 1, baselines: entries, unstated, notARatchet }, null, 2),
  )
  for (const [name, value] of Object.entries(files)) {
    mkdirSync(dirname(join(root, name)), { recursive: true })
    writeFileSync(
      join(root, name),
      typeof value === 'string' ? value : JSON.stringify(value, null, 2),
    )
  }
  return root
}

const run = (root, ...args) => {
  try {
    const stdout = execFileSync(process.execPath, [SCRIPT, ...args], {
      encoding: 'utf8',
      env: { ...process.env, LH_BASELINE_ROOT: root },
    })
    return { code: 0, stdout }
  } catch (error) {
    return { code: error.status ?? 1, stdout: `${error.stdout ?? ''}${error.stderr ?? ''}` }
  }
}

const registryOf = (root) =>
  JSON.parse(readFileSync(join(root, 'scripts', 'baseline-quantities.json'), 'utf8')).baselines

const entry = (count, measured, extra = {}) => ({
  quantity: 'things',
  unit: 'things',
  shape: 'array',
  count,
  compared: 'per-entry',
  measuredBy: 'scripts/fixture-measurer.mjs',
  command: 'node scripts/fixture-measurer.mjs',
  measured,
  ...extra,
})

test('a count that changed is written, with the date it changed', () => {
  const root = fixture(
    { 'scripts/a-baseline.json': entry(3, '2026-01-01') },
    {
      'scripts/a-baseline.json': ['one', 'two'],
    },
  )
  const { code, stdout } = run(root, '--write')
  assert.equal(code, 0)
  assert.match(stdout, /3 -> 2 things/)
  const written = registryOf(root)['scripts/a-baseline.json']
  assert.equal(written.count, 2)
  assert.equal(written.measured, today)
})

test('a count that moved since the entry was last looked at is a reading, not a finding (#7263)', () => {
  const root = fixture(
    { 'scripts/a-baseline.json': entry(3, '2026-01-01') },
    { 'scripts/a-baseline.json': ['one', 'two'] },
  )
  const { code, stdout } = run(root)
  assert.equal(code, 0, 'a lane that changed its own baseline must not be blocked by the registry')
  assert.match(
    stdout,
    /reading: scripts\/a-baseline\.json: 2 things now, 3 when last looked at on 2026-01-01/,
  )
  assert.match(stdout, /1 count\(s\) moved since last looked at, 0 finding\(s\)/)
})

test('an unchanged count keeps its date, because nothing measured it', () => {
  // The regression: `--write` used to stamp today on every entry whose date was not today.
  const root = fixture(
    { 'scripts/a-baseline.json': entry(2, '2026-01-01') },
    {
      'scripts/a-baseline.json': ['one', 'two'],
    },
  )
  const { code, stdout } = run(root, '--write')
  assert.equal(code, 0)
  assert.match(stdout, /no date was touched/)
  assert.equal(registryOf(root)['scripts/a-baseline.json'].measured, '2026-01-01')
})

test('--restamp moves the date of the entry it names, and only that one', () => {
  const root = fixture(
    {
      'scripts/a-baseline.json': entry(2, '2026-01-01'),
      'scripts/b-baseline.json': entry(2, '2026-02-02'),
    },
    { 'scripts/a-baseline.json': ['one', 'two'], 'scripts/b-baseline.json': ['one', 'two'] },
  )
  const { code, stdout } = run(root, '--restamp=scripts/b-baseline.json')
  assert.equal(code, 0)
  assert.match(stdout, /b-baseline\.json: count unchanged at 2 things/)
  const registry = registryOf(root)
  assert.equal(registry['scripts/a-baseline.json'].measured, '2026-01-01')
  assert.equal(registry['scripts/b-baseline.json'].measured, today)
})

test('--restamp of a file the registry does not know is refused', () => {
  const root = fixture(
    { 'scripts/a-baseline.json': entry(2, '2026-01-01') },
    {
      'scripts/a-baseline.json': ['one', 'two'],
    },
  )
  const { code, stdout } = run(root, '--restamp=scripts/typo-baseline.json')
  assert.equal(code, 1)
  assert.match(stdout, /names no entry/)
  assert.equal(registryOf(root)['scripts/a-baseline.json'].measured, '2026-01-01')
})

test('an entry with no command is refused, and nothing is written', () => {
  const root = fixture(
    { 'scripts/a-baseline.json': entry(3, '2026-01-01', { command: '' }) },
    { 'scripts/a-baseline.json': ['one', 'two'] },
  )
  const { code, stdout } = run(root, '--write')
  assert.equal(code, 1)
  assert.match(stdout, /COULD-NOT-RUN|no command/)
  assert.equal(registryOf(root)['scripts/a-baseline.json'].count, 3)
})

test('a baseline file with no entry is a finding, not a silent pass', () => {
  const root = fixture({}, { 'scripts/a-baseline.json': ['one', 'two'] })
  const { code, stdout } = run(root)
  assert.equal(code, 1)
  assert.match(stdout, /no entry in scripts\/baseline-quantities\.json/)
})

test('a baseline outside scripts/ with no entry is a finding too', () => {
  // The check used to walk `scripts/` alone, so every baseline under apps/ and packages/ was
  // invisible to it: the tree had thirteen of them and the registry knew about none.
  const root = fixture({}, { 'apps/web/tests/rose-baseline.json': { 'a.tsx': 2 } })
  const { code, stdout } = run(root)
  assert.equal(code, 1)
  assert.match(stdout, /apps\/web\/tests\/rose-baseline\.json: no entry/)
})

test('an entry that does not say how the record is compared is a finding', () => {
  const root = fixture(
    { 'scripts/a-baseline.json': entry(2, '2026-01-01', { compared: undefined }) },
    { 'scripts/a-baseline.json': ['one', 'two'] },
  )
  const { code, stdout } = run(root)
  assert.equal(code, 1)
  assert.match(stdout, /compared must be one of/)
})

test('a record nothing compares needs its reason, and is named on every run', () => {
  const withoutReason = fixture(
    { 'scripts/a-baseline.json': entry(2, '2026-01-01', { compared: 'recorded-only' }) },
    { 'scripts/a-baseline.json': ['one', 'two'] },
  )
  assert.equal(run(withoutReason).code, 1)
  assert.match(run(withoutReason).stdout, /needs a whyUncompared/)

  const withReason = fixture(
    {
      'scripts/a-baseline.json': entry(2, '2026-01-01', {
        compared: 'recorded-only',
        whyUncompared: 'the tree it measured is gone',
      }),
    },
    { 'scripts/a-baseline.json': ['one', 'two'] },
  )
  const { code, stdout } = run(withReason)
  assert.equal(code, 0)
  assert.match(stdout, /not compared: scripts\/a-baseline\.json - the tree it measured is gone/)
})

test('a baseline that cannot state a quantity is named, and named is not a pass or a failure', () => {
  const root = fixture(
    {},
    { 'apps/web/render-preview/sweep/baseline.json': [{ page: 'x' }] },
    {
      unstated: {
        'apps/web/render-preview/sweep/baseline.json': {
          reason: 'a rendered-page record, compared against nothing',
          trackedIn: '5213',
        },
      },
    },
  )
  const { code, stdout } = run(root)
  assert.equal(code, 0)
  assert.match(
    stdout,
    /unstated: apps\/web\/render-preview\/sweep\/baseline\.json - a rendered-page/,
  )
  assert.match(stdout, /\(#5213\)/)
  assert.match(stdout, /1 unstated/)
})

test('a file named baseline that is not a ratchet is accounted for, not found', () => {
  const root = fixture(
    {},
    { 'packages/db/src/migrations/001-baseline.ts': 'export const x = 1\n' },
    {
      notARatchet: { 'packages/db/src/migrations/001-baseline.ts': { reason: 'a migration' } },
    },
  )
  const { code, stdout } = run(root)
  assert.equal(code, 0)
  assert.doesNotMatch(stdout, /no entry in scripts/)
  assert.match(stdout, /1 not a ratchet/)
})

test('a baseline a build wrote is not a baseline a person reviews', () => {
  // CI has node_modules, a Rust target tree and a Tauri project it generated. A file named baseline
  // in any of them is output of that run, so the walk does not enter them - and the skip is by path,
  // because `target` and `gen` are ordinary words a source directory could be called.
  const root = fixture(
    {},
    {
      'apps/native/src-tauri/target/debug/x-baseline.json': ['one'],
      'apps/native/src-tauri/gen/android/y-baseline.json': ['one'],
      'node_modules/pkg/z-baseline.json': ['one'],
    },
  )
  const { code, stdout } = run(root)
  assert.equal(code, 0, stdout)
  assert.doesNotMatch(stdout, /x-baseline|y-baseline|z-baseline/)
})

test('an entry whose file is gone is a finding', () => {
  const root = fixture({ 'scripts/a-baseline.json': entry(2, '2026-01-01') }, {})
  const { code, stdout } = run(root)
  assert.equal(code, 1)
  assert.match(stdout, /registered but not in the tree/)
})

test('an aggregate that records a total of its own is a finding, because the rows derive it', () => {
  // The failure #5213 kept finding was the copy, not the tree: 294 rows under their own budgets, and
  // a recorded total 4,781,598 B over what those rows add up to. The total is derived from the rows
  // now, so an entry that still records one is told to delete the field rather than to restamp it.

  test('a data record named allowlist is accounted for like a baseline', () => {
    // The name rule that let the next gate in: a ratchet recorded in `x-allowlist.json` said nothing
    // to a walk that only looked for files named baseline.
    const root = fixture({}, { 'scripts/x-allowlist.json': { a: 'a reason' } })
    const { code, stdout } = run(root)
    assert.equal(code, 1)
    assert.match(stdout, /scripts\/x-allowlist\.json: no entry/)
  })
  const stale = fixture(
    {
      'scripts/a-baseline.json': entry(2, '2026-01-01', {
        shape: 'map',
        path: 'routes',
        aggregate: { path: 'routes', unit: 'bytes', recorded: 608055597 },
      }),
    },
    { 'scripts/a-baseline.json': { routes: { '/a': 10, '/b': 20 } } },
  )
  const { code, stdout } = run(stale)
  assert.equal(code, 1)
  assert.match(stdout, /aggregate records a total of its own \(608055597\); the rows derive 30/)

  const honest = fixture(
    {
      'scripts/a-baseline.json': entry(2, '2026-01-01', {
        shape: 'map',
        path: 'routes',
        // No `recorded`: the total is the sum of these rows, which is the only number that can be
        // true of them. Recording it beside them is the shape that goes stale.
        aggregate: { path: 'routes', unit: 'bytes' },
      }),
    },
    { 'scripts/a-baseline.json': { routes: { '/a': 10, '/b': 20 } } },
  )
  assert.equal(run(honest).code, 0)
})

test('a TypeScript record is counted from the export it writes, not from its source text', () => {
  const root = fixture(
    {
      'packages/core/src/x.baseline.ts': entry(2, '2026-01-01', {
        shape: 'ts-export',
        export: 'X_BASELINE',
        countFrom: 'keysOf',
        path: 'counts',
        compared: 'aggregate',
      }),
    },
    {
      'packages/core/src/x.baseline.ts':
        'export const X_BASELINE = { counts: { a: 1, b: 2 } } as const\n',
    },
  )
  const { code, stdout } = run(root)
  assert.equal(code, 0, stdout)
})

test('an export the module does not have is a finding, not a zero', () => {
  const root = fixture(
    {
      'packages/core/src/x.baseline.ts': entry(2, '2026-01-01', {
        shape: 'ts-export',
        export: 'GONE_BASELINE',
        countFrom: 'keys',
      }),
    },
    { 'packages/core/src/x.baseline.ts': 'export const X_BASELINE = { a: 1 }\n' },
  )
  const { code, stdout } = run(root)
  assert.equal(code, 1)
  assert.match(stdout, /no export named GONE_BASELINE/)
})

test('--write leaves no recorded total behind, because the rows derive it', () => {
  // The writer and the check disagreed about the same file: `--write` refreshed
  // `aggregate.recorded` from the rows, and the check reports an entry that carries one as a
  // finding. A re-baseline therefore wrote a number the next run failed on.
  const root = fixture(
    {
      'scripts/a-baseline.json': entry(3, '2026-01-01', {
        shape: 'map',
        path: 'routes',
        aggregate: { path: 'routes', unit: 'bytes' },
      }),
    },
    { 'scripts/a-baseline.json': { routes: { '/a': 10, '/b': 20 } } },
  )
  const wrote = run(root, '--write')
  assert.equal(wrote.code, 0, wrote.stdout)
  assert.doesNotMatch(wrote.stdout, /aggregate/)
  const written = registryOf(root)['scripts/a-baseline.json']
  assert.equal(written.count, 2)
  assert.equal('recorded' in written.aggregate, false)
  const after = run(root)
  assert.equal(after.code, 0, after.stdout)
})

test('an aggregate path that is not a map of numbers is refused, not read as zero', () => {
  // A total this cannot read is not a total of nothing. The finding names the path rather than
  // deriving zero from a shape the registry described wrongly.
  const root = fixture(
    {
      'scripts/a-baseline.json': entry(2, '2026-01-01', {
        shape: 'map',
        path: 'routes',
        aggregate: { path: 'routes', unit: 'bytes' },
      }),
    },
    { 'scripts/a-baseline.json': { routes: 'not a map of rows', other: 1 } },
  )
  const { code, stdout } = run(root)
  assert.equal(code, 1)
  assert.match(stdout, /aggregate path "routes" is not a map of numbers/)
})

test('a source module called budget is domain code, not a record', () => {
  // The widening is by name *and* by data extension: `allowlist`, `budget` and `ceiling` count when
  // they are data files, so a source module named `budget.ts` is domain code and does not arrive in
  // the registry as if it were a baseline.
  const root = fixture({}, { 'packages/core/src/budget.ts': 'export const BUDGET = 1\n' })
  const { code, stdout } = run(root)
  assert.equal(code, 0, stdout)
  assert.doesNotMatch(stdout, /budget\.ts/)
})
