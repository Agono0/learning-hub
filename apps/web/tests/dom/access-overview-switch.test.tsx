/**
 * Switching workspaces on /access. Two quick presses must not leave the older workspace's detail
 * under the newer row: every load carries a ticket, and a response whose ticket is stale is dropped.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'

vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams('') }))

interface Pending {
  resolve: (body: unknown) => void
  reject: (error: unknown) => void
}
const pending: Pending[] = []
vi.mock('@/lib/transport', () => ({
  apiGet: vi.fn(
    () =>
      new Promise((resolve, reject) => {
        pending.push({ resolve, reject })
      }),
  ),
}))

import { AccessOverview } from '../../src/components/AccessOverview'

const row = (workspaceId: string, name: string) => ({
  workspaceId,
  name,
  kind: 'workspace' as const,
  state: 'active' as const,
  membership: 'active' as const,
  role: 'owner' as const,
  guest: false,
  suspended: false,
  archived: false,
  reachableCount: 1,
})

const payload = (workspaceId: string | null, item: string) => ({
  ok: true,
  rows: [row('w1', 'Alpha'), row('w2', 'Beta')],
  limitKeys: [],
  detail: workspaceId
    ? {
        workspaceId,
        powers: { held: [], missing: [], ownerExclusive: [], readOnly: false },
        list: {
          groups: [
            {
              folderId: null,
              folderTitle: null,
              items: [
                {
                  pageId: item,
                  title: item,
                  folderId: null,
                  role: null,
                  manageable: false,
                  linkOnly: false,
                },
              ],
            },
          ],
          matched: 1,
          truncated: false,
          cap: 200,
          manageOnly: false,
        },
      }
    : null,
})

function rowButton(name: string) {
  const heading = screen.getByText(name)
  const article = heading.closest('article')
  if (!article) throw new Error(`no row for ${name}`)
  return within(article).getByRole('button')
}

afterEach(cleanup)

describe('workspace switching', () => {
  it('shows a busy state and keeps the panel of the latest request only', async () => {
    render(<AccessOverview />)
    expect(pending).toHaveLength(1)
    pending[0].resolve(payload(null, 'none'))

    fireEvent.click(await waitFor(() => rowButton('Beta')))
    fireEvent.click(rowButton('Alpha'))
    expect(pending).toHaveLength(3)
    expect(screen.getByTestId('access-overview-busy')).toBeTruthy()

    // The newest request answers first, the older one second: the older one must not win.
    pending[2].resolve(payload('w1', 'item-alpha'))
    expect(await screen.findByText('item-alpha')).toBeTruthy()

    pending[1].resolve(payload('w2', 'item-beta'))
    await waitFor(() => expect(screen.queryByTestId('access-overview-busy')).toBeNull())
    expect(screen.getByText('item-alpha')).toBeTruthy()
    expect(screen.queryByText('item-beta')).toBeNull()
  })
})

describe('a failed load', () => {
  it('offers a retry that loads the same view again', async () => {
    render(<AccessOverview />)
    pending[0].reject({})
    const failed = await screen.findByTestId('access-overview-failed')
    fireEvent.click(within(failed).getByRole('button'))
    expect(pending).toHaveLength(2)
    pending[1].resolve(payload(null, 'none'))
    expect(await screen.findByText('Alpha')).toBeTruthy()
    expect(screen.queryByTestId('access-overview-failed')).toBeNull()
  })
})
