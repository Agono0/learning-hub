/**
 * The databases pager steps back by the page it started at (#2563).
 *
 * Previous used `setOffset(Math.max(0, offset - 100))` - a module constant - while Next used the
 * server's `nextOffset`. On a page shorter than a hundred rows (the last page, or a window the
 * server served shorter than asked for) stepping back by a hundred skipped every row in between.
 * The cards surface had the same defect and now pages through `components/cards/pager.ts`; this
 * test drives the databases surface and asserts the offset each step asks the server for.
 *
 * The view panels are stubbed: the pager is the workspace's own `<nav>`, and the panels only bring
 * their own loading. `queryDatabaseDraft` records every window the surface requests.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createDatabase } from '@learning-hub/core/databases/index'
import type { QueryResult } from '@learning-hub/core/databases/index'

const db = createDatabase({
  id: '00000000000000000000000001',
  workspaceId: '00000000000000000000000002',
  pageId: '00000000000000000000000003',
  title: 'Projects',
  titlePropertyId: '00000000000000000000000004',
  viewId: '00000000000000000000000005',
})

/** Every offset the surface asked the server for, in order. */
const asked = vi.hoisted(() => [] as number[])

vi.mock('@/components/databases/DatabaseBulkActions', () => ({
  DatabaseBulkActions: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
}))

vi.mock('@/components/databases/DatabaseCalendar', () => ({
  DatabaseCalendar: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
}))

vi.mock('@/components/databases/DatabaseChart', () => ({
  DatabaseChart: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
}))

vi.mock('@/components/databases/DatabaseFeed', () => ({
  DatabaseFeed: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
}))

vi.mock('@/components/databases/DatabaseForm', () => ({
  DatabaseForm: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
}))

vi.mock('@/components/databases/DatabaseGallery', () => ({
  DatabaseGallery: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
}))

vi.mock('@/components/databases/DatabaseImportNew', () => ({
  DatabaseImportNew: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
}))

vi.mock('@/components/databases/DatabaseLockControl', () => ({
  DatabaseLockControl: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
}))

vi.mock('@/components/databases/DatabaseMergePanel', () => ({
  DatabaseMergePanel: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
}))

vi.mock('@/components/databases/DatabasePropertyConvert', () => ({
  DatabasePropertyConvert: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
}))

vi.mock('@/components/databases/DatabaseTable', () => ({
  DatabaseTable: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
}))

vi.mock('@/components/databases/DatabaseTimeline', () => ({
  DatabaseTimeline: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
}))

vi.mock('@/components/databases/DatabaseTransfer', () => ({
  DatabaseTransfer: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
}))

vi.mock('@/components/databases/DatabaseTrash', () => ({
  DatabaseTrash: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
}))

vi.mock('@/components/databases/DatabaseViewSettings', () => ({
  DatabaseViewSettings: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
}))

vi.mock('@/components/databases/PropertyTypeOptions', () => ({
  PropertyTypeOptions: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
}))

/** A window of `count` rows starting at `offset`, with the server's own next offset. */
function pageOf(offset: number, count: number, total: number): QueryResult {
  return {
    rows: Array.from({ length: count }, (_, i) => ({
      id: `row-${offset + i}`,
      cells: {},
    })) as unknown as QueryResult['rows'],
    groups: [],
    total,
    nextOffset: offset + count < total ? offset + count : null,
  }
}

vi.mock('@/lib/transport', () => ({
  apiGet: vi.fn(async (url: string) =>
    url.includes('workspaces')
      ? { workspaces: [{ id: 'w1', name: 'Work' }] }
      : { mappings: [], rows: [], total: 0, nextOffset: null },
  ),
  apiSend: vi.fn(async () => ({})),
}))

vi.mock('@/lib/databases-api', async (orig) => ({
  ...(await orig<object>()),
  databaseRequest: vi.fn(async (path: string) =>
    path === 'databases' ? { databases: [{ id: db.id, title: 'Projects' }] } : { database: db },
  ),
  queryDatabaseDraft: vi.fn(
    async (
      _id: string,
      _scope: string,
      _view: string,
      _config: unknown,
      options: { offset?: number },
    ) => {
      const offset = options.offset ?? 0
      asked.push(offset)
      // Two pages: a full hundred, then the thirty-seven that are left.
      return offset === 0 ? pageOf(0, 100, 137) : pageOf(offset, 37, 137)
    },
  ),
}))

vi.mock('@/components/ui/use-confirm', () => ({
  useConfirm: () => ({ ask: async () => true, confirmDialog: null }),
}))

import { DatabaseWorkspace } from '../../src/components/databases/DatabaseWorkspace'

beforeEach(() => {
  asked.length = 0
  window.localStorage.setItem('language.locale', 'en')
})

afterEach(cleanup)

describe('databases pager', () => {
  it('steps back to the offset the short page started at, not to offset minus a hundred', async () => {
    render(<DatabaseWorkspace />)

    // First page: offset 0, a hundred rows served.
    await waitFor(() => expect(asked).toContain(0))

    fireEvent.click(await screen.findByRole('button', { name: 'Next rows' }))
    // Second page: offset 100, only thirty-seven rows served (the rest of the 137).
    await waitFor(() => expect(asked).toContain(100))

    fireEvent.click(screen.getByRole('button', { name: 'Previous rows' }))

    // 100 - 37 = 63, the offset that page started at. The old line asked for 0 and skipped 63..99.
    await waitFor(() => expect(asked).toContain(63))
  })
})
