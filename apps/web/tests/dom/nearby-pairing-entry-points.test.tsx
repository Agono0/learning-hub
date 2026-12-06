/**
 * The pairing sheet does not offer entering a code until there is a route for joining a hosted
 * session. Showing a code is the supported flow; the dead guest-entry affordance must stay absent.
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
      return {}
    }),
  }
})

import { NearbyPanel } from '../../src/components/NearbyPanel'

afterEach(cleanup)

describe('pairing entry points', () => {
  it('offers only the supported show-code flow', async () => {
    const user = userEvent.setup()
    render(<NearbyPanel />)

    await user.click(screen.getByRole('button', { name: new RegExp(t('nearby.pair.open'), 'i') }))
    expect(screen.getByText(t('nearby.pair.choose'))).toBeTruthy()
    expect(
      screen.queryByRole('button', { name: new RegExp(t('nearby.pair.enter'), 'i') }),
    ).toBeNull()

    await user.click(screen.getByRole('button', { name: new RegExp(t('nearby.pair.show'), 'i') }))
    await waitFor(() => expect(screen.getByText(t('nearby.pair.show.title'))).toBeTruthy())
    expect(screen.getByText('482913')).toBeTruthy()
    expect(
      screen.queryByRole('button', { name: new RegExp(t('nearby.pair.enter'), 'i') }),
    ).toBeNull()
  })
})
