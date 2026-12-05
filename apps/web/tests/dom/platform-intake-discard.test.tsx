/**
 * The inbox discard flow's confirmation (spec 25, PLAT-553).
 *
 * Discarding an unfinished import throws away the rest of it, and the button used to post that
 * straight from the click: one press, no question, nothing to undo. It now opens the app's one
 * confirmation surface, and this test holds the three states that matter - the click opens the
 * dialog and posts nothing, Cancel posts nothing, and Confirm posts the discard for that batch.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'

const { sends } = vi.hoisted(() => ({
  sends: [] as { url: string; method: string; body: unknown }[],
}))

vi.mock('@/lib/transport', () => ({
  apiGet: (url: string) => {
    if (url === '/api/platform/intake') {
      return Promise.resolve({
        events: [],
        totals: [],
        unfinishedImport: {
          batchId: 'batch-7',
          startedAt: '2026-12-03T05:00:00.000Z',
          total: 5,
          pending: 2,
        },
      })
    }
    return Promise.resolve({})
  },
  apiSend: (url: string, method: string, body: unknown) => {
    sends.push({ url, method, body })
    return Promise.resolve({})
  },
  HubApiError: class extends Error {},
}))

import { PlatformIntakePanel } from '../../src/components/PlatformIntakePanel'

async function openDiscard() {
  render(<PlatformIntakePanel locale="en" />)
  const trigger = await screen.findByRole('button', { name: 'Discard the rest' })
  fireEvent.click(trigger)
  return screen.findByRole('alertdialog')
}

describe('PlatformIntakePanel > discarding an unfinished import', () => {
  afterEach(() => {
    cleanup()
    sends.length = 0
  })

  it('asks before discarding, and posts nothing on the click that opens the question', async () => {
    const dialog = await openDiscard()
    expect(within(dialog).getByText('Discard the rest of this import?')).toBeTruthy()
    expect(within(dialog).getByText(/2 of 5 files are still waiting/)).toBeTruthy()
    expect(sends).toEqual([])
  })

  it('posts nothing when the question is cancelled', async () => {
    const dialog = await openDiscard()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
    expect(sends).toEqual([])
  })

  it('posts the discard for that batch once the question is answered yes', async () => {
    const dialog = await openDiscard()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Discard the rest' }))
    await waitFor(() => expect(sends).toHaveLength(1))
    expect(sends[0]).toEqual({
      url: '/api/platform/intake',
      method: 'POST',
      body: { action: 'discard', batchId: 'batch-7' },
    })
  })
})
