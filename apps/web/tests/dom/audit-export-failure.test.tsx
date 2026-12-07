/**
 * An audit export that never arrived is not an export that happened (#2854).
 *
 * Both buttons called `void apiDownload(...)`, so a failed download left the rejection unhandled:
 * no file, no sentence, the page exactly as it was. The person clicks Export, gets nothing, and has
 * no way to tell a blocked download from a slow one. The handler now catches the rejection and says
 * the file did not download.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'

import { WorkspaceAuditStudio } from '@/components/WorkspaceAuditStudio'

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const path = String(input)
      if (path.includes('/export')) return json({ error: 'boom' }, 500)
      if (path.includes('/api/admin/workspaces')) {
        return json({ workspaces: [{ id: 'w1', name: 'Workspace one', slug: 'w1' }] })
      }
      if (path.includes('/api/admin/members')) {
        return json({ members: [{ id: 'm1', role: 'owner', displayName: 'Owner' }] })
      }
      if (path.includes('/api/admin/audit/summary')) {
        return json({
          retentionDays: 90,
          lastVerify: null,
          denials: { count: 0, capabilities: [], latestAt: null },
        })
      }
      if (path.includes('/api/admin/audit/filters')) return json({ filters: [] })
      if (path.includes('/api/admin/audit')) {
        return json({
          rows: [],
          nextCursor: null,
          empty: null,
          clamped: false,
          truncated: false,
          canReadAll: true,
          range: { from: '2026-01-01', to: '2026-12-07' },
        })
      }
      return json({})
    }),
  )
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('WorkspaceAuditStudio exports', () => {
  it('says the file did not download instead of staying silent', async () => {
    render(<WorkspaceAuditStudio />)
    const csv = await screen.findByRole('button', { name: /export csv/i })
    fireEvent.click(csv)
    expect(await screen.findByText(/did not download/i)).toBeTruthy()
  })
})
