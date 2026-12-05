/**
 * The version history panel as it renders (spec 04 PGS-330 to PGS-335): the version list with the
 * current marker, a pinned name, the compare counts, and the restore confirmation that asks first.
 */
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  HistoryPanelView,
  versionDate,
  type HistoryRow,
} from '../src/components/pages/HistoryPanel'
import { copy } from './support/copy'

const noop = () => {}
const row = (over: Partial<HistoryRow> = {}): HistoryRow => ({
  version: 3,
  createdAt: Date.UTC(2027, 2, 1, 9, 0, 0),
  reason: 'edit',
  kind: 'auto',
  pinned: false,
  name: null,
  title: 'Notes',
  bytes: 120,
  ...over,
})

const render = (props: Partial<React.ComponentProps<typeof HistoryPanelView>> = {}) =>
  renderToStaticMarkup(
    React.createElement(HistoryPanelView, {
      versions: [row(), row({ version: 2, createdAt: Date.UTC(2027, 1, 28, 9, 0, 0) })],
      newest: 3,
      onCompare: noop,
      onUnpin: noop,
      onAskRestore: noop,
      onRestore: noop,
      onCancelRestore: noop,
      ...props,
    }),
  )

describe('history panel', () => {
  it('lists the versions with the current one marked', () => {
    const html = render()
    expect(html).toContain('Version 3')
    expect(html).toContain('Version 2')
    expect(html).toContain('Current')
    expect(html).toContain('Compare with now')
    expect(html).toContain('Restore this version')
  })

  it('shows a pinned version by its name', () => {
    const html = render({ versions: [row({ pinned: true, name: 'Before the rewrite' })] })
    expect(html).toContain('Before the rewrite')
    expect(html).toContain('Unpin')
  })

  it('shows the compare counts for the chosen version', () => {
    const html = render({
      compare: { version: 3, counts: { added: 2, removed: 1, changed: 4, moved: 0 } },
    })
    expect(html).toContain(copy('history.diff', { added: 2, removed: 1, changed: 4, moved: 0 }))
  })

  it('says when a version matches the page now', () => {
    const html = render({
      compare: { version: 3, counts: { added: 0, removed: 0, changed: 0, moved: 0 } },
    })
    expect(html).toContain('No differences from now.')
  })

  it('asks before restoring and offers both answers', () => {
    const html = render({ confirmVersion: 2 })
    expect(html).toContain('role="alert"')
    expect(html).toContain(copy('history.restore-confirm', { version: 2 }))
    expect(html).toContain('Yes, restore')
    expect(html).toContain('Cancel')
  })

  it('reports the version a restore wrote', () => {
    expect(render({ restoredVersion: 9 })).toContain('Restored as version 9.')
  })

  it('says when the page has no earlier versions', () => {
    expect(render({ versions: [] })).toContain('No earlier versions of this page yet.')
  })

  it('reads a version date without the seconds', () => {
    expect(versionDate(Date.UTC(2027, 2, 1, 9, 0, 0))).toContain('Mar')
  })
})
