/**
 * The ink-on-fill rule, driven directly.
 *
 * The rule exists for the cases a shade proxy got wrong: `bg-amber-600 text-white` reads as a solid
 * surface and measures 3.20:1, a status step is a different colour in each palette, a 20% wash is not
 * a surface at all, a large headline may sit at 3.0:1, and a fill nobody measured has to say so. The
 * checkout-wide count is the gate's business, not a test's.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadTypeScript } from './lib/typescript-tool.mjs'
import { findingsIn, scanSource, WHITE_ON_FILL } from './check-ink-on-fill.mjs'

const ts = await loadTypeScript()

const kinds = (classList) => findingsIn(classList).map((hit) => hit.kind)
const scanned = (source) => scanSource(source, 'fixture.tsx', ts)

test('a fill under AA is a finding, with both palettes measured', () => {
  const [hit] = findingsIn('rounded-lg bg-amber-600 px-3 text-xs text-white')
  assert.equal(hit.kind, 'ink-under-aa')
  assert.equal(hit.token, 'bg-amber-600')
  assert.equal(hit.light, 3.2)
  assert.equal(hit.dark, 3.2)
})

test('a class map is read, because a fill in a lookup is still a fill', () => {
  // `components/consistency/ConsistencyView.tsx:88` shipped `amulet: 'bg-violet-500 text-white'`
  // inside a `Record<DayMark, string>`, and the sweep that fixed the 600 steps walked past it: the
  // fill was never on a JSX attribute. Reading the map is the fix, and the line it reports is the
  // literal's, so a reader lands on the entry rather than on the declaration.
  const source = `
const MARK_CLASS: Record<DayMark, string> = {
  frozen: 'bg-indigo-700 text-white',
  amulet: 'bg-violet-500 text-white',
}
`
  const hits = scanned(source)
  assert.deepEqual(
    hits.map((hit) => [hit.line, hit.token, hit.kind, hit.element]),
    [[4, 'bg-violet-500', 'ink-under-aa', 'MARK_CLASS']],
  )
})

test('a map whose name does not say CLASS is read, because the name is not the evidence', () => {
  // The first mechanism keyed on the variable name: a map was read only when the name contained
  // CLASS. That is the same promise the header used to make, one level down - `MARK_LABEL` reads
  // exactly like `MARK_CLASS` to the compiler, and a gate that trusted the name stayed green on the
  // fill inside it. This case used to assert that silence; it now asserts the finding.
  const source = `
const MARK_LABEL: Record<DayMark, string> = {
  amulet: 'bg-violet-500 text-white',
}
`
  const hits = scanned(source)
  assert.deepEqual(
    hits.map((hit) => [hit.line, hit.token, hit.kind, hit.element]),
    [[3, 'bg-violet-500', 'ink-under-aa', 'MARK_LABEL']],
  )
})

test('a class string in a plain constant is read, not only one in a map', () => {
  // `apps/web/app/free-recall/page.tsx:112` holds `const btn = '... bg-neutral-900 ... text-white'`
  // and `apps/web/src/components/settings/HistoryRetentionSection.tsx:33` holds `const chipOn`. Both
  // are class strings the gate never read, and both pass today only because neutral-900 measures
  // 17.77:1: one step changed to a 500 or a 600 and the gate would still have read green.
  const source = `
const btn = 'rounded bg-amber-600 px-3 text-white'
`
  assert.deepEqual(
    scanned(source).map((hit) => [hit.line, hit.token, hit.element]),
    [[2, 'bg-amber-600', 'btn']],
  )
})

test('a className literal is reported once, not once per rule', () => {
  const source = `
export const Card = () => <div className="bg-amber-600 text-white">no</div>
`
  assert.deepEqual(
    scanned(source).map((hit) => [hit.line, hit.token, hit.element]),
    [[2, 'bg-amber-600', 'div']],
  )
})

test('one step darker is clean, which is the fix the sweep applied', () => {
  assert.deepEqual(kinds('rounded-lg bg-amber-700 px-3 text-xs text-white'), [])
  assert.deepEqual(kinds('rounded-lg bg-emerald-700 px-3 text-xs text-white'), [])
  assert.deepEqual(kinds('rounded-lg bg-teal-800 px-3 text-xs text-white'), [])
})

test('a mode-scoped fill is measured in both palettes, not one', () => {
  // `bg-emerald-500` is `--status-success-strong`, which used to be #047857 in light and the raw
  // #10b981 in dark: 2.54:1 under white, invisible to a rule that measured one palette. The token
  // now carries the light value in both, so the table says the same number twice - and a palette
  // change that brightens one side fails here rather than shipping.
  assert.equal(WHITE_ON_FILL['emerald-500'].light, WHITE_ON_FILL['emerald-500'].dark)
  assert.equal(WHITE_ON_FILL['amber-500'].light, WHITE_ON_FILL['amber-500'].dark)
  assert.equal(WHITE_ON_FILL['sky-500'].light, WHITE_ON_FILL['sky-500'].dark)
  assert.deepEqual(kinds('bg-emerald-500 text-white'), [])
  assert.deepEqual(kinds('bg-amber-500 text-white'), [])
  assert.deepEqual(kinds('bg-sky-500 text-white'), [])
  assert.deepEqual(kinds('bg-rose-500 text-white'), [])
  // The stock 600 steps are not remapped and are still the defect the sweep fixed.
  assert.deepEqual(kinds('bg-emerald-600 text-white'), ['ink-under-aa'])
  assert.deepEqual(kinds('bg-sky-600 text-white'), ['ink-under-aa'])
})

test('a wash of a brand hue is not a surface and cannot carry white', () => {
  assert.deepEqual(kinds('bg-emerald-600/20 text-white'), ['white-on-tint'])
  assert.deepEqual(kinds('bg-rose-600/90 text-white'), ['white-on-tint'])
})

test('a dark scrim is the glass idiom, not a brand fill', () => {
  assert.deepEqual(kinds('bg-slate-900/80 text-white'), [])
  assert.deepEqual(kinds('bg-neutral-900/90 text-white'), [])
  assert.deepEqual(kinds('bg-black/60 text-white'), [])
})

test('the accent paints fills with its fill role and identity with --ac-mid', () => {
  // `--ac-mid` is the identity colour and `data-theme` re-values it per palette: white on it is
  // 4.47:1 on the default and 2.54:1 on forest, so it is not a fill.
  assert.deepEqual(kinds('bg-indigo-500 text-white'), ['ink-under-aa'])
  assert.deepEqual(kinds('bg-ac-fill text-white'), [])
  assert.deepEqual(kinds('bg-ac-fill-hover text-white'), [])
  // The table carries the worst palette for these two, not light and dark: they are palette-scoped
  // and mode-invariant, and blossom is the margin that matters (4.60:1, clearing by 0.10).
  assert.equal(WHITE_ON_FILL['ac-fill'].light, 4.6)
  assert.equal(WHITE_ON_FILL['ac-fill'].dark, 4.6)
  assert.deepEqual(kinds('bg-indigo-600/90 text-white'), [])
})

test('large text may sit at 3.0:1 and nothing smaller may', () => {
  assert.deepEqual(kinds('text-2xl bg-amber-600 text-white'), [])
  assert.deepEqual(kinds('text-xl font-bold bg-amber-600 text-white'), [])
  // 18px is not large text, bold or not: the threshold is 18.66px.
  assert.deepEqual(kinds('text-lg bg-amber-600 text-white'), ['ink-under-aa'])
  assert.deepEqual(kinds('text-xs bg-amber-600 text-white'), ['ink-under-aa'])
})

test('a fill nobody measured fails instead of passing on a shade', () => {
  assert.deepEqual(kinds('bg-lime-500 text-white'), ['unmeasured'])
  assert.deepEqual(kinds('bg-fuchsia-700 text-white'), ['unmeasured'])
})

test('white on the page and the dark half of a pair are not this rule', () => {
  assert.deepEqual(kinds('text-white'), [])
  assert.deepEqual(kinds('dark:text-white bg-amber-600'), [])
  assert.deepEqual(kinds('bg-amber-600 dark:text-neutral-900'), [])
})

test('the JSX walk finds the element and the line, and skips a runtime list', () => {
  const source = [
    'export function Fixture({ on }) {',
    '  return (',
    '    <div>',
    '      <button className="bg-amber-600 px-3 text-white">Go</button>',
    '      <button className={`bg-amber-600 ${on ? "text-white" : ""}`}>Go</button>',
    '    </div>',
    '  )',
    '}',
  ].join('\n')
  const found = scanned(source)
  assert.equal(found.length, 1)
  assert.equal(found[0].line, 4)
  assert.equal(found[0].element, 'button')
  assert.equal(found[0].kind, 'ink-under-aa')
})
