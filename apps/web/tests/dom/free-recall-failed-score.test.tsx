/**
 * RPR-102, the failed round: when the score request fails the learner keeps what they wrote and the
 * page stays where it was, with the alert explaining what happened. A regression here loses the
 * recall text of a round the learner just wrote.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import FreeRecallPage from '../../app/free-recall/page'

const PASSAGE =
  'Photosynthesis converts sunlight into chemical energy inside chloroplasts. The light reactions split water and release oxygen.'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('Free recall page when the score request fails', () => {
  it('keeps the recall text and the phase, and shows the alert', async () => {
    const user = userEvent.setup()
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('network down')
      }),
    )

    render(React.createElement(FreeRecallPage))

    await user.type(screen.getByLabelText(/Passage to learn/), PASSAGE)
    await user.click(screen.getByRole('button', { name: 'Start studying' }))
    await user.click(screen.getByRole('button', { name: 'Hide it and recall' }))

    const recallBox = screen.getByLabelText('Write everything you remember')
    await user.type(recallBox, 'Sunlight becomes chemical energy in chloroplasts.')
    await user.click(screen.getByRole('button', { name: 'Check my recall' }))

    const alert = (await screen.findByRole('alert')).textContent ?? ''
    // The alert names what failed and offers a retry; it never echoes the transport's message.
    expect(alert).toContain("Couldn't load the score for this round")
    expect(alert).not.toContain('network down')
    expect(screen.getByRole('button', { name: 'Try again' })).toBeDefined()
    expect((recallBox as HTMLTextAreaElement).value).toBe(
      'Sunlight becomes chemical energy in chloroplasts.',
    )
    expect(screen.getByRole('button', { name: 'Check my recall' })).toBeDefined()
    expect(screen.queryByText(/Round \d+:/)).toBeNull()
  })
})
