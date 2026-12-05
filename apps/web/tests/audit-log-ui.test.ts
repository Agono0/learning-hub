/**
 * The activity panel (spec 04 PGS-560 to PGS-562): what happened, who did it and when, with a
 * filter that narrows the list to one action.
 */
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { AuditLogView, auditTime, type AuditEntryRow } from '../src/components/pages/AuditLogPanel'

const row = (over: Partial<AuditEntryRow> = {}): AuditEntryRow => ({
  id: 'a1',
  pageId: 'page-1',
  action: 'edit',
  actorId: 'local',
  detail: null,
  createdAt: Date.UTC(2027, 2, 1, 9, 0, 0),
  ...over,
})

const render = (entries: AuditEntryRow[], filter: AuditEntryRow['action'] | 'all' = 'all') =>
  renderToStaticMarkup(
    React.createElement(AuditLogView, {
      entries,
      filter,
      onFilterChange: () => {},
    }),
  )

describe('audit log panel', () => {
  it('reads one row as the action, the actor and the time', () => {
    const html = render([row()])
    expect(html).toContain('Edited')
    expect(html).toContain('by local')
    expect(html).toContain(auditTime(Date.UTC(2027, 2, 1, 9, 0, 0)))
  })

  it('shows the detail when the row has one', () => {
    expect(render([row({ action: 'rename', detail: 'New title' })])).toContain('Detail: New title')
  })

  it('narrows the list to the chosen action', () => {
    const html = render(
      [
        row({ detail: 'the edit detail' }),
        row({ id: 'a2', action: 'lock', detail: 'the lock detail' }),
      ],
      'lock',
    )
    expect(html).toContain('the lock detail')
    expect(html).not.toContain('the edit detail')
  })

  it('says nothing has happened when the page has no rows', () => {
    expect(render([])).toContain('Nothing has happened to this page yet.')
  })

  it('offers every action in the filter', () => {
    const html = render([row()])
    expect(html).toContain('Everything')
    expect(html).toContain('Moved to trash')
    expect(html).toContain('Shared')
  })
})
