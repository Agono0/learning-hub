/**
 * The touch-target parser reads one opening tag at a time (#3380).
 *
 * The dismiss control on /review explains itself in a block comment above its `className`, and
 * that comment contains an apostrophe ("the heading's 227px"). The parser treated the apostrophe
 * as the start of a string, ran past the end of the tag, and read the classes of every element
 * after the button — then reported an `h-3` icon 150 lines further down as the button's own
 * height. The button has no fixed height at all: it grows to 44px on a coarse pointer.
 *
 * These probes hold both directions: the comment is prose, and a control that really does fix a
 * small box is still reported.
 */
import { readFileSync } from 'node:fs'
import { dirname, join, resolve as pathResolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import {
  findSmallTouchTargets,
  findUnwrappedNativeInputs,
} from '../../../scripts/touch-targets-rules'

const here = dirname(fileURLToPath(import.meta.url))
const REVIEW_PAGE = pathResolve(here, '../app/review/page.tsx')

describe('touch target parser', () => {
  it('reads no finding on the review page, whose dismiss button has no fixed box', () => {
    // The button grows with `[@media(pointer:coarse)]:min-h-11` and its fine size is set by its
    // label, so there is nothing fixed to report. Before the comment fix this returned the
    // `h-3` of a Speed Drill icon much further down the file.
    expect(findSmallTouchTargets(readFileSync(REVIEW_PAGE, 'utf8'))).toEqual([])
  })

  it('still reports a control that fixes a box under 44px', () => {
    // 24px clears the WCAG minimum and misses the 44px coarse target; 12px misses both.
    expect(findSmallTouchTargets('<button className="h-6 w-6">x</button>')).toEqual([
      { line: 1, tag: 'button', kind: 'below-coarse-target', px: 24, token: 'h-6' },
    ])
    expect(findSmallTouchTargets('<button className="h-3 w-3">x</button>')).toEqual([
      { line: 1, tag: 'button', kind: 'below-wcag-minimum', px: 12, token: 'h-3' },
    ])
  })

  it('clears a small box that grows on a coarse pointer', () => {
    expect(
      findSmallTouchTargets(
        '<button className="h-6 w-6 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11">x</button>',
      ),
    ).toEqual([])
  })
})

describe('native checkbox and radio inputs (#3931)', () => {
  it('flags a bare checkbox and a bare radio at the 13px browser default', () => {
    expect(findUnwrappedNativeInputs('<input type="checkbox" checked={on} />')).toEqual([
      { line: 1, tag: 'input', kind: 'native-input-unwrapped', px: 13, token: 'native-default' },
    ])
    expect(findUnwrappedNativeInputs('<input type=\'radio\' name="a" />')).toHaveLength(1)
  })

  it('clears an input inside a label, which makes the whole label the hit box', () => {
    expect(
      findUnwrappedNativeInputs(
        '<label className="flex"><input type="checkbox" /> Remember</label>',
      ),
    ).toEqual([])
  })

  it('does not treat a closed label earlier in the file as wrapping a later input', () => {
    const src = '<label>One <input type="checkbox" /></label>\n<input type="checkbox" />'
    expect(findUnwrappedNativeInputs(src)).toEqual([
      { line: 2, tag: 'input', kind: 'native-input-unwrapped', px: 13, token: 'native-default' },
    ])
  })

  it('does not count a sibling htmlFor label as a wrapper', () => {
    expect(
      findUnwrappedNativeInputs('<input id="a" type="checkbox" /><label htmlFor="a">A</label>'),
    ).toHaveLength(1)
  })

  it('reports an explicit small box and clears one at or above 24px', () => {
    expect(
      findUnwrappedNativeInputs('<input type="checkbox" className="h-4 w-4" />')[0],
    ).toMatchObject({
      px: 16,
      token: 'h-4',
    })
    expect(findUnwrappedNativeInputs('<input type="checkbox" className="h-6 w-6" />')).toEqual([])
  })

  it('skips an input another element draws, and non-checkbox inputs', () => {
    expect(findUnwrappedNativeInputs('<input type="checkbox" className="peer sr-only" />')).toEqual(
      [],
    )
    expect(findUnwrappedNativeInputs('<input type="text" />')).toEqual([])
    expect(findUnwrappedNativeInputs('<input />')).toEqual([])
  })

  it('findSmallTouchTargets includes them, in line order', () => {
    const src = '<input type="checkbox" />\n<button className="h-3 w-3">x</button>'
    expect(findSmallTouchTargets(src).map((f) => f.kind)).toEqual([
      'native-input-unwrapped',
      'below-wcag-minimum',
    ])
  })
})
