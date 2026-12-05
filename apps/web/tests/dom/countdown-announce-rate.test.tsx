/**
 * The pre-session countdown announces politely and at most once per rate limit (PLAT-763 rule 1,
 * PLAT-914 rule 3).
 *
 * The number carried `aria-live="assertive"` itself, so a screen reader was interrupted once a
 * second for the whole countdown. The count now goes through the app's live announcer, and the
 * 2000 ms rate is the platform rule's, not a number picked here.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, screen } from '@testing-library/react'
import { CountdownOverlay } from '@/components/focus/CountdownOverlay'
import { LiveAnnouncerProvider } from '@/ui/LiveAnnouncer'

async function settle() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 40))
  })
}

function tree(seconds: number) {
  return (
    <LiveAnnouncerProvider>
      <div data-testid="overlay">
        <CountdownOverlay remainingSeconds={seconds} onSkip={() => undefined} locale="en" />
      </div>
    </LiveAnnouncerProvider>
  )
}

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('the countdown announcement', () => {
  it('announces through the polite region and owns no live region of its own', async () => {
    const now = vi.spyOn(Date, 'now').mockReturnValue(1_000_000)
    render(tree(3))
    await settle()

    expect(screen.getByTestId('overlay').querySelector('[aria-live]')).toBeNull()
    expect(document.getElementById('a11y-live-polite')?.textContent).toBe('Starting in 3 seconds')
    expect(document.getElementById('a11y-live-assertive')?.textContent).toBe('')
    now.mockRestore()
  })

  it('says nothing more than once per 2000 ms', async () => {
    const now = vi.spyOn(Date, 'now').mockReturnValue(2_000_000)
    const { rerender } = render(tree(3))
    await settle()
    expect(document.getElementById('a11y-live-polite')?.textContent).toBe('Starting in 3 seconds')

    now.mockReturnValue(2_001_000)
    rerender(tree(2))
    await settle()
    expect(document.getElementById('a11y-live-polite')?.textContent).toBe('Starting in 3 seconds')

    now.mockReturnValue(2_002_100)
    rerender(tree(1))
    await settle()
    expect(document.getElementById('a11y-live-polite')?.textContent).toBe('Starting in 1 seconds')
    now.mockRestore()
  })
})
