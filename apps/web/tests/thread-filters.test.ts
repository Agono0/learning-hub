import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ThreadPanelView, type CommentThreadRow } from '@/components/pages/ThreadPanel'
import {
  filterCounts,
  filterRows,
  rememberedFilter,
  rememberPageFilter,
} from '@/lib/comment-threads'

const row = (over: Partial<CommentThreadRow>): CommentThreadRow => ({
  id: 't1',
  pageId: 'p1',
  blockId: 'b1',
  startOffset: 0,
  endOffset: 4,
  quote: 'text',
  resolvedAt: null,
  createdBy: 'me',
  comments: [
    {
      id: 'c1',
      body: 'first',
      authorId: 'me',
      createdAt: 1,
      editedAt: null,
      deletedAt: null,
      replyToId: null,
    },
  ],
  ...over,
})

const rows = [
  row({}),
  row({
    id: 't2',
    resolvedAt: 5,
    createdBy: 'other',
    comments: [
      {
        id: 'c2',
        body: 'done',
        authorId: 'other',
        createdAt: 2,
        editedAt: null,
        deletedAt: null,
        replyToId: null,
      },
    ],
  }),
  row({
    id: 't3',
    createdBy: 'other',
    comments: [
      {
        id: 'c3',
        body: 'theirs',
        authorId: 'other',
        createdAt: 3,
        editedAt: null,
        deletedAt: null,
        replyToId: null,
      },
    ],
  }),
]

describe('thread filters (PGS-313)', () => {
  it('shows open threads first, which is the default', () => {
    expect(rememberedFilter('page-a')).toBe('open')
    expect(filterRows(rows, 'open', 'me').map((r) => r.id)).toEqual(['t1', 't3'])
  })

  it('shows only resolved threads under Resolved', () => {
    expect(filterRows(rows, 'resolved', 'me').map((r) => r.id)).toEqual(['t2'])
  })

  it('shows threads the reader wrote under Mine', () => {
    expect(filterRows(rows, 'mine', 'me').map((r) => r.id)).toEqual(['t1'])
  })

  it('shows threads the reader was mentioned in under Mentions', () => {
    expect(filterRows(rows, 'mentions', 'me', ['t3']).map((r) => r.id)).toEqual(['t3'])
  })

  it('counts every filter before one is chosen', () => {
    expect(filterCounts(rows, 'me', ['t3'])).toEqual({
      open: 2,
      resolved: 1,
      mine: 1,
      mentions: 1,
    })
  })

  it('remembers the choice per page for the session', () => {
    rememberPageFilter('page-a', 'resolved')
    expect(rememberedFilter('page-a')).toBe('resolved')
    expect(rememberedFilter('page-b')).toBe('open')
    rememberPageFilter('page-a', 'open')
  })
})

describe('thread filter bar', () => {
  const render = (over: Record<string, unknown> = {}) =>
    renderToStaticMarkup(
      React.createElement(ThreadPanelView, {
        threads: rows,
        loading: false,
        error: null,
        busyId: null,
        drafts: {},
        onDraftChange: () => {},
        onReply: () => {},
        onResolve: () => {},
        onReopen: () => {},
        ...over,
      }),
    )

  it('renders the four filters with the chosen one pressed', () => {
    const html = render({ filter: 'resolved', counts: { open: 2, resolved: 1 } })
    expect(html).toContain('data-testid="thread-filter-open"')
    expect(html).toContain('data-testid="thread-filter-resolved"')
    expect(html).toContain('aria-pressed="true"')
    expect(html).toContain('Resolved')
  })

  it('states the count beside a filter when it can be counted', () => {
    const html = render({ counts: { open: 2 } })
    expect(html).toContain('>2<')
  })
})
