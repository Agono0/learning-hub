import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { Page } from '@learning-hub/core/pages/types'
import {
  PAGE_ARCHIVE_KEY,
  activePageList,
  archivedPageList,
  pageArchive,
  setPageArchived,
} from '@learning-hub/core/pages/archive'
import { availablePageActions } from '@learning-hub/core/pages/designer-menu'
import { ArchivedPageList, archiveDay } from '@/components/pages/designer/ArchivedPageList'
import { formatDay } from '@learning-hub/core/blocks/date'

const render = (element: React.ReactElement) => renderToStaticMarkup(element)

function page(id: string, title: string, extra: Partial<Page> = {}): Page {
  return {
    id,
    workspaceId: 'w',
    parentId: null,
    kind: 'doc',
    title,
    icon: null,
    cover: null,
    properties: {},
    position: 'm',
    locked: false,
    width: null,
    createdAt: 1,
    updatedAt: 1,
    deletedAt: null,
    deletedRootId: null,
    ...extra,
  }
}

function archived(id: string, title: string, archivedAt: number, extra: Partial<Page> = {}): Page {
  return page(id, title, {
    properties: { [PAGE_ARCHIVE_KEY]: { archived: true, archivedAt, position: 'm' } },
    ...extra,
  })
}

describe('archiving a page', () => {
  it('keeps the page, its title and its place, and only records the archive', () => {
    const before = page('a', 'Week one')
    const after = setPageArchived(new Map([[before.id, before]]), 'a', 'w', true, 5_000)
    expect(after.title).toBe('Week one')
    expect(after.position).toBe(before.position)
    // Archiving is not a delete: the row is still live.
    expect(after.deletedAt).toBeNull()
    expect(pageArchive(after)).toEqual({ archived: true, archivedAt: 5_000, position: 'm' })
  })

  it('refuses a locked page rather than hiding it', () => {
    const locked = page('a', 'Week one', { locked: true })
    expect(() => setPageArchived(new Map([['a', locked]]), 'a', 'w', true)).toThrow()
  })

  it('restoring puts the page back where it was', () => {
    const before = page('a', 'Week one')
    const pages = new Map([[before.id, before]])
    const gone = setPageArchived(pages, 'a', 'w', true, 5_000)
    const back = setPageArchived(new Map([[gone.id, gone]]), 'a', 'w', false, 6_000)
    expect(pageArchive(back)?.archived).toBe(false)
    expect(back.position).toBe(before.position)
  })

  it('splits the workspace into the tree and the archived list, with no page in both', () => {
    const pages = [
      page('a', 'Live'),
      archived('b', 'Old', 1_000),
      page('c', 'Gone', { deletedAt: 9 }),
    ]
    expect(activePageList(pages).map((p) => p.id)).toEqual(['a'])
    expect(archivedPageList(pages).map((p) => p.id)).toEqual(['b'])
  })

  it('lists the newest archive first and searches by name', () => {
    const pages = [archived('old', 'Week one', 1_000), archived('new', 'Week two', 9_000)]
    expect(archivedPageList(pages).map((p) => p.id)).toEqual(['new', 'old'])
    expect(archivedPageList(pages, 'one').map((p) => p.id)).toEqual(['old'])
    expect(archivedPageList(pages, 'nothing here')).toEqual([])
  })
})

describe('the menu offers archive only where it is wired', () => {
  it('includes archive when the page workspace supplies it', () => {
    expect(
      availablePageActions({ rename: true, archive: true, export: true, delete: true }),
    ).toEqual(['rename', 'archive', 'export', 'delete'])
  })

  it('leaves archive out when it is not wired, rather than offering it greyed', () => {
    expect(availablePageActions({ rename: true, delete: true })).not.toContain('archive')
  })
})

describe('archived page list', () => {
  it('offers restore on a live page and keeps it off a locked one', () => {
    const html = render(
      React.createElement(ArchivedPageList, {
        pages: [
          archived('a', 'Week one', 1_000),
          archived('b', 'Locked week', 2_000, { locked: true }),
        ],
        onOpen: () => undefined,
        onRestore: async () => undefined,
      }),
    )
    expect(html).toContain('Week one')
    expect(html).toContain('Locked week')
    // Two rows, one restore: the locked page cannot be brought back.
    expect(html.match(/Restore/g) ?? []).toHaveLength(1)
  })

  it('dates a row the way the page header does, not with its own formatter', () => {
    // One archived moment, read as a calendar day and formatted by the app's own day formatter.
    const archivedAt = new Date(2025, 11, 2, 10, 30).getTime()
    expect(archiveDay(archivedAt)).toBe('2025-12-02')
    const html = render(
      React.createElement(ArchivedPageList, {
        pages: [archived('a', 'Week one', archivedAt)],
        onOpen: () => undefined,
        onRestore: async () => undefined,
      }),
    )
    // The stored setting is English in this render, so the row reads the way the header would.
    expect(html).toContain(formatDay('2025-12-02', 'en')!)
    // The numeric form the component used to print on its own is gone.
    expect(html).not.toContain('2025/12/02')
    // And the same day in Arabic, through the same formatter the header uses.
    expect(formatDay('2025-12-02', 'ar')).toBe('2 ديسمبر 2025')
  })

  it('says the list is empty instead of drawing nothing', () => {
    const html = render(
      React.createElement(ArchivedPageList, {
        pages: [],
        onOpen: () => undefined,
        onRestore: async () => undefined,
      }),
    )
    // The list says so rather than drawing an empty box; the sidebar only shows it when pages exist.
    expect(html).toContain('No archived pages match.')
  })
})
