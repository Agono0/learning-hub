// Run: tsx --test scripts/check-touch-targets.test.mjs (the rules it imports are TypeScript)
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { scan, slack } from './check-touch-targets.mjs'
import {
  findSmallNativeInputs,
  findSmallTouchTargets,
  findTouchTargets,
} from './touch-targets-rules.ts'

test('a file below its baseline is slack and a file at it is not', () => {
  assert.deepEqual(slack({ 'a.tsx': 2, 'b.tsx': 1 }, { 'a.tsx': 2, 'b.tsx': 3 }), [
    'b.tsx: baseline 3, now 1',
  ])
})

test('a baselined file with no small control left is slack', () => {
  assert.deepEqual(slack({}, { 'gone.tsx': 1 }), ['gone.tsx: baseline 1, now 0'])
})

test('scan finds the small control and leaves the 44px one alone', () => {
  const dir = mkdtempSync(join(tmpdir(), 'touch-targets-'))
  writeFileSync(
    join(dir, 'small.tsx'),
    'export const A = () => <button className="h-6 w-6">x</button>\n',
  )
  writeFileSync(
    join(dir, 'big.tsx'),
    'export const B = () => <button className="h-11 w-11">x</button>\n',
  )
  const found = scan(dir)
  assert.deepEqual(
    Object.keys(found).map((path) => path.split('/').pop()),
    ['small.tsx'],
  )
})

// The shapes the analyzer could not see before #3931: a box made of padding around an icon, a
// native checkbox with no box of its own, and a role= control on an element that is not one.
test('a fixed small box is still a finding through the combined entry point', () => {
  const src = '<button className="h-6 w-6">x</button>\n'
  assert.equal(findSmallTouchTargets(src).length, 1)
  assert.equal(findTouchTargets(src).length, 1)
  // 24px meets the WCAG minimum and still does not grow to 44 on a coarse pointer.
  assert.equal(findTouchTargets(src)[0].kind, 'below-coarse-target')
})

test('a box made of padding around an icon is a finding', () => {
  const src = '<button className="rounded-full p-0.5"><svg className="size-4" /></button>\n'
  const found = findTouchTargets(src)
  assert.equal(found.length, 1)
  assert.equal(found[0].px, 20)
  assert.equal(found[0].kind, 'below-wcag-minimum')
})

test('a padded icon control that reaches the minimum is not a finding', () => {
  const src = '<button className="rounded-full p-1"><svg className="size-4" /></button>\n'
  assert.deepEqual(findTouchTargets(src), [])
})

// The gate's hint used to name `[@media(pointer:coarse)]:min-h-11` as the fix. The
// below-wcag-minimum decision reads only the fine-pointer box (touch-targets-rules.ts:175 for
// controls, :327 for native inputs), so that class alone clears nothing: the padded icon control is
// still 20px, and a native checkbox is still unmeasured. A base box of 24px plus the coarse floor is
// what clears it.
test('the coarse floor alone does not clear a finding; a 24px base box plus it does', () => {
  const COARSE = '[@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11'
  const coarseOnly = `<button className="rounded-full p-0.5 ${COARSE}"><svg className="size-4" /></button>\n`
  const still = findTouchTargets(coarseOnly)
  assert.equal(still.length, 1)
  assert.equal(still[0].kind, 'below-wcag-minimum')
  assert.equal(still[0].px, 20)
  assert.equal(findSmallNativeInputs(`<input type="checkbox" className="${COARSE}" />\n`).length, 1)
  const base = `<button className="h-6 w-6 ${COARSE}"><svg className="size-4" /></button>\n`
  assert.deepEqual(findTouchTargets(base), [])
})

test('a control with no box and no icon is not measured', () => {
  assert.deepEqual(findTouchTargets('<button className="font-medium">Save</button>\n'), [])
})

test('a native checkbox in a bare label is a finding, and in a padded label is not', () => {
  const bare = '<label className="flex items-center gap-2"><input type="checkbox" /></label>\n'
  assert.equal(findSmallNativeInputs(bare).length, 1)
  const padded =
    '<label className="flex items-center gap-2 p-2"><input type="checkbox" /></label>\n'
  assert.deepEqual(findSmallNativeInputs(padded), [])
})

test('a native checkbox that sizes itself is not a finding, and neither is a text input', () => {
  assert.deepEqual(findSmallNativeInputs('<input type="checkbox" className="h-6 w-6" />\n'), [])
  assert.equal(findSmallNativeInputs('<input type="checkbox" className="h-5 w-5" />\n').length, 1)
  assert.deepEqual(findSmallNativeInputs('<input type="text" />\n'), [])
})

test('a role= control on a non-control element is measured like one', () => {
  const found = findTouchTargets('<div role="button" className="h-6 w-6">x</div>\n')
  assert.equal(found.length, 1)
  assert.equal(found[0].tag, 'div[role=button]')
  assert.equal(found[0].kind, 'below-coarse-target')
})

test('a role= element that is not a control is not a finding', () => {
  assert.deepEqual(findTouchTargets('<div role="presentation" className="h-6 w-6">x</div>\n'), [])
})

const SCRIPT = fileURLToPath(new URL('./check-touch-targets.mjs', import.meta.url))

/** A scratch root: two small controls in one file, and a baseline that allows the count given. */
function scratch(baseline) {
  const dir = mkdtempSync(join(tmpdir(), 'touch-targets-update-'))
  mkdirSync(join(dir, 'apps', 'web'), { recursive: true })
  mkdirSync(join(dir, 'scripts'), { recursive: true })
  writeFileSync(
    join(dir, 'apps', 'web', 'x.tsx'),
    'export const A = () => (\n  <>\n    <button className="h-6 w-6">a</button>\n    <button className="h-6 w-6">b</button>\n  </>\n)\n',
  )
  writeFileSync(
    join(dir, 'scripts', 'touch-targets-baseline.json'),
    JSON.stringify(baseline) + '\n',
  )
  return dir
}

const run = (dir, args) =>
  spawnSync(process.execPath, ['--import', 'tsx', SCRIPT, ...args], {
    env: { ...process.env, LH_GATE_ROOT: dir },
    encoding: 'utf8',
  })

const read = (dir) =>
  JSON.parse(readFileSync(join(dir, 'scripts', 'touch-targets-baseline.json'), 'utf8'))

test('--update refuses to raise an entry, and leaves the baseline as it was', () => {
  const dir = scratch({ 'apps/web/x.tsx': 1 })
  const result = run(dir, ['--update'])
  assert.equal(result.status, 1)
  assert.match(result.stderr, /refusing to raise the touch-target baseline/)
  assert.match(result.stderr, /apps\/web\/x\.tsx: baseline 1, now 2/)
  assert.deepEqual(read(dir), { 'apps/web/x.tsx': 1 })
})

test('--update raises an entry only with --allow-increase, and names what it raised', () => {
  const dir = scratch({ 'apps/web/x.tsx': 1 })
  const result = run(dir, ['--update', '--allow-increase'])
  assert.equal(result.status, 0)
  assert.match(result.stderr, /raised apps\/web\/x\.tsx: 1 -> 2/)
  assert.deepEqual(read(dir), { 'apps/web/x.tsx': 2 })
})

test('--update lowers an entry without --allow-increase', () => {
  const dir = scratch({ 'apps/web/x.tsx': 5 })
  const result = run(dir, ['--update'])
  assert.equal(result.status, 0)
  assert.deepEqual(read(dir), { 'apps/web/x.tsx': 2 })
})
