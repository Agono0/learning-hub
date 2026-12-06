import React from 'react'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ArenaPage from '../../app/arena-3d/page'

const transport = vi.hoisted(() => ({ apiGet: vi.fn(), apiSend: vi.fn() }))
vi.mock('@/lib/transport', () => transport)
vi.mock('@/lib/useReducedMotion', () => ({ useReducedMotion: () => true }))
vi.mock('@/components/arena/ArenaCoachMarks', () => ({
  ArenaCoachMarks: () => null,
  ArenaCoachReopenButton: () => null,
}))
vi.mock('@/components/arena/ArenaProgressPanel', () => ({ ArenaProgressPanel: () => null }))
vi.mock('@/components/arena/NemesisPanel', () => ({ NemesisPanel: () => null }))
afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('arena deck read failure (#3196 lead 7)', () => {
  it('shows a read failure instead of empty decks, then shows a deck after retry', async () => {
    let failed = true
    transport.apiGet.mockImplementation((url: string) => {
      if (url === '/api/decks')
        return failed
          ? Promise.reject(new Error('deck store offline'))
          : Promise.resolve({ decks: [{ id: 17, name: 'Recovered deck', emoji: null, due: 2 }] })
      return Promise.reject(new Error('history unavailable'))
    })
    render(<ArenaPage />)
    const setup = screen.getByTestId('arena-setup')
    const failure = await within(setup).findByTestId('localized-load-failure')
    expect(failure.textContent).not.toContain('deck store offline')
    expect(screen.queryByTestId('arena-deck-17')).toBeNull()
    failed = false
    fireEvent.click(within(setup).getByRole('button', { name: /try again|retry/i }))
    expect(await screen.findByTestId('arena-deck-17')).toBeTruthy()
    expect(within(setup).queryByTestId('localized-load-failure')).toBeNull()
  })
})
