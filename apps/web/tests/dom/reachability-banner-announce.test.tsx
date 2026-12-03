/**
 * The pill's announcement has to land somewhere a screen reader reads, on every transition that
 * puts it on screen. A wiring assertion in the node test proves the call exists; this renders the
 * real provider and the real pill and reads the live region's text.
 *
 * The recorder is a MutationObserver on the provider's polite region rather than a single read after
 * a wait, because more than one thing in the app speaks into that region: the provider's own
 * connectivity announcer also reacts to the browser's offline event. What matters here is that the
 * pill's sentence is among the things spoken, not that it was spoken last.
 */
import React from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, waitFor } from '@testing-library/react'
import { LiveAnnouncerProvider } from '../../src/ui/LiveAnnouncer'
import { ReachabilityBanner } from '../../src/components/ReachabilityBanner'
import { REACHABLE_EVENT, UNREACHABLE_EVENT } from '../../src/lib/reachability'

// The pill's line comes from the catalog, so the announcement it makes is resolved the same way the
// component resolves it. `toContain` keeps this a prefix check on the sentence's opening.
const OFFLINE_LINE =
  'Page saves are kept and sent when the connection comes back. Anything else fails until it does.'
const SERVER_LINE = 'Cannot reach the server.'

function mount() {
  const spoken: string[] = []
  render(
    <LiveAnnouncerProvider>
      <ReachabilityBanner />
    </LiveAnnouncerProvider>,
  )
  const region = document.getElementById('a11y-live-polite')
  expect(region).not.toBeNull()
  const observer = new MutationObserver(() => {
    const text = region?.textContent?.trim() ?? ''
    if (text) spoken.push(text)
  })
  observer.observe(region as Node, { childList: true, characterData: true, subtree: true })
  return { spoken, stop: () => observer.disconnect() }
}

describe('the pill speaks into the live region', () => {
  afterEach(cleanup)

  it('speaks the offline line when the connection drops', async () => {
    const { spoken, stop } = mount()
    window.dispatchEvent(new Event('offline'))
    await waitFor(() => expect(spoken.join(' | ')).toContain(OFFLINE_LINE))
    stop()
  })

  it('speaks the server line when a request leg fails', async () => {
    const { spoken, stop } = mount()
    window.dispatchEvent(new Event(UNREACHABLE_EVENT))
    await waitFor(() => expect(spoken.join(' | ')).toContain(SERVER_LINE))
    stop()
  })

  it('says nothing new when the connection comes back, and takes the pill away', async () => {
    const { spoken, stop } = mount()
    window.dispatchEvent(new Event(UNREACHABLE_EVENT))
    await waitFor(() => expect(spoken.join(' | ')).toContain(SERVER_LINE))
    const before = spoken.length
    window.dispatchEvent(new Event(REACHABLE_EVENT))
    await waitFor(() =>
      expect(document.querySelector('[data-testid="reachability-banner"]')).toBeNull(),
    )
    // The announce-once rule speaks when the pill appears, not when it leaves. Recorded rather than
    // asserted as desirable: a recovery announcement would be a new rule, not this one.
    expect(spoken.length).toBe(before)
    stop()
  })
})
