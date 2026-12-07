// Run: node --test scripts/check-touch-targets.test.mjs (node strips the types in the rules it imports)
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { scan, slack } from './check-touch-targets.mjs'
import {
  findSmallNativeInputs,
  findSmallTouchTargets,
  findTouchTargets,
} from './touch-targets-rules.ts'

const GATE = join(dirname(fileURLToPath(import.meta.url)), 'check-touch-targets.mjs')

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

test('a padded icon control that reaches the WCAG minimum is still short of the coarse floor', () => {
  const src = '<button className="rounded-full p-1"><svg className="size-4" /></button>\n'
  const found = findTouchTargets(src)
  // 24px clears the WCAG minimum but not the 44px coarse floor, which is the same verdict main gives
  // a fixed h-6 w-6 control. The padded box is measured; the kind is the coarse one.
  assert.equal(found.length, 1)
  assert.equal(found[0].px, 24)
  assert.equal(found[0].kind, 'below-coarse-target')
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

test('the gate runs under plain node, not only under tsx (#5185)', () => {
  // The rules module imports a TypeScript file by path. A directory import with no extension made
  // the process die before it read a single component, so the gate reported nothing, its suite died
  // the same way, and the `node scripts/check-touch-targets.mjs --update` it tells people to run
  // was the one command that could not run. A verdict line is the proof it reached the tree.
  const run = spawnSync(process.execPath, [GATE], { encoding: 'utf8' })
  const out = run.stdout + run.stderr
  assert.doesNotMatch(out, /ERR_MODULE_NOT_FOUND/, out)
  // A red gate prints its findings and a hint, a green one prints the verdict line. Either proves
  // the process read the tree; an import failure would print neither.
  assert.match(out, /touch targets|below-wcag-minimum|below-coarse-target/)
})

test('IconButton is credited for its own coarse sizing only when the call site leaves it alone', () => {
  const dir = mkdtempSync(join(tmpdir(), 'touch-targets-iconbutton-'))
  // Padding only: the primitive's own [@media(pointer:coarse)]:h-11 w-11 is what makes this 44px,
  // so a finding here would put a permanent baseline row on a control that is already compliant.
  writeFileSync(
    join(dir, 'bare.tsx'),
    'export const A = () => <IconButton label="x" className="p-1.5"><ArrowUp className="h-3 w-3" /></IconButton>\n',
  )
  // A size prop: the primitive emits no coarse classes for lg, so the call site has to prove itself.
  writeFileSync(
    join(dir, 'lg.tsx'),
    'export const B = () => <IconButton label="x" size="lg" className="p-1.5"><ArrowUp className="h-3 w-3" /></IconButton>\n',
  )
  // A box pinned at the call site: the primitive's coarse classes cannot be credited either.
  writeFileSync(
    join(dir, 'pinned.tsx'),
    'export const C = () => <IconButton label="x" className="h-6 w-6">x</IconButton>\n',
  )
  const found = scan(dir)
  assert.deepEqual(
    Object.keys(found)
      .map((path) => path.split('/').pop())
      .sort(),
    ['lg.tsx', 'pinned.tsx'],
  )
})
