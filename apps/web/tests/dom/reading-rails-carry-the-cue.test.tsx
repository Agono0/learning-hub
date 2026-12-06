/**
 * The two reading rails carry the fade cue, so a chip cut at the edge says it scrolls (spec 25).
 *
 * `tests/scroller-cue.test.ts` holds the line for the whole tree: a file that owns a bare
 * `overflow-x-auto` has to declare itself, and a new one that does not fails that gate. That gate
 * found these two files, and the answer was the component rather than a declaration: both are rails
 * of chips whose whole purpose is to be swiped at a phone width, which is the case `Scroller` exists
 * for. A declaration is for the tables, grids and code blocks where the wrapper's element or the
 * fade would be wrong.
 *
 * The assertion is the wiring, not the copy: the rail the reader swipes is the element carrying
 * `data-scroller` (and therefore the mask from `useScrollEdges`), and the list or nav inside it is
 * `w-max` so its own box is as wide as its content. Before the fix both rails were a bare
 * `overflow-x-auto` and neither assertion could pass.
 */
import React from 'react'
import { describe, expect, it } from 'vitest'
import { renderToString } from 'react-dom/server'
import {
  ReadingDirections,
  type DirectionSource,
} from '../../src/components/reading/ReadingDirections'
import {
  ResurfaceDirections,
  type DirectionExcerpt,
} from '../../src/components/reading/ResurfaceDirections'

const t = (key: string) => key

const sources: DirectionSource[] = [
  { id: 1, kind: 'markdown', title: 'One', position: 10, status: 'reading', lastReadAt: null },
  { id: 2, kind: 'epub', title: 'Two', position: 20, status: 'reading', lastReadAt: null },
]

const items: DirectionExcerpt[] = [{ id: 1, text: 'Excerpt one' }]

describe('the reading rails', () => {
  it('scrolls the shelf rail inside the bar, with the cue on the scroller', () => {
    const html = renderToString(
      React.createElement(ReadingDirections, {
        variant: 'b',
        lang: 'en',
        sources,
        activeId: 1,
        mode: 'incremental',
        onSelect: () => {},
        onMode: () => {},
        onContinue: () => {},
        onAddSource: () => {},
        t,
      }),
    )

    // The bar keeps its background and safe-area padding on the nav; the cue goes on the box that
    // actually scrolls, so the bar itself does not fade out.
    const bar = html.slice(html.indexOf('aria-label="Shelf"'))
    expect(bar).toContain('data-scroller')
    expect(bar).toMatch(/data-scroller=""><ul class="flex w-max/)
  })

  it('wraps the resurface strip in the scroller', () => {
    const html = renderToString(
      React.createElement(ResurfaceDirections, {
        variant: 'b',
        lang: 'en',
        items,
        decided: 1,
        onDecide: () => {},
        onAdd: () => {},
        libraryCount: 4,
        suggestions: [],
      }),
    )

    expect(html).toMatch(/data-scroller=""><nav aria-label="Today&#x27;s queue" class="flex w-max/)
  })
})
