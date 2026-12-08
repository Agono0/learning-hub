/**
 * The hardcoded-white rule, driven directly.
 *
 * The rule exists for its edge cases: white on a brand colour is not white on the page, `bg-white/5`
 * is a glass wash and `bg-white/70` is a panel, a `dark:` counterpart is the correct idiom rather
 * than the defect, and a studio that wraps itself in `className="dark ..."` is dark whatever the
 * page's palette is. Those are what this test pins down; the checkout-wide count is the gate's
 * business, not a test's.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadTypeScript } from './lib/typescript-tool.mjs'
import {
  isDarkHexSurface,
  paintsInlineColour,
  relativeLuminance,
  scanSource,
  violationsIn,
} from './check-hardcoded-white.mjs'

const ts = await loadTypeScript()

const scan = (source) => scanSource(source, 'fixture.tsx', ts)
const tokens = (classList, options) => violationsIn(classList, options).map((hit) => hit.token)

test('a white alpha class on the page is a violation', () => {
  assert.deepEqual(tokens('mt-2 text-sm text-white/70'), ['text-white/70'])
  assert.deepEqual(tokens('rounded-xl border border-white/10 p-2'), ['border-white/10'])
  assert.deepEqual(tokens('rounded-xl bg-white/5'), ['bg-white/5'])
})

test('a dark: counterpart for the same property is the correct idiom', () => {
  assert.deepEqual(tokens('bg-white/70 dark:bg-(--hub-panel)/60'), [])
  assert.deepEqual(tokens('border border-white/10 dark:border-(--hub-border)'), [])
  assert.deepEqual(tokens('text-white/70 dark:text-slate-200'), [])
})

test('a faint white wash is a violation and a near-solid white panel is not', () => {
  // `bg-white/5` is the glass-on-dark idiom; `bg-white/70` is a light panel, whose defect would be
  // in the dark palette, which this gate does not own.
  assert.deepEqual(tokens('bg-white/5'), ['bg-white/5'])
  assert.deepEqual(tokens('bg-white/70'), [])
  assert.deepEqual(tokens('bg-white/90'), [])
})

test('bare white text is fine on a colour and a violation on the page', () => {
  assert.deepEqual(tokens('bg-indigo-600 text-white'), [])
  assert.deepEqual(tokens('bg-hub-accent text-white'), [])
  assert.deepEqual(tokens('bg-neutral-900/80 text-white'), [])
  assert.deepEqual(tokens('text-white'), ['text-white'])
  // A faint tint is the page showing through, not a surface under the word.
  assert.deepEqual(tokens('bg-neutral-900/5 text-white'), ['text-white'])
})

test('an element inside a dark surface in the same file is left alone', () => {
  const source = `
    export function Panel() {
      return (
        <div className="rounded-2xl bg-slate-900/60 p-4">
          <p className="text-sm text-white/70">quiet</p>
        </div>
      )
    }
  `
  assert.deepEqual(scan(source), [])
})

test('a subtree scoped by the dark class is left alone', () => {
  const source = `
    export function Studio() {
      return (
        <div className={\`dark flex flex-col gap-6 bg-neutral-900 \${extra}\`}>
          <span className="text-xs font-bold text-white">Severity</span>
          <span className="rounded-md border border-white/10 bg-white/5 px-2">high</span>
        </div>
      )
    }
  `
  assert.deepEqual(scan(source), [])
})

test('the same classes on the page are reported, with their line', () => {
  const source = `
    export function Card() {
      return (
        <div className="rounded-2xl border border-white/10 p-4">
          <p className="text-sm text-white/70">quiet</p>
        </div>
      )
    }
  `
  const hits = scan(source)
  assert.deepEqual(
    hits.map((hit) => [hit.token, hit.line]),
    [
      ['border-white/10', 4],
      ['text-white/70', 5],
    ],
  )
})

test('a class list built at runtime is not judged', () => {
  // Half the class list is a value: the surface cannot be read, so the rule says nothing rather
  // than guessing.
  const source = `
    export function Chip({ colour }: { colour: string }) {
      return <span className={\`\${colour} px-2 text-white\`}>high</span>
    }
  `
  assert.deepEqual(scan(source), [])
})

test('an arbitrary hex surface is read by its luminance, both ways', () => {
  // The gate cannot read a named shade in `bg-[#12121a]`, so it reads the colour instead. The cut is
  // where white stops clearing 4.5:1: #6f6f6f carries white text, #767676 (4.48:1) does not.
  assert.ok(relativeLuminance('12121a') < 0.01)
  assert.ok(relativeLuminance('f0f0f0') > 0.85)
  assert.equal(isDarkHexSurface('bg-[#12121a]'), true)
  assert.equal(isDarkHexSurface('bg-[#0b0b12]/80'), true)
  assert.equal(isDarkHexSurface('bg-[#6f6f6f]'), true)
  assert.equal(isDarkHexSurface('bg-[#767676]'), false)
  assert.equal(isDarkHexSurface('bg-[#f0f0f0]'), false)
  // Three-digit hex is the same colour, so it is the same answer.
  assert.equal(isDarkHexSurface('bg-[#111]'), true)
  assert.equal(isDarkHexSurface('bg-[#eee]'), false)

  const dark = `
    <div className="rounded bg-[#12121a] p-2">
      <p className="text-sm text-white/70">on a dark hex panel</p>
    </div>
  `
  assert.deepEqual(scan(dark), [])
  const light = `
    <div className="rounded bg-[#f0f0f0] p-2">
      <p className="text-sm text-white/70">on a light hex panel</p>
    </div>
  `
  assert.deepEqual(
    scan(light).map((hit) => hit.token),
    ['text-white/70'],
  )
})

test('an inline background is a colour, for the element and for its children', () => {
  assert.equal(paintsInlineColour('{{ backgroundColor: c.color }}'), true)
  assert.equal(
    paintsInlineColour("{{ background: g.color === 'gray' ? '#6b7280' : g.color }}"),
    true,
  )
  assert.equal(paintsInlineColour('{{ width: column.width, minWidth: column.width }}'), false)
  assert.equal(paintsInlineColour("{{ backgroundColor: 'transparent' }}"), false)
  assert.equal(paintsInlineColour("{coverStyle({ kind: 'gradient', value: name })}"), true)
  // A style helper the gate has not been taught paints nothing as far as the rule knows: that is the
  // direction it must fail in, because the other direction would silence a real violation.
  assert.equal(paintsInlineColour('{editorColumnStyle(prefs)}'), false)

  const own = `
    <span style={{ backgroundColor: c.color }} className="rounded px-1 text-white">
      cursor
    </span>
  `
  assert.deepEqual(scan(own), [])
  const child = `
    <span style={{ backgroundColor: style.color }} className="rounded px-1">
      <em className="text-white">label</em>
    </span>
  `
  assert.deepEqual(scan(child), [])
  // The geometry-only style attribute still leaves the word on the page.
  const geometry = `
    <span style={{ left: x, top: y }} className="absolute px-1 text-white">
      label
    </span>
  `
  assert.deepEqual(
    scan(geometry).map((hit) => hit.token),
    ['text-white'],
  )
})
