/** The orphan review panel (spec PGS-311): what the reader is shown, and what is refused. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import {
  OrphanReviewPanel,
  type OrphanPanelRow,
} from '../src/components/comments/OrphanReviewPanel'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const noop = () => {}

const row = (over: Partial<OrphanPanelRow> = {}): OrphanPanelRow => ({
  threadId: 't1',
  pageId: 'p1',
  pageTitle: 'Fractions',
  view: { quote: 'the quick brown fox', actions: ['reanchor', 'delete'] },
  candidates: [
    { startOffset: 10, endOffset: 15, preview: 'alpha quick beta' },
    { startOffset: 40, endOffset: 45, preview: 'gamma quick delta' },
  ],
  selected: null,
  ...over,
})

describe('OrphanReviewPanel', () => {
  it('says the list is empty rather than showing a blank panel', () => {
    const out = html(
      React.createElement(OrphanReviewPanel, {
        orphans: [],
        onPick: noop,
        onReanchor: noop,
        onDelete: noop,
      }),
    )
    expect(out).toContain('No orphaned comments')
    expect(out).not.toContain('Put it back here')
  })

  it('shows the page, the quote it kept and the ranges the text still appears in', () => {
    const out = html(
      React.createElement(OrphanReviewPanel, {
        orphans: [row()],
        onPick: noop,
        onReanchor: noop,
        onDelete: noop,
      }),
    )
    expect(out).toContain('Fractions')
    expect(out).toContain('/pages/p1')
    expect(out).toContain('the quick brown fox')
    expect(out).toContain('alpha quick beta')
    expect(out).toContain('gamma quick delta')
    expect(out).toContain('role="radio"')
  })

  it('refuses to put a thread back before a range is picked', () => {
    const out = html(
      React.createElement(OrphanReviewPanel, {
        orphans: [row()],
        onPick: noop,
        onReanchor: noop,
        onDelete: noop,
      }),
    )
    expect(out).toContain('disabled')
    expect(out).toContain('Pick where the text goes back first')
  })

  it('enables it once a range is picked, and marks that range', () => {
    const out = html(
      React.createElement(OrphanReviewPanel, {
        orphans: [
          row({ selected: { startOffset: 40, endOffset: 45, preview: 'gamma quick delta' } }),
        ],
        onPick: noop,
        onReanchor: noop,
        onDelete: noop,
      }),
    )
    expect(out).toContain('aria-checked="true"')
    expect(out).not.toContain('Pick where the text goes back first')
  })

  it('offers delete when the text is gone from the page', () => {
    const out = html(
      React.createElement(OrphanReviewPanel, {
        orphans: [row({ candidates: [], selected: null })],
        onPick: noop,
        onReanchor: noop,
        onDelete: noop,
      }),
    )
    expect(out).toContain('That text is not on the page any more')
    expect(out).toContain('Delete thread')
  })
})
