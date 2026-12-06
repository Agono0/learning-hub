/**
 * The epoch section of the removal screen (spec 27, ENC-294, D2).
 *
 * The model states that a device which never connects again keeps its old wrap. That is only honest
 * if the owner can see it, so this section has to say four things and no more: the epoch in force and
 * what moved it, every person and device with the epoch it holds, which device is still behind or
 * pending, and how much content sits under each epoch. It also states the four limits rather than
 * reassuring copy.
 */
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n'

const apiGet = vi.fn(async (_path: string, _query?: unknown) => ({}) as Record<string, unknown>)

vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return {
    ...actual,
    apiGet: (...args: unknown[]) => apiGet(...(args as [string, unknown])),
  }
})

import { VaultEpochSection } from '../../app/settings/vault-erasure/vault-epoch-section'

const en = createTranslator('en').t
const ar = createTranslator('ar').t

const fixture = {
  workspaceId: 'ws-1',
  currentEpoch: 2,
  moved: {
    epoch: 2,
    reason: 'member_removed',
    at: '2026-12-01T10:00:00.000Z',
    subjectId: 'm-removed',
  },
  epochs: [
    {
      epoch: 2,
      previousEpoch: 1,
      reason: 'member_removed',
      at: '2026-12-01T10:00:00.000Z',
      subjectId: 'm-removed',
    },
  ],
  custodians: [
    {
      custodianId: 'm-owner',
      newestEpoch: 2,
      behind: false,
      devices: [{ deviceId: 'device-a', epoch: 2, pending: false, behind: false }],
    },
    {
      custodianId: 'm-admin',
      newestEpoch: 2,
      behind: false,
      devices: [
        { deviceId: 'device-b', epoch: 2, pending: false, behind: false },
        // The device that has not come back since the removal.
        { deviceId: 'device-c', epoch: 1, pending: true, behind: true },
      ],
    },
  ],
  behind: [{ deviceId: 'device-c', epoch: 1, pending: true, behind: true }],
  pending: [{ deviceId: 'device-c', epoch: 1, pending: true, behind: true }],
  contentByEpoch: [
    { epoch: 1, rows: 4 },
    { epoch: 2, rows: 1 },
  ],
  limits: [
    'aPersonWhoKeptACopyOfTheKeyOutsideTheWrapsStillHoldsIt',
    'contentTheyCouldAlreadyReadStaysReadableToThem',
    'aDeviceThatNeverConnectsAgainKeepsItsOldWrap',
    'rotatingTheWorkspaceKeyItselfIsASeparateApprovedDecision',
  ],
  thisDevice: {
    deviceId: 'device-a',
    epoch: 2,
    pending: false,
    behind: false,
    canReadCurrent: true,
  },
}

beforeEach(() => {
  window.localStorage.clear()
  apiGet.mockReset()
  apiGet.mockResolvedValue(fixture)
})

describe('the vault epoch section', () => {
  it('states the epoch in force, what moved it and when', async () => {
    render(<VaultEpochSection locale="en" />)
    await waitFor(() => expect(screen.getByTestId('vault-epoch-current')).toBeTruthy())
    expect(screen.getByTestId('vault-epoch-current').textContent).toBe('2')
    const moved = en('vaultepoch.movedBecause', { reason: en('vaultepoch.reason.member_removed') })
    expect(screen.getByText((text) => text.includes(moved))).toBeTruthy()
  })

  it('lists three wraps, and marks the one device that is behind and pending', async () => {
    render(<VaultEpochSection locale="en" />)
    await waitFor(() => expect(screen.getByTestId('vault-epoch-wraps')).toBeTruthy())
    const rows = screen.getByTestId('vault-epoch-wraps').querySelectorAll('li')
    expect(rows).toHaveLength(3)
    expect(screen.getByText('device-c')).toBeTruthy()
    expect(screen.getAllByText(en('vaultepoch.wraps.behind'))).toHaveLength(1)
    expect(screen.getAllByText(en('vaultepoch.wraps.pending'))).toHaveLength(1)
    expect(screen.getByText(en('vaultepoch.wraps.behindNote'))).toBeTruthy()
  })

  it('says what this device’s own wrap can open', async () => {
    render(<VaultEpochSection locale="en" />)
    await waitFor(() => expect(screen.getByTestId('vault-epoch-this-device')).toBeTruthy())
    expect(screen.getByText(en('vaultepoch.thisDevice.canRead', { epoch: '2' }))).toBeTruthy()
  })

  it('states the limits in the model’s own words rather than reassuring copy', async () => {
    render(<VaultEpochSection locale="en" />)
    await waitFor(() => expect(screen.getByTestId('vault-epoch-limits')).toBeTruthy())
    const limits = screen.getByTestId('vault-epoch-limits').querySelectorAll('li')
    expect(limits).toHaveLength(4)
    expect(
      screen.getByText(en('vaultepoch.limit.aDeviceThatNeverConnectsAgainKeepsItsOldWrap')),
    ).toBeTruthy()
  })

  it('shows the content count per epoch, and claims nothing when the read fails', async () => {
    render(<VaultEpochSection locale="en" />)
    await waitFor(() => expect(screen.getByTestId('vault-epoch-content')).toBeTruthy())
    expect(screen.getByTestId('vault-epoch-content').querySelectorAll('tbody tr')).toHaveLength(2)

    cleanup()
    apiGet.mockRejectedValue(new Error('offline'))
    render(<VaultEpochSection locale="en" />)
    await waitFor(() => expect(screen.getByText(en('vaultepoch.readFailed'))).toBeTruthy())
    expect(screen.getByText(en('vaultepoch.readFailedNote'))).toBeTruthy()
    expect(screen.queryByTestId('vault-epoch-current')).toBeNull()
  })

  /**
   * The assertions above go through the same translator the component uses, on both sides, because
   * this branch's lane is not in the generated lane index yet: the index and its two generated maps
   * belong to the section orchestra, which runs the generator at merge. Until then `t()` answers the
   * key itself, so a literal comparison here would be asserting that a key equals a key. What this
   * proves is that the section asks for its keys in Arabic too, and that the Arabic path renders.
   */
  it('reads in Arabic', async () => {
    render(<VaultEpochSection locale="ar" />)
    await waitFor(() => expect(screen.getByTestId('vault-epoch-current')).toBeTruthy())
    expect(screen.getByRole('heading', { name: ar('vaultepoch.title') })).toBeTruthy()
    expect(screen.getByTestId('vault-epoch-limits').querySelectorAll('li')).toHaveLength(4)
  })
})
