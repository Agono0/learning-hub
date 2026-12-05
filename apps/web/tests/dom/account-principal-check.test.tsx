/**
 * The account screen's handle check and save errors (spec 11 PRM-101).
 *
 * Two defects these cover: the availability check was memoised on a prop the page never passes, so
 * every request went out with an empty workspaceId and the server rejected it; and every save
 * failure was reported as "handle taken", which is one of four things that can go wrong.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const state = vi.hoisted(() => ({
  availability: [] as string[],
  answer: { available: true } as { available?: boolean; reason?: string },
  saveError: null as null | Error,
}))

vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  return {
    ...actual,
    apiGet: vi.fn(async (path: string) => {
      if (path.startsWith('/api/admin/workspaces')) return { workspaces: [{ id: 'w1' }] }
      state.availability.push(path)
      return state.answer
    }),
    apiSend: vi.fn(async () => {
      if (state.saveError) throw state.saveError
      return {}
    }),
  }
})

import { HubApiError } from '@/lib/transport'
import { AccountPrincipalSection } from '@/components/AccountPrincipalSection'

describe('AccountPrincipalSection', () => {
  afterEach(() => {
    cleanup()
    state.availability.length = 0
    state.answer = { available: true }
    state.saveError = null
  })

  it('sends the resolved workspace with the availability check', async () => {
    render(<AccountPrincipalSection />)
    fireEvent.change(screen.getByLabelText('Handle'), { target: { value: 'agono' } })
    await waitFor(() => expect(state.availability.length).toBe(1), { timeout: 2000 })
    expect(state.availability[0]).toContain('workspaceId=w1')
  })

  it('says a handle is invalid when the route says so, not that it is taken', async () => {
    state.answer = { available: false, reason: 'invalid' }
    render(<AccountPrincipalSection />)
    fireEvent.change(screen.getByLabelText('Handle'), { target: { value: 'a b' } })
    // The kit's TextField prints the message in the hint and in the error slot.
    const shown = await screen.findAllByText(/is not valid/i, undefined, { timeout: 2000 })
    expect(shown.length).toBeGreaterThan(0)
    expect(screen.queryByText('That handle is taken')).toBeNull()
  })

  it('reports a refused save as a refused save, not a taken handle', async () => {
    state.saveError = new HubApiError(500, 'boom')
    render(<AccountPrincipalSection />)
    fireEvent.change(screen.getByLabelText('Handle'), { target: { value: 'agono' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save handle' }))
    expect(await screen.findByText(/was not saved/i)).toBeTruthy()
    expect(screen.queryByText('That handle is taken')).toBeNull()
  })

  it('still says taken when the server answers 409', async () => {
    state.saveError = new HubApiError(409, 'handle_taken')
    render(<AccountPrincipalSection />)
    fireEvent.change(screen.getByLabelText('Handle'), { target: { value: 'agono' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save handle' }))
    expect(await screen.findByText('That handle is taken')).toBeTruthy()
  })
})
