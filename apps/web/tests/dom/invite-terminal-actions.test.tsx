/**
 * The three terminal invite states (expired, revoked, accepted) each render one primary action, and
 * that action is wired. Before this test they rendered a `Button` with no `onClick`: on an expired or
 * revoked link the only control on the page did nothing, and an accepted invite left the reader on a
 * card with a dead button.
 */
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'

const push = vi.fn()
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }))

const apiGet = vi.fn(async (_path: string) => ({}) as Record<string, unknown>)

vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return {
    ...actual,
    apiGet: (...args: unknown[]) => apiGet(...(args as [string])),
    apiSend: vi.fn(async () => ({})),
  }
})

import { InviteAcceptance } from '../../src/components/InviteAcceptance'

type Terminal = 'expired' | 'revoked' | 'accepted'

function view(state: Terminal) {
  return {
    state,
    workspaceName: 'Team',
    role: 'editor',
    inviterName: 'Sam',
    email: 'a@b.test',
    expiresAt: '2027-01-01T00:00:00Z',
  }
}

describe('invite terminal states', () => {
  beforeEach(() => {
    cleanup()
    push.mockReset()
    apiGet.mockReset()
  })

  it.each<Terminal>(['expired', 'revoked', 'accepted'])(
    'the %s state has one primary action and it opens the app',
    async (state) => {
      apiGet.mockResolvedValue(view(state))
      render(<InviteAcceptance token="tok" />)
      const button = await screen.findByRole('button')
      fireEvent.click(button)
      expect(push).toHaveBeenCalledWith('/')
    },
  )
})
