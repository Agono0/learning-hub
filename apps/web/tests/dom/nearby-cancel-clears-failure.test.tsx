/**
 * Leaving a pairing attempt drops the failure it collected (#2887).
 *
 * The failure card and the streak behind it cleared on one path only, a successful confirm. A
 * person who closed the sheet after two wrong codes therefore met the same card again on the next
 * attempt, and the next failure was counted as the third in a row, which is where the help article
 * appears. Closing the sheet is how a person leaves an attempt, so it clears both.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createTranslator } from '@learning-hub/core'

const t = createTranslator('en').t

const session = {
  sessionId: 'session-1',
  code: '482913',
  expiresAt: Date.now() + 120_000,
  attemptsRemaining: 5,
  peerDeviceId: null,
  peerName: null,
}

vi.mock('next/link', () => ({
  default: ({ href, children }: { href: string; children?: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))

vi.mock('@/motion', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/motion')>()
  return {
    ...actual,
    MotionSurface: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
  }
})

// The real module is kept: the panel reaches it for `isTauri` and friends, and a mock that replaces
// it whole leaves those imports undefined. Only the two calls are stubbed.
vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  return {
    ...actual,
    apiGet: vi.fn(async () => ({
      session: null,
      sessions: [],
      activeSessions: [],
      peers: [],
      conflicts: [],
      matches: [],
      records: [],
      hosting: [],
      local: { totals: { tables: 0, rows: 0 } },
    })),
    apiSend: vi.fn(async (_path: string, _method: string, body: { action?: string }) => {
      if (body?.action === 'start') return { session }
      if (body?.action === 'confirm') {
        // The route answers a wrong code with the named failure and the session it kept.
        throw new HubApiError(422, 'the code did not match', {
          reason: 'mismatch',
          session: { ...session, attemptsRemaining: 4 },
        })
      }
      return {}
    }),
  }
})

import { HubApiError } from '../../src/lib/transport'
import { NearbyPanel } from '../../src/components/NearbyPanel'

/** The card the failure paints, and the line only a third failure in a row reaches. */
const card = () =>
  screen.queryAllByText((content) => content.includes(t('pairing.failed.mismatch')))
const helpLine = () => screen.queryAllByText((content) => content.includes(t('pairing.failed.help')))

async function openEnterSheet(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: new RegExp(t('nearby.pair.open'), 'i') }))
  // The confirm sheet is reached from the code this device is hosting, so it always has a session.
  await user.click(screen.getByRole('button', { name: new RegExp(t('nearby.pair.show'), 'i') }))
  await waitFor(() => expect(screen.getByText(t('nearby.pair.show.title'))).toBeTruthy())
  await user.click(screen.getByRole('button', { name: new RegExp(t('nearby.pair.enter'), 'i') }))
  // The fields keep what was typed, so a second attempt fills only what is empty.
  const fill = async (label: string, value: string) => {
    const input = screen.getByLabelText(label) as HTMLInputElement
    if (input.value === '') await user.type(input, value)
  }
  await fill(t('nearby.pair.enter.code'), 'ABCD1234')
  await fill(t('nearby.pair.enter.name'), 'Peer')
  await fill(t('nearby.pair.enter.deviceId'), 'dev-1')
}

async function submitWrongCode(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: t('nearby.pair.enter.action') }))
  await waitFor(() => expect(card().length).toBeGreaterThan(0))
}

afterEach(cleanup)

describe('leaving a pairing attempt', () => {
  it('starts the next attempt with no failure card and a zero streak', async () => {
    const user = userEvent.setup()
    render(<NearbyPanel />)

    await openEnterSheet(user)
    await submitWrongCode(user)
    await submitWrongCode(user)
    // Two failures: the card is up, the help article is not.
    expect(card().length).toBeGreaterThan(0)
    expect(helpLine()).toHaveLength(0)

    // Closing the sheet is how a person leaves the attempt.
    await user.click(screen.getByLabelText(t('nearby.pair.cancel')))
    await waitFor(() => expect(screen.queryByLabelText(t('nearby.pair.enter.code'))).toBeNull())

    await openEnterSheet(user)
    // The next attempt opens clean, and its first failure is counted as a first.
    expect(card()).toHaveLength(0)
    expect(helpLine()).toHaveLength(0)
    await submitWrongCode(user)
    expect(helpLine()).toHaveLength(0)
  })
})
