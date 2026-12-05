/**
 * Live editing UI: the switch's first render (flag unread, so off and disabled), the block editor
 * with the flag off (no live status line, no cursor chrome), and the row cursor chips in EN and AR
 * with their narrow-row initials fallback.
 */
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createTranslator } from '@learning-hub/core/i18n'
import { LiveEditingSwitch } from '../src/components/collab/LiveEditingSwitch'
import { RowCursors } from '../src/components/collab/RowCursors'
import { BlockEditor } from '../src/components/pages/blocks/BlockEditor'
import type { RemoteCursor } from '../src/components/collab/useRemoteCursors'

const en = createTranslator('en').t
const ar = createTranslator('ar').t

const cursor = (userId: string, blockId = 'b1'): RemoteCursor => ({
  userId,
  blockId,
  anchor: 2,
  head: 2,
  color: '#0b7285',
  movedAtMs: 0,
  state: 'editing',
})

describe('LiveEditingSwitch', () => {
  it('renders off and disabled until the flag is read', () => {
    const html = renderToStaticMarkup(
      React.createElement(LiveEditingSwitch, { workspaceId: 'w1', canChange: true, t: en }),
    )
    expect(html).toContain('data-testid="live-editing-switch"')
    expect(html).toContain('Live editing')
    expect(html).toContain('disabled=""')
    expect(html).not.toContain('checked')
  })

  it('tells a member without the settings capability why the switch is off limits', () => {
    const html = renderToStaticMarkup(
      React.createElement(LiveEditingSwitch, { workspaceId: 'w1', canChange: false, t: en }),
    )
    expect(html).toContain(en('collab.live.no-permission'))
    expect(html).not.toContain(en('collab.live.hint'))
  })

  it('renders the Arabic copy', () => {
    const html = renderToStaticMarkup(
      React.createElement(LiveEditingSwitch, { workspaceId: 'w1', canChange: true, t: ar }),
    )
    expect(html).toContain('التحرير المباشر')
  })
})

describe('RowCursors', () => {
  it('renders nothing when the only cursor on the row is your own', () => {
    const html = renderToStaticMarkup(
      React.createElement(RowCursors, {
        cursors: [cursor('me')],
        self: 'me',
        rowWidthPx: 320,
        text: 'row',
        nowMs: 0,
        t: en,
      }),
    )
    expect(html).toBe('')
  })

  it('draws the bar and the full name label on a wide row', () => {
    const html = renderToStaticMarkup(
      React.createElement(RowCursors, {
        cursors: [cursor('me'), cursor('Maya Chen')],
        self: 'me',
        rowWidthPx: 320,
        text: 'row',
        nowMs: 0,
        t: en,
      }),
    )
    expect(html).toContain('data-testid="row-cursor-bar"')
    expect(html).toContain('data-testid="row-cursor-Maya Chen"')
    expect(html).toContain('Maya Chen')
    expect(html).toContain('Maya Chen is editing here')
    expect(html).not.toContain('>MC<')
  })

  it('shrinks the label to initials on a narrow row', () => {
    const html = renderToStaticMarkup(
      React.createElement(RowCursors, {
        cursors: [cursor('Maya Chen')],
        self: 'me',
        rowWidthPx: 60,
        text: 'row',
        nowMs: 0,
        t: en,
      }),
    )
    expect(html).toContain('>MC<')
    expect(html).not.toContain('>Maya Chen<')
  })

  it('keeps Arabic names direction-safe with the Arabic label', () => {
    const html = renderToStaticMarkup(
      React.createElement(RowCursors, {
        cursors: [cursor('أحمد علي')],
        self: 'me',
        rowWidthPx: 320,
        text: 'row',
        nowMs: 0,
        t: ar,
      }),
    )
    expect(html).toContain('dir="auto"')
    // The name is isolated inside the label (FSI ... PDI, both invisible), so a Latin or mixed name
    // cannot reorder the Arabic words around it; a screen reader reads the same words.
    expect(html).toContain('aria-label="\u2068أحمد علي\u2069 يحرر هنا"')
  })
})

describe('BlockEditor with live editing off', () => {
  it('shows no live status line and no cursor chrome', () => {
    const html = renderToStaticMarkup(
      React.createElement(BlockEditor, { pageId: 'p1', workspaceId: 'w1' }),
    )
    expect(html).not.toContain('live-editing-status')
    expect(html).not.toContain('row-cursor')
  })
})
