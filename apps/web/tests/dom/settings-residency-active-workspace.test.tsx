/**
 * `/settings/residency`: which workspace it describes, and how it recovers from a failed read.
 * This is item 2 of #2664, which was closed as completed after #2702 fixed only item 1; it is not
 * a new finding.
 *
 * Two defects, both on main before this change:
 * - The panel took `workspaces[0]`, so an account with several workspaces was shown the data
 *   region of the first one in the list, not of the workspace it is in.
 * - `failed` was never cleared. After a failed read, a workspace created from the error screen
 *   (or any retry) left the error on screen, and the error had no retry control.
 *
 * Render test against a stubbed transport; no browser run.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'

const apiGet = vi.hoisted(() => vi.fn())
vi.mock('@/lib/transport', () => ({ apiGet: (...args: unknown[]) => apiGet(...args) }))
vi.mock('@/components/WorkspaceRegionDialog', () => ({
  WorkspaceRegionDialog: ({ onCreated }: { onCreated: (w: { id: string }) => void }) => (
    <button type="button" onClick={() => onCreated({ id: 'ws-new' })}>
      dialog-create
    </button>
  ),
}))

import { ResidencyPanel } from '@/components/ResidencyPanel'
import { en as s4 } from '@learning-hub/core/i18n/catalogs/lanes/s4-s50'
import { en as vault } from '@learning-hub/core/i18n/catalogs/lanes/l5-security-vault'

const RETRY = s4['s4.failure.retry']
const NEW_WORKSPACE = vault['residency.create.open']

const regionFor = (code: string) => ({
  region: code,
  labelKey: 'residency.region.label',
  assigned: true,
  regions: [],
  choosable: [],
  pickerVisible: false,
  movePath: false,
})

const regionReads = () =>
  apiGet.mock.calls
    .map(([url]) => String(url))
    .filter((url) => url.startsWith('/api/workspace/region'))

const workspaceReads = () =>
  apiGet.mock.calls.map(([url]) => String(url)).filter((url) => url.startsWith('/api/workspaces'))
    .length

const state = { workspacesFail: false }

beforeEach(() => {
  window.localStorage.clear()
  state.workspacesFail = false
  apiGet.mockReset()
  apiGet.mockImplementation((url: string) => {
    if (url.startsWith('/api/workspaces')) {
      return state.workspacesFail
        ? Promise.reject(new Error('HTTP 500'))
        : Promise.resolve({ workspaces: [{ id: 'ws-first' }, { id: 'ws-second' }] })
    }
    if (url.includes('workspaceId=ws-second')) return Promise.resolve(regionFor('us'))
    if (url.includes('workspaceId=ws-new')) return Promise.resolve(regionFor('mena'))
    return Promise.resolve(regionFor('eu'))
  })
})
afterEach(cleanup)

describe('/settings/residency', () => {
  it('describes the remembered workspace, not the first one in the list', async () => {
    window.localStorage.setItem('databases-active-workspace', 'ws-second')
    render(<ResidencyPanel locale="en" />)

    expect(await screen.findByText('(us)')).toBeTruthy()
    expect(regionReads().some((u) => u.includes('workspaceId=ws-first'))).toBe(false)
    expect(regionReads().some((u) => u.includes('workspaceId=ws-second'))).toBe(true)
  })

  it('falls back to the first visible workspace when none is remembered', async () => {
    render(<ResidencyPanel locale="en" />)

    expect(await screen.findByText('(eu)')).toBeTruthy()
    expect(regionReads().some((u) => u.includes('workspaceId=ws-first'))).toBe(true)
  })

  it('offers a retry on the error state, and the retry clears the error', async () => {
    state.workspacesFail = true
    render(<ResidencyPanel locale="en" />)
    expect(await screen.findByText(RETRY)).toBeTruthy()
    expect(workspaceReads()).toBe(1)

    state.workspacesFail = false
    fireEvent.click(screen.getByText(RETRY))

    expect(await screen.findByText('(eu)')).toBeTruthy()
    expect(screen.queryByText(RETRY)).toBeNull()
    // The retry counter is the effect's trigger, and it still is: the workspace read runs again.
    expect(workspaceReads()).toBe(2)
  })

  it('a workspace created from the error screen replaces the error with its region', async () => {
    state.workspacesFail = true
    render(<ResidencyPanel locale="en" />)
    await screen.findByText(RETRY)

    fireEvent.click(screen.getByText(NEW_WORKSPACE))
    fireEvent.click(screen.getByText('dialog-create'))

    expect(await screen.findByText('(mena)')).toBeTruthy()
    expect(screen.queryByText(RETRY)).toBeNull()
  })
})
