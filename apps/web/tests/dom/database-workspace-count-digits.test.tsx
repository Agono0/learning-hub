/**
 * The selection count line under a database view writes its digits from the stored numerals
 * preference: Latin by default in Arabic, Arabic-Indic only under `arab`.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { createDatabase } from '@learning-hub/core/databases/index'
import { stripIsolates } from '@learning-hub/core/i18n/isolate'

const db = createDatabase({
  id: '00000000000000000000000001',
  workspaceId: '00000000000000000000000002',
  pageId: '00000000000000000000000003',
  title: 'Projects',
  titlePropertyId: '00000000000000000000000004',
  viewId: '00000000000000000000000005',
})

vi.mock('@/lib/transport', () => ({
  apiGet: vi.fn(async () => ({ workspaces: [{ id: 'w1', name: 'Work' }] })),
  apiSend: vi.fn(async () => ({})),
}))
vi.mock('@/lib/databases-api', async (orig) => ({
  ...(await orig<object>()),
  databaseRequest: vi.fn(async (path: string) =>
    path === 'databases' ? { databases: [{ id: db.id, title: 'Projects' }] } : { database: db },
  ),
  queryDatabaseDraft: vi.fn(async () => ({ rows: [], groups: [], total: 0, nextOffset: null })),
}))
vi.mock('@/components/ui/use-confirm', () => ({
  useConfirm: () => ({ ask: async () => true, confirmDialog: null }),
}))

import { DatabaseWorkspace } from '../../src/components/databases/DatabaseWorkspace'

const prefs = new Map<string, string>()

describe('database selection count digits', () => {
  beforeEach(() => {
    prefs.clear()
    prefs.set('language.locale', JSON.stringify('ar'))
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation((k) => prefs.get(k) ?? null)
  })
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  async function countLine() {
    render(<DatabaseWorkspace />)
    const nodes = await screen.findAllByRole('status')
    // The count line is the status node that says how many rows are selected ("محدد").
    // The count is bidi-isolated in Arabic (LAN-003); the marks are invisible, so the line is read
    // through stripIsolates, as tests/dashboard-ar-i18n.test.ts does.
    return (
      nodes.map((n) => stripIsolates(n.textContent ?? '')).find((x) => x.includes('محدد')) ?? ''
    )
  }

  it('shows Latin digits by default', async () => {
    const text = await countLine()
    expect(text).toMatch(/^0 /)
    expect(text).not.toMatch(/[٠-٩]/)
  })

  it('shows Arabic-Indic digits under the arab preference', async () => {
    prefs.set('language.numerals', JSON.stringify('arab'))
    const text = await countLine()
    expect(text).toMatch(/^٠ /)
    expect(text).not.toMatch(/[0-9]/)
  })
})
