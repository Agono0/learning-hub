import React from 'react'
import { beforeEach, describe, expect, it } from 'vitest'
import { cleanup, render, waitFor } from '@testing-library/react'
import { PlatformDevicePanel } from '../../src/components/PlatformDevicePanel'
import { SETTINGS_CHANGED_EVENT } from '../../src/lib/settings-store'

/**
 * `/settings/device` reads the device once per mount and counts that read as a visit, and the
 * install prompt's rule consumes the count. Two things follow and both are held here: the screen
 * follows a language change instead of freezing the language it had at mount, and the change does
 * not add a visit, because a visit is the screen opening and not the screen re-reading itself.
 */
const VISITS_KEY = 'platform.device.visits'

function setLanguage(locale: string) {
  window.localStorage.setItem('language.locale', JSON.stringify(locale))
  window.dispatchEvent(new CustomEvent(SETTINGS_CHANGED_EVENT, { detail: { id: 'language.locale' } }))
}

beforeEach(() => {
  cleanup()
  window.localStorage.clear()
})

describe('/settings/device', () => {
  it('counts one visit, follows the language, and does not count the change as a visit', async () => {
    const { container } = render(<PlatformDevicePanel />)
    await waitFor(() => expect(window.localStorage.getItem(VISITS_KEY)).toBe('1'))
    expect(container.querySelector('[dir="ltr"]')).toBeTruthy()

    setLanguage('ar')

    await waitFor(() => expect(container.querySelector('[dir="rtl"]')).toBeTruthy())
    // The load effect re-runs on the language change and its re-read lands a tick after the render
    // that showed the new direction. Wait for that run to happen before counting, or the assertion
    // passes before the second read ever reaches the counter.
    await new Promise((resolve) => setTimeout(resolve, 150))
    expect(window.localStorage.getItem(VISITS_KEY)).toBe('1')
  })
})
