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
import { findSmallTouchTargets } from '../../../scripts/touch-targets-rules'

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
