/**
 * Switching workspaces on /access. Two quick presses must not leave the older workspace's detail
 * under the newer row: every load carries a ticket, and a response whose ticket is stale is dropped.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { en as l9 } from '@learning-hub/core/i18n/catalogs/lanes/l9-courses-social'
import { en as l11 } from '@learning-hub/core/i18n/catalogs/lanes/l11-access-notice'
import { en as l3 } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings'
import { en as s4 } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers'

/** The words these fixture rows and items carry, as the catalogs spell them. */
const ACTIVE = l9['l9.life.state.active']
const OWNER = l11['l11.access.role.owner']
const SECOND_WORKSPACE = l3['updates.channel.beta']
const NO_ITEM = s4['s4.el.inspect.none']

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
  state: ACTIVE,
  membership: ACTIVE,
  role: OWNER,
  guest: false,
  suspended: false,
  archived: false,
  reachableCount: 1,
})

const payload = (workspaceId: string | null, item: string) => ({
  ok: true,
  rows: [row('w1', 'Alpha'), row('w2', SECOND_WORKSPACE)],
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
    pending[0].resolve(payload(null, NO_ITEM))

    fireEvent.click(await waitFor(() => rowButton(SECOND_WORKSPACE)))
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
    pending[1].resolve(payload(null, NO_ITEM))
    expect(await screen.findByText('Alpha')).toBeTruthy()
    expect(screen.queryByTestId('access-overview-failed')).toBeNull()
  })
})
