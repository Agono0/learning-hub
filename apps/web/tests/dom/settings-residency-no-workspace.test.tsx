/**
 * `/settings/residency` with no workspace on the device.
 *
 * The page reads the workspace list, then reads the region for the first workspace. With no
 * workspace the second read never runs, `body` stays null and `failed` stays false, so the page
 * rendered its loading skeleton for as long as it was open. A reader cannot tell that from a slow
 * request, and nothing on the page says what to do about it.
 *
 * What this proves: an empty workspace list produces a stated empty state rather than a skeleton,
 * and the region request is not made at all. What it does not prove: styling.
 */
import React from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

const apiGet = vi.hoisted(() => vi.fn())
vi.mock('@/lib/transport', () => ({ apiGet: (...args: unknown[]) => apiGet(...args) }))

import { ResidencyPanel } from '@/components/ResidencyPanel'

describe('/settings/residency with no workspace', () => {
  it('says there is no workspace instead of loading forever', async () => {
    apiGet.mockImplementation((url: string) =>
      url.startsWith('/api/workspaces')
        ? Promise.resolve({ workspaces: [] })
        : Promise.reject(new Error(`unexpected read ${url}`)),
    )
    render(<ResidencyPanel locale="en" />)

    expect(await screen.findByText('No workspace on this device yet')).toBeTruthy()
    expect(screen.getByText(/Data residency is chosen when a workspace is created/)).toBeTruthy()
    const regionReads = apiGet.mock.calls.filter(([url]) =>
      String(url).startsWith('/api/workspace/region'),
    )
    expect(regionReads.length).toBe(0)
  })
})
