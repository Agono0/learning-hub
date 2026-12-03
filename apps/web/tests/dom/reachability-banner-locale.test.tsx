/**
 * The pill has to speak the app's language.
 *
 * It computes its sentence in `lib/reachability.ts` and renders the result directly, so until this
 * test the sentence was English in every locale: an Arabic session read an English sentence at the
 * moment its work was at risk. The provider's own announcement was localized the whole time, so a
 * screen-reader user heard Arabic while a sighted Arabic user read English.
 *
 * Read by the lead of the peer Instinct under delegation, not by a native Arabic reviewer chosen by the repo owner.
 * The strings are pinned here so a change to them is visible, not because they are right.
 */
import React from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, waitFor } from '@testing-library/react'
import { LiveAnnouncerProvider } from '../../src/ui/LiveAnnouncer'
import { ReachabilityBanner } from '../../src/components/ReachabilityBanner'

const OFFLINE_AR =
  'أنت غير متصل. تُحفظ تغييرات الصفحات وتُرسل عند عودة الاتصال، وما عدا ذلك يفشل حتى يعود.'
const OFFLINE_EN =
  'You are offline. Page saves are kept and sent when the connection comes back. Anything else fails until it does.'

function mount(locale: string) {
  window.localStorage.setItem('language.locale', JSON.stringify(locale))
  render(
    <LiveAnnouncerProvider>
      <ReachabilityBanner />
    </LiveAnnouncerProvider>,
  )
  const pill = () => document.querySelector('[data-testid="reachability-banner"]')
  return { pill }
}

describe('the pill speaks the session locale', () => {
  afterEach(() => {
    cleanup()
    window.localStorage.clear()
  })

  it('shows the Arabic sentence in an Arabic session', async () => {
    const { pill } = mount('ar')
    window.dispatchEvent(new Event('offline'))
    await waitFor(() => expect(pill()).not.toBeNull())
    expect(pill()?.textContent).toContain(OFFLINE_AR)
  })

  it('does not fall back to the English sentence in an Arabic session', async () => {
    const { pill } = mount('ar')
    window.dispatchEvent(new Event('offline'))
    await waitFor(() => expect(pill()).not.toBeNull())
    expect(pill()?.textContent).not.toContain('You are offline.')
    expect(pill()?.textContent).not.toContain('will not save')
  })

  it('still shows the English sentence in an English session', async () => {
    const { pill } = mount('en')
    window.dispatchEvent(new Event('offline'))
    await waitFor(() => expect(pill()).not.toBeNull())
    expect(pill()?.textContent).toContain(OFFLINE_EN)
  })
})
