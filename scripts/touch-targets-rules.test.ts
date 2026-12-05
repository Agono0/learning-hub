import test from 'node:test'
import assert from 'node:assert/strict'
import { findSmallNativeInputs, findSmallTouchTargets } from './touch-targets-rules.ts'

const kinds = (src: string) => findSmallNativeInputs(src).map((f) => f.kind)

test('a checkbox with only an aria-label is reported', () => {
  const src = `<li><input type="checkbox" aria-label="select" checked={on} /></li>`
  assert.deepEqual(kinds(src), ['native-input-no-target'])
  assert.equal(findSmallNativeInputs(src)[0].px, 13)
})

test('a radio at h-4 w-4 outside any label is reported with its own size', () => {
  const [f] = findSmallNativeInputs(`<input type="radio" className="h-4 w-4" />`)
  assert.equal(f.kind, 'native-input-no-target')
  assert.equal(f.px, 16)
})

test('a checkbox wrapped in a label that draws a box is not reported', () => {
  assert.deepEqual(
    kinds(`<label className="flex items-center gap-2"><input type="checkbox" /> Keep</label>`),
    [],
  )
})

test('a checkbox tied to a label by htmlFor is not reported', () => {
  const src = `<label htmlFor="keep" className="text-sm">Keep</label><input id="keep" type="checkbox" />`
  assert.deepEqual(kinds(src), [])
})

test('a label with display: contents draws no box, so its checkbox is reported', () => {
  assert.deepEqual(
    kinds(`<label className="contents"><span>x</span><input type="checkbox" /></label>`),
    ['native-input-no-target'],
  )
})

test('a closed label does not cover a later checkbox', () => {
  const src = `<label className="flex">A</label><input type="checkbox" aria-label="b" />`
  assert.deepEqual(kinds(src), ['native-input-no-target'])
})

test('a checkbox with its own 24px box passes, and text inputs are ignored', () => {
  assert.deepEqual(kinds(`<input type="checkbox" className="h-6 w-6" />`), [])
  assert.deepEqual(kinds(`<input type="text" className="h-4" />`), [])
})

test('findSmallTouchTargets includes the native-input findings, in line order', () => {
  const src = `<input type="checkbox" aria-label="a" />\n<button className="h-5 w-5" />`
  assert.deepEqual(
    findSmallTouchTargets(src).map((f) => [f.line, f.kind]),
    [
      [1, 'native-input-no-target'],
      [2, 'below-wcag-minimum'],
    ],
  )
})
