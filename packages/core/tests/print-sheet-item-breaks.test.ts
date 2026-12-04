/**
 * A list item on paper is never cut in half (DSG-9501.5, DEF-2).
 *
 * `PagePrintSheet` plans one block per list item, so the rule has to land on the block element the
 * renderer emits. It used to be written as `.lh-pb--items li`, and the renderer draws a `div` per
 * block, so the selector matched nothing: a list item long enough to be breakable could be split
 * across two sheets. These read the generated stylesheet, which is the only place the rule exists.
 */
import { describe, expect, it } from 'vitest'
import { pageSheetCss, planPrintBlocks } from '../src/pages/print-sheet'

const css = pageSheetCss([{ address: 'Study / Maths', dir: 'ltr' }])

describe('the printed list item', () => {
  it('keeps its own break rule on the block, not on a child element nothing renders', () => {
    expect(css).toContain('.lh-pb--items { break-inside: avoid; page-break-inside: avoid; }')
    // No rule reaches for a child element: the renderer emits a div per block, never an `li`.
    expect(css).not.toMatch(/\.lh-pb--items\s+li\s*\{/)
  })

  it('still outranks the flow rule, so a breakable item is not cut after all', () => {
    const items = css.indexOf('.lh-pb--items {')
    const flow = css.indexOf('.lh-pb--flow {')
    expect(flow).toBeGreaterThanOrEqual(0)
    expect(items).toBeGreaterThan(flow)
  })

  it('marks each item of a list as its own block', () => {
    const planned = planPrintBlocks('- first\n- second\n- third').filter((b) => b.kind !== 'blank')
    expect(planned).toHaveLength(3)
    expect(planned.every((b) => b.itemBreaks)).toBe(true)
  })
})
