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
import { scanSource, violationsIn } from './check-hardcoded-white.mjs'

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
