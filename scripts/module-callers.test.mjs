/**
 * The caller report has to say something when it is asked with no paths.
 *
 * It used to print `[]` and exit 0: with no positional arguments the target list came back empty,
 * so `node scripts/module-callers.mjs --json` produced a clean-looking empty report. That is the
 * shape the script's own header warns about - silence reads as a pass - so this asserts the default
 * is the real tree, and that an explicit path still gets the per-module report it asks for.
 */
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

const here = dirname(fileURLToPath(import.meta.url))
const script = join(here, 'module-callers.mjs')

function run(args) {
  return execFileSync(process.execPath, [script, ...args], {
    encoding: 'utf8',
    maxBuffer: 128 * 1024 * 1024,
  })
}

test('--json with no paths reports the scanned tree, not an empty list', () => {
  const summary = JSON.parse(run(['--json']))
  assert.equal(typeof summary, 'object', 'the default report is an object, not []')
  assert.ok(
    !Array.isArray(summary),
    'an empty array reads as a clean report and is what this fixes',
  )
  assert.ok(summary.modules > 1000, `expected the real tree, got ${summary.modules} modules`)
  assert.ok(summary.unreachable > 0, 'the count is reported even when it is not zero')
  assert.ok(Array.isArray(summary.added), 'the baseline delta is reported')
  assert.ok(summary.modules > summary.unreachable)
})

test('--json still reports exactly the path it is given', () => {
  const report = JSON.parse(run(['--json', 'packages/core/src/a11y/focus-order.ts']))
  assert.ok(Array.isArray(report))
  assert.equal(report.length, 1)
  assert.equal(report[0].module, 'packages/core/src/a11y/focus-order.ts')
})

test('report mode and ratchet mode answer from one model', () => {
  // The two used to disagree about the same file - report mode ran its own upward search with
  // different rules - which made a red ratchet impossible to debug with the report it ships.
  const out = execFileSync(process.execPath, [script, '--check-agreement'], {
    encoding: 'utf8',
    maxBuffer: 128 * 1024 * 1024,
  })
  assert.match(out, /agreement: \d+\/\d+ files, 0 disagree/)
})

// The ratchet's verdict. Each rule is asserted on its own, because a gate that only ever ran green
// proves nothing: the module list below is invented, the function is the real one.
import { wiringVerdict } from './lib/wiring-ratchet.mjs'

test('a module with no reader that the baseline does not list is an offender', () => {
  const v = wiringVerdict({
    unreachable: ['a.ts', 'b.ts'],
    baselineModules: ['a.ts'],
    baseBaselineModules: ['a.ts'],
  })
  assert.deepEqual(v.offenders, ['b.ts'])
  assert.equal(v.ok, false)
})

test('a baseline line for a module that gained a reader is stale and fails', () => {
  const v = wiringVerdict({
    unreachable: ['a.ts'],
    baselineModules: ['a.ts', 'b.ts'],
    baseBaselineModules: ['a.ts', 'b.ts'],
  })
  assert.deepEqual(v.stale, ['b.ts'])
  assert.equal(v.ok, false)
})

test('the baseline cannot grow against its base, even when the new line is true', () => {
  const v = wiringVerdict({
    unreachable: ['a.ts', 'b.ts'],
    baselineModules: ['a.ts', 'b.ts'],
    baseBaselineModules: ['a.ts'],
  })
  assert.deepEqual(v.grown, ['b.ts'])
  assert.deepEqual(v.unexplained, ['b.ts'], 'an unexplained line is what fails, not growth itself')
  assert.equal(v.ok, false)
})

test('a grown line covered by a recorded reason is allowed', () => {
  // A barrel removal can make a hundred true lines appear at once. The exception is taken by writing
  // the cause down beside the number, not by deleting the growth rule.
  const v = wiringVerdict({
    unreachable: ['packages/core/src/audio/a.ts', 'packages/core/src/audio/b.ts'],
    baselineModules: ['packages/core/src/audio/a.ts', 'packages/core/src/audio/b.ts'],
    baseBaselineModules: [],
    reasons: [
      {
        at: 'abc1234',
        prefixes: ['packages/core/src/audio/'],
        why: 'the root barrel stopped re-exporting this domain',
      },
    ],
  })
  assert.deepEqual(v.unexplained, [])
  assert.equal(v.explained, 2)
  assert.equal(v.ok, true)
})

test('a reason with an empty why covers nothing, so the exception is not taken by accident', () => {
  const v = wiringVerdict({
    unreachable: ['packages/core/src/audio/a.ts'],
    baselineModules: ['packages/core/src/audio/a.ts'],
    baseBaselineModules: [],
    reasons: [{ at: 'abc1234', prefixes: ['packages/core/src/audio/'], why: '   ' }],
  })
  assert.deepEqual(v.unexplained, ['packages/core/src/audio/a.ts'])
  assert.equal(v.ok, false)
})

test('a reason covers the directory it names and not a sibling with the same prefix', () => {
  const v = wiringVerdict({
    unreachable: ['packages/core/src/audio/a.ts', 'packages/core/src/audio-fx/b.ts'],
    baselineModules: ['packages/core/src/audio/a.ts', 'packages/core/src/audio-fx/b.ts'],
    baseBaselineModules: [],
    reasons: [{ at: 'abc1234', prefixes: ['packages/core/src/audio/'], why: 'one domain moved' }],
  })
  assert.deepEqual(v.unexplained, ['packages/core/src/audio-fx/b.ts'])
  assert.equal(v.ok, false)
})

test('a baseline that only shrinks, with the reader gained, passes', () => {
  const v = wiringVerdict({
    unreachable: ['a.ts'],
    baselineModules: ['a.ts'],
    baseBaselineModules: ['a.ts', 'b.ts'],
  })
  assert.equal(v.ok, true)
})

test('no base baseline skips only the growth rule, not the other two', () => {
  const v = wiringVerdict({
    unreachable: ['a.ts', 'c.ts'],
    baselineModules: ['a.ts', 'b.ts'],
    baseBaselineModules: null,
  })
  assert.deepEqual(v.offenders, ['c.ts'])
  assert.deepEqual(v.stale, ['b.ts'])
  assert.deepEqual(v.grown, [])
})

test('--ratchet --strict on this tree prints its verdict and agrees with the baseline file', () => {
  const out = run(['--ratchet', '--strict'])
  assert.match(out, /ratchet holds: \d+ modules have no reader surface/)
})

// The barrel category: a module `export *` re-exports and nothing names. These are invented
// modules and a real function, because a gate that only ever reads code that passes is not a gate.
import { barrelOnlyModules } from './lib/barrel-only.mjs'

const entry = (target, extra = {}) => ({ target, names: new Set(), ns: null, ...extra })

test('a module a barrel re-exports and nothing names is barrel-only', () => {
  const importsOf = new Map([
    [
      'packages/core/src/capture/index.ts',
      [entry('packages/core/src/capture/provenance.ts', { ns: 'reexport-star' })],
    ],
  ])
  const out = barrelOnlyModules(['packages/core/src/capture/provenance.ts'], importsOf)
  assert.deepEqual(out, [
    {
      module: 'packages/core/src/capture/provenance.ts',
      barrels: ['packages/core/src/capture/index.ts'],
    },
  ])
})

test('a module something names is not barrel-only, even when a barrel also re-exports it', () => {
  const importsOf = new Map([
    [
      'packages/core/src/capture/index.ts',
      [entry('packages/core/src/capture/qr.ts', { ns: 'reexport-star' })],
    ],
    [
      'apps/web/app/capture/share/page.tsx',
      [entry('packages/core/src/capture/qr.ts', { names: new Set(['decodeQr']) })],
    ],
  ])
  assert.deepEqual(barrelOnlyModules(['packages/core/src/capture/qr.ts'], importsOf), [])
})

test('a module with no importer at all is not barrel-only', () => {
  assert.deepEqual(barrelOnlyModules(['packages/core/src/capture/nowhere.ts'], new Map()), [])
})

test('a test file naming a module does not make it named', () => {
  const importsOf = new Map([
    [
      'packages/core/src/capture/index.ts',
      [entry('packages/core/src/capture/provenance.ts', { ns: 'reexport-star' })],
    ],
    [
      'packages/core/tests/provenance.test.ts',
      [entry('packages/core/src/capture/provenance.ts', { names: new Set(['shownIn']) })],
    ],
  ])
  const out = barrelOnlyModules(['packages/core/src/capture/provenance.ts'], importsOf, {
    isTest: (f) => f.includes('/tests/'),
  })
  assert.equal(out.length, 1)
})

test('the default report names the barrel category and still prints its counts', () => {
  // The script lost its output once to a shadowed flag; silence read as clean. Adding a category
  // must not do that again, so the same run asserts the counts are still there beside it.
  const summary = JSON.parse(run(['--json']))
  assert.ok(summary.modules > 1000, `expected the real tree, got ${summary.modules}`)
  assert.equal(typeof summary.barrelOnly, 'number')
  assert.ok(Array.isArray(summary.barrelOnlyModules))
  assert.equal(summary.barrelOnly, summary.barrelOnlyModules.length)
  assert.ok(
    summary.barrelOnlyModules.every((b) => Array.isArray(b.barrels) && b.barrels.length > 0),
  )
})
