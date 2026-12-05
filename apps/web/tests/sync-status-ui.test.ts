/**
 * The sync indicator and its popover (spec 04 PGS-350, PGS-351): each state keeps an icon and a
 * word, the popover carries the last save and the queue, and error is announced assertively.
 */
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { SyncStatusView, savedTime } from '../src/components/pages/SyncStatusBar'
import type { SyncSnapshot } from '../src/lib/sync-state'

const snap = (over: Partial<SyncSnapshot> = {}): SyncSnapshot => ({
  indicator: 'saved',
  politeness: 'polite',
  pending: 0,
  lastSavedAt: Date.UTC(2027, 2, 1, 9, 30, 0),
  warning: 'none',
  rejected: [],
  unsent: null,
  ...over,
})

const render = (snapshot: SyncSnapshot, open = false) =>
  renderToStaticMarkup(
    React.createElement(SyncStatusView, {
      snapshot,
      open,
      onToggle: () => {},
      onRetry: () => {},
      onDismissRejected: () => {},
    }),
  )

describe('sync status', () => {
  it('names the saved state and keeps the button label', () => {
    const html = render(snap())
    expect(html).toContain('Saved')
    expect(html).toContain('aria-label="Sync details"')
    expect(html).toContain('aria-expanded="false"')
  })

  it('names saving, offline and conflict', () => {
    expect(render(snap({ indicator: 'saving' }))).toContain('Saving')
    expect(render(snap({ indicator: 'offline' }))).toContain('Offline')
    expect(render(snap({ indicator: 'conflict' }))).toContain('Conflict')
  })

  it('shows the waiting count beside the word', () => {
    expect(render(snap({ indicator: 'offline', pending: 2 }))).toContain('2 waiting to sync')
  })

  it('announces error assertively and offers a retry', () => {
    const html = render(snap({ indicator: 'error', politeness: 'assertive' }), true)
    expect(html).toContain('aria-live="assertive"')
    expect(html).toContain('Not saved')
    expect(html).toContain('Try again')
  })

  it('keeps the other states polite', () => {
    expect(render(snap())).toContain('aria-live="polite"')
  })

  it('opens a popover with the state, the last save and the queue', () => {
    const html = render(snap({ pending: 3 }), true)
    expect(html).toContain('State: Saved')
    expect(html).toContain(`Last saved ${savedTime(Date.UTC(2027, 2, 1, 9, 30, 0))}`)
    expect(html).toContain('3 waiting to sync')
  })

  it('says when nothing was saved yet', () => {
    expect(render(snap({ lastSavedAt: null }), true)).toContain('Not saved yet')
  })

  it('warns at the queue limits and before site data is cleared', () => {
    expect(render(snap({ warning: 'near-limit' }), true)).toContain('close to its limit')
    const over = render(snap({ warning: 'over-limit', unsent: 4 }), true)
    expect(over).toContain('over its limit')
    expect(over).toContain('loses 4 unsent changes')
  })

  it('lists the changes the server refused with their reasons', () => {
    const html = render(
      snap({ rejected: [{ seq: 7, pageId: 'page-1', body: 'x', bytes: 1, reason: 'locked' }] }),
      true,
    )
    expect(html).toContain('Changes the server refused')
    expect(html).toContain('page-1: locked')
    expect(html).toContain('Dismiss')
  })

  it('reads a save time without seconds', () => {
    expect(savedTime(Date.UTC(2027, 2, 1, 9, 30, 0))).toMatch(/^\d{2}:\d{2}( [AP]M)?$/)
  })
})
