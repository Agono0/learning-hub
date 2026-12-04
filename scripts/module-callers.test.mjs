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
