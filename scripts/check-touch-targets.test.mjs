// Run: node --test scripts/check-touch-targets.test.mjs (node strips the types in the rules it imports)
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { scan, slack } from './check-touch-targets.mjs'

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

test('the gate runs under plain node, not only under tsx (#5185)', () => {
  // The rules module imports a TypeScript file by path. A directory import with no extension made
  // the process die before it read a single component, so the gate reported nothing, its suite died
  // the same way, and the `node scripts/check-touch-targets.mjs --update` it tells people to run
  // was the one command that could not run. A verdict line is the proof it reached the tree.
  //
  // Note for whoever widens the rules next: this test asserts a *clean* tree, not only a
  // working one. The gate prints findings instead of the verdict line the moment the rules see a
  // control with no baseline entry, so a rule change that finds real controls fails here first and
  // reads as a broken gate (#3931). Write the baseline, then re-run; do not change the code.
  const run = spawnSync(process.execPath, [GATE], { encoding: 'utf8' })
  const out = run.stdout + run.stderr
  assert.doesNotMatch(out, /ERR_MODULE_NOT_FOUND/, out)
  assert.match(out, /touch targets/)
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

test('a padding box that grows on one axis only is still below the coarse target', () => {
  const dir = mkdtempSync(join(tmpdir(), 'touch-targets-one-axis-'))
  // 30 tall and 30 wide on a fine pointer. The coarse override lifts the height to 44 and leaves the
  // width at 30, which is a 30px target on the device this rule is about (#3931).
  writeFileSync(
    join(dir, 'tall-only.tsx'),
    'export const A = () => <button className="rounded-lg p-2 [@media(pointer:coarse)]:min-h-11"><X className="h-3.5 w-3.5" /></button>\n',
  )
  writeFileSync(
    join(dir, 'both-axes.tsx'),
    'export const B = () => <button className="rounded-lg p-2 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11"><X className="h-3.5 w-3.5" /></button>\n',
  )
  const found = scan(dir)
  assert.deepEqual(
    Object.keys(found).map((path) => path.split('/').pop()),
    ['tall-only.tsx'],
  )
})

test('a control that also renders words is as wide as its words, not as its glyph', () => {
  const dir = mkdtempSync(join(tmpdir(), 'touch-targets-words-'))
  // The dot is 8px, so reading it as the control's content would call this a 16px-wide target and
  // put a baseline row on a chip whose label makes it 80px wide (#3931).
  writeFileSync(
    join(dir, 'chip.tsx'),
    'export const A = ({ label }) => <button className="flex items-center gap-1.5 px-2.5 py-1 [@media(pointer:coarse)]:min-h-11"><span className="h-2 w-2" />{label}</button>\n',
  )
  assert.deepEqual(scan(dir), {})
})

test('an icon sized by a prop is measured, not skipped', () => {
  const dir = mkdtempSync(join(tmpdir(), 'touch-targets-prop-size-'))
  // No size class anywhere: the box is `p-1` plus the 16px the prop asks for, 24x24 (#3931).
  writeFileSync(
    join(dir, 'grip.tsx'),
    'export const A = () => <button className="rounded-md p-1"><GripVertical size={16} /></button>\n',
  )
  assert.deepEqual(
    Object.keys(scan(dir)).map((path) => path.split('/').pop()),
    ['grip.tsx'],
  )
})

test('the gate measures inputs, selects and textareas, and skips the boxless input types (#3931)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'touch-targets-tags-'))
  // Three tags the gate never looked at before #3931: "0 small controls" used to mean only that no
  // button, link, summary or IconButton had a small fixed box.
  writeFileSync(join(dir, 'input.tsx'), 'export const A = () => <input className="h-4 w-4" />\n')
  writeFileSync(join(dir, 'select.tsx'), 'export const B = () => <select className="h-8 w-8" />\n')
  writeFileSync(
    join(dir, 'textarea.tsx'),
    'export const C = () => <textarea className="h-6 w-6" />\n',
  )
  // The browser draws these hit areas, not the class: a hidden input has no box at all, and a
  // range or colour input's thumb is the browser's own widget.
  writeFileSync(
    join(dir, 'hidden.tsx'),
    'export const D = () => <input type="hidden" className="h-4 w-4" />\n',
  )
  writeFileSync(
    join(dir, 'range.tsx'),
    'export const E = () => <input type="range" className="h-1 w-4" />\n',
  )
  const found = scan(dir)
  assert.deepEqual(
    Object.keys(found)
      .map((path) => path.split('/').pop())
      .sort(),
    ['input.tsx', 'select.tsx', 'textarea.tsx'],
  )
})

test('a plain element with a control role is measured, and one with a presentational role is not (#3931)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'touch-targets-roles-'))
  writeFileSync(
    join(dir, 'button.tsx'),
    'export const A = () => <div role="button" className="h-6 w-6">x</div>\n',
  )
  writeFileSync(
    join(dir, 'checkbox.tsx'),
    'export const B = () => <span role="checkbox" className="h-5 w-5" />\n',
  )
  writeFileSync(
    join(dir, 'presentation.tsx'),
    'export const C = () => <div role="presentation" className="h-6 w-6">x</div>\n',
  )
  const found = scan(dir)
  assert.deepEqual(
    Object.keys(found)
      .map((path) => path.split('/').pop())
      .sort(),
    ['button.tsx', 'checkbox.tsx'],
  )
})

test('a native checkbox in a bare label is a finding, and in a padded label is not (#3931)', () => {
  // A checkbox sets no box class, so the fixed-box and padding paths see nothing. What makes it
  // hittable is the label it sits in: `p-2` around a 20px line is 36px, and a label with no padding
  // leaves the browser's 13px box as the target.
  const dir = mkdtempSync(join(tmpdir(), 'touch-targets-native-'))
  writeFileSync(
    join(dir, 'bare.tsx'),
    'export const A = () => <label className="flex items-center gap-2"><input type="checkbox" /> x</label>\n',
  )
  writeFileSync(
    join(dir, 'padded.tsx'),
    'export const B = () => <label className="flex items-center gap-2 p-2"><input type="checkbox" /> x</label>\n',
  )
  writeFileSync(join(dir, 'loose.tsx'), 'export const C = () => <input type="checkbox" />\n')
  const found = scan(dir)
  assert.deepEqual(
    Object.keys(found)
      .map((path) => path.split('/').pop())
      .sort(),
    ['bare.tsx', 'loose.tsx'],
  )
})

test('a text input or a select with no box of its own is not guessed at (#3931)', () => {
  // The rule reaches checkboxes and radios, whose box the browser draws at a known size. A text
  // input's height comes from line-height and a select's from the platform, so neither is measured
  // from source text that does not say.
  const dir = mkdtempSync(join(tmpdir(), 'touch-targets-native-none-'))
  writeFileSync(join(dir, 'text.tsx'), 'export const A = () => <input type="text" />\n')
  writeFileSync(
    join(dir, 'select.tsx'),
    'export const B = () => <select><option>a</option></select>\n',
  )
  assert.deepEqual(scan(dir), {})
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

const runScript = (dir, args) =>
  spawnSync(process.execPath, [SCRIPT, ...args], {
    env: { ...process.env, LH_GATE_ROOT: dir },
    encoding: 'utf8',
  })

const readBaseline = (dir) =>
  JSON.parse(readFileSync(join(dir, 'scripts', 'touch-targets-baseline.json'), 'utf8'))

// The ratchet's own floor: a baseline that rerunning the gate can raise is a check that cannot fail,
// and the failure message tells people to run exactly that command.
test('--update refuses to raise an entry, and leaves the baseline as it was', () => {
  const dir = scratch({ 'apps/web/x.tsx': 1 })
  const result = runScript(dir, ['--update'])
  assert.equal(result.status, 1)
  assert.match(result.stderr, /refusing to raise the touch-target baseline/)
  assert.match(result.stderr, /apps\/web\/x\.tsx: baseline 1, now 2/)
  assert.deepEqual(readBaseline(dir), { 'apps/web/x.tsx': 1 })
})

test('--update raises an entry only with --allow-increase, and names what it raised', () => {
  const dir = scratch({ 'apps/web/x.tsx': 1 })
  const result = runScript(dir, ['--update', '--allow-increase'])
  assert.equal(result.status, 0)
  assert.match(result.stderr, /raised apps\/web\/x\.tsx: 1 -> 2/)
  assert.deepEqual(readBaseline(dir), { 'apps/web/x.tsx': 2 })
})

test('--update lowers an entry without --allow-increase', () => {
  const dir = scratch({ 'apps/web/x.tsx': 5 })
  const result = runScript(dir, ['--update'])
  assert.equal(result.status, 0)
  assert.deepEqual(readBaseline(dir), { 'apps/web/x.tsx': 2 })
})
