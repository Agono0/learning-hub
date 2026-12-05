import test from 'node:test'
import assert from 'node:assert/strict'
import {
  findSmallNativeInputs,
  findSmallPaddedIconButtons,
  findSmallTouchTargets,
} from './touch-targets-rules.ts'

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

const padded = (src: string) => findSmallPaddedIconButtons(src)

test('padding-only icon button: p-1 around a 12px icon is 20px and is reported with its box', () => {
  const [f] = padded(
    `<button type="button" className="rounded-full p-1"><X className="h-3 w-3" /></button>`,
  )
  assert.equal(f.kind, 'padded-icon-below-target')
  assert.equal(f.px, 20)
  assert.match(f.token, /^20x20/)
})

test('padded icon button: px-2 py-0.5 around a 12px icon is 28x16 and is reported', () => {
  const [f] = padded(`<button className="rounded px-2 py-0.5"><X className="h-3 w-3" /></button>`)
  assert.equal(f.px, 16)
  assert.match(f.token, /^28x16/)
})

test('padded icon button: a 24px box without coarse growth is still reported, with it is not', () => {
  const plain = `<button className="p-1"><X className="h-4 w-4" /></button>`
  assert.equal(padded(plain).length, 1)
  const grown = `<button className="p-1 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11"><X className="h-4 w-4" /></button>`
  assert.equal(padded(grown).length, 0)
})

test('padded icon button: coarse min-h-11 alone leaves the width at 24 and is reported', () => {
  const half = `<button className="p-1 [@media(pointer:coarse)]:min-h-11"><X className="h-4 w-4" /></button>`
  assert.equal(padded(half).length, 1)
})

test('padded icon button: a fine min-h-6/min-w-6 lifts a small box to 24px', () => {
  const lifted = `<button className="p-0.5 min-h-6 min-w-6 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11"><X className="h-3 w-3" /></button>`
  assert.equal(padded(lifted).length, 0)
})

test('padded icon button: a border adds 2px, and text or a fixed box is not looked at', () => {
  const [f] = padded(`<button className="border p-1"><X className="h-3 w-3" /></button>`)
  assert.match(f.token, /^22x22/)
  assert.deepEqual(padded(`<button className="p-1"><X className="h-3 w-3" /> Close</button>`), [])
  assert.deepEqual(
    padded(`<button className="h-11 w-11 p-1"><X className="h-3 w-3" /></button>`),
    [],
  )
  assert.deepEqual(padded(`<button className="p-1"><X className={size} /></button>`), [])
})

test('padded icon button: an <a> without href is not a control', () => {
  assert.deepEqual(padded(`<a className="p-1"><X className="h-3 w-3" /></a>`), [])
})
