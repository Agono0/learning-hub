/**
 * EDT-1 DOM tests (spec 09 COL-1211, COL-1213, COL-1215): the remote cursor overlay, digit display in
 * the editor's read view, and direction of a comment. Server render, node env.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { splitSegments } from '@learning-hub/core/blocks/live-preview'
import { RowCursors } from '../src/components/collab/RowCursors'
import { SegmentView } from '../src/components/pages/editor/SegmentView'
import { DigitDisplayContext } from '../src/components/pages/editor/RefHandlersContext'

const t = (key: string) => key

describe('RowCursors', () => {
  const cursor = (userId: string, anchor: number, head: number, movedAtMs: number) => ({
    userId,
    blockId: 'b1',
    anchor,
    head,
    movedAtMs,
    color: '#336699',
    state: 'editing',
  })
  const draw = (cursors: ReturnType<typeof cursor>[], text: string, nowMs: number) =>
    renderToStaticMarkup(
      React.createElement(RowCursors, { cursors, self: 'me', rowWidthPx: 400, text, nowMs, t }),
    )

  it('puts the label on the text side and hides it after three seconds', () => {
    const rtl = draw([cursor('u1', 1, 1, 9_000)], 'مرحبا', 10_000)
    expect(rtl).toContain('data-side="end"')
    const still = draw([cursor('u1', 1, 1, 6_000)], 'مرحبا', 10_000)
    expect(still).not.toContain('row-cursor-u1')
    expect(still).toContain('row-cursor-bar')
  })
  it('draws a selection across directions as one strip per run', () => {
    const html = draw([cursor('u1', 0, 6, 9_500)], 'abc مرحبا', 10_000)
    expect(html).toContain('row-selection-u1')
    expect(html).toContain('data-direction="ltr"')
    expect(html).toContain('data-direction="rtl"')
  })
})

describe('digits in the read view', () => {
  const segment = splitSegments('سنة 2026 ٣')[0]!
  const view = (digits: 'typed' | 'latin' | 'arabic') =>
    renderToStaticMarkup(
      React.createElement(
        DigitDisplayContext.Provider,
        { value: digits },
        React.createElement(SegmentView, {
          segment,
          dir: 'rtl',
          readOnly: true,
          placeholder: '',
          taskLabel: '',
          activate: () => {},
          setText: () => {},
        }),
      ),
    )
  it('draws the chosen style and leaves the stored text alone', () => {
    expect(view('typed')).toContain('سنة 2026 ٣')
    expect(view('latin')).toContain('سنة 2026 3')
    expect(view('arabic')).toContain('سنة ٢٠٢٦ ٣')
    expect(segment.text).toBe('سنة 2026 ٣')
  })
})
