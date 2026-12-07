/**
 * A refused change keeps its words (PGS-1223 rule 4): the rejected list shows the reason and offers
 * the change text itself, so the person can keep what the server refused instead of retyping it.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SyncStatusView, copyRejectedText } from '@/components/pages/SyncStatusBar'
import type { SyncSnapshot } from '@/lib/sync-state'

const snap = (over: Partial<SyncSnapshot> = {}): SyncSnapshot => ({
  indicator: 'saved',
  politeness: 'polite',
  pending: 0,
  lastSavedAt: null,
  warning: 'none',
  rejected: [],
  unsent: null,
  ...over,
})

const render = (snapshot: SyncSnapshot) =>
  renderToStaticMarkup(
    React.createElement(SyncStatusView, {
      snapshot,
      open: true,
      onToggle: () => {},
      onRetry: () => {},
      onDismissRejected: () => {},
    }),
  )

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('a refused change', () => {
  it('offers its text beside the reason', () => {
    const html = render(
      snap({
        rejected: [
          {
            seq: 7,
            pageId: 'page-1',
            body: 'the paragraph the server refused',
            bytes: 31,
            reason: 'conflict',
          },
        ],
      }),
    )
    expect(html).toContain('Changes the server refused')
    expect(html).toContain('page-1: conflict')
    expect(html).toContain('data-testid="sync-rejected-copy-7"')
    expect(html).toContain('Copy the change')
  })

  it('copies the change text, not the reason', async () => {
    const writeText = vi.fn(async () => {})
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    expect(await copyRejectedText('the paragraph the server refused')).toBe(true)
    expect(writeText).toHaveBeenCalledWith('the paragraph the server refused')
  })

  it('says so when the browser has no clipboard', async () => {
    vi.stubGlobal('navigator', {})
    expect(await copyRejectedText('anything')).toBe(false)
  })

  it('says so when the browser refuses the write', async () => {
    const writeText = vi.fn(async () => {
      throw new Error('denied')
    })
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    expect(await copyRejectedText('anything')).toBe(false)
  })
})
