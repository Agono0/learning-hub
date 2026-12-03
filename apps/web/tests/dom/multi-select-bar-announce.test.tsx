/**
 * What a screen reader user actually hears when the bulk-action bar's count changes (TRW-103).
 *
 * The unit test beside this one renders the bar on the server and greps the source, which cannot
 * show an announcement: effects do not run in server rendering. This mounts the real provider from
 * AppShell around the real bar and reads the polite live region it writes into - once per change,
 * nothing on a re-render with the same count, and nothing at all when the selection clears.
 */
import React from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { LiveAnnouncerProvider } from '../../src/ui/LiveAnnouncer'
import { MultiSelectBar } from '../../src/components/tasks/MultiSelectBar'

const noop = () => {}

function bar(count: number) {
  return (
    <LiveAnnouncerProvider>
      <MultiSelectBar count={count} busy={false} onComplete={noop} onWontdo={noop} onClear={noop} />
    </LiveAnnouncerProvider>
  )
}

const polite = () => document.getElementById('a11y-live-polite') as HTMLElement

afterEach(() => {
  cleanup()
})

describe('the bulk-action bar announces its count', () => {
  it('speaks the count once when a selection starts', async () => {
    const { rerender } = render(bar(0))
    expect(screen.queryByRole('toolbar')).toBeNull()

    rerender(bar(2))

    await waitFor(() => expect(polite().textContent).toBe('2 selected'))
    expect(document.getElementById('a11y-live-assertive')?.textContent).toBe('')
  })

  it('says nothing again when the bar re-renders with the same count', async () => {
    const { rerender } = render(bar(0))
    rerender(bar(2))
    await waitFor(() => expect(polite().textContent).toBe('2 selected'))

    // Stand in for a screen reader having read the message and the region being cleared.
    polite().textContent = ''
    // Past the announcer's 1500 ms dedupe window on purpose: inside it the queue would swallow a
    // repeat, so a short wait would prove nothing about the bar. After it, nothing is left to
    // explain the silence except the bar not asking to speak again for an unchanged count.
    await new Promise((resolve) => setTimeout(resolve, 1600))
    rerender(bar(2))
    await new Promise((resolve) => setTimeout(resolve, 160))

    expect(polite().textContent).toBe('')
  })

  it('speaks the new count when it changes', async () => {
    const { rerender } = render(bar(0))
    rerender(bar(2))
    await waitFor(() => expect(polite().textContent).toBe('2 selected'))

    rerender(bar(5))
    await waitFor(() => expect(polite().textContent).toBe('5 selected'))
  })

  it('says nothing when the selection clears and the bar goes away', async () => {
    const { rerender } = render(bar(0))
    rerender(bar(3))
    await waitFor(() => expect(polite().textContent).toBe('3 selected'))

    polite().textContent = ''
    rerender(bar(0))
    await new Promise((resolve) => setTimeout(resolve, 120))

    expect(screen.queryByRole('toolbar')).toBeNull()
    expect(polite().textContent).toBe('')
    expect(document.body.textContent).not.toContain('0 selected')
  })
})
