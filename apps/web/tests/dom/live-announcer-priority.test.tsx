/**
 * The live regions take their politeness from the platform rule (PLAT-763 rule 1).
 *
 * The provider used to hardcode `role="status"` and `role="alert"` on the two regions. Those are
 * now `announcementPriority(false)` and `announcementPriority(true)`, so the rule decides which
 * region is polite and which interrupts.
 */
import React from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { LiveAnnouncerProvider, useAnnounce } from '@/ui/LiveAnnouncer'

function Probe() {
  const announce = useAnnounce()
  return (
    <>
      <button type="button" onClick={() => announce('Saved', 'polite')}>
        polite
      </button>
      <button type="button" onClick={() => announce('Save failed', 'assertive')}>
        assertive
      </button>
    </>
  )
}

async function settle() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 40))
  })
}

afterEach(cleanup)

describe('live regions', () => {
  it('marks the polite region as status and the assertive region as alert', () => {
    render(
      <LiveAnnouncerProvider>
        <Probe />
      </LiveAnnouncerProvider>,
    )
    const polite = document.getElementById('a11y-live-polite')
    const assertive = document.getElementById('a11y-live-assertive')
    expect(polite?.getAttribute('role')).toBe('status')
    expect(polite?.getAttribute('aria-live')).toBe('polite')
    expect(assertive?.getAttribute('role')).toBe('alert')
    expect(assertive?.getAttribute('aria-live')).toBe('assertive')
  })

  it('sends each message to the region its priority names', async () => {
    render(
      <LiveAnnouncerProvider>
        <Probe />
      </LiveAnnouncerProvider>,
    )
    fireEvent.click(screen.getByText('polite'))
    await settle()
    expect(document.getElementById('a11y-live-polite')?.textContent).toBe('Saved')

    fireEvent.click(screen.getByText('assertive'))
    await settle()
    expect(document.getElementById('a11y-live-assertive')?.textContent).toBe('Save failed')
  })
})
