/**
 * The battery-reading failure is Arabic, and it no longer paints the key.
 *
 * This is the branch where the raw key was visible: `what="failure.what.batteryReading"` was handed
 * to `LocalizedLoadFailure`, which cannot resolve a key, so both locales read
 * «تعذّر تحميل failure.what.batteryReading». The branch was reachable all along - the hook reads
 * `navigator.getBattery()`, and a test can make that reject - so the fix can be proved on the exact
 * state that showed the defect, without a seam in the component.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { expectArabicFailure } from '../support/arabic-failure'
import { arabicTranslatorModule, failureT } from '../support/failure-surface'

vi.mock('@/lib/transport', () => ({
  apiGet: vi.fn((url: string) =>
    url.includes('/platform/runtime')
      ? Promise.resolve({
          ok: true,
          connection: 'online',
          sections: [],
          input: {
            locale: 'ar',
            batteryLevel: null,
            batteryCharging: null,
            thermal: 'nominal',
            platformOnline: true,
            probeReachable: true,
            apiReachable: true,
          },
        })
      : Promise.resolve({}),
  ),
  apiSend: vi.fn(),
  HubApiError: class HubApiError extends Error {},
}))
vi.mock('@/lib/use-app-translator', async () => {
  const lane = await import('@learning-hub/core/i18n/catalogs/lanes/c6-platform-server.ar')
  return arabicTranslatorModule('ar', [lane.ar as Record<string, string>])
})

import { PlatformRuntimeSurfacePanel } from '@/components/PlatformRuntimeSurfacePanel'

/** The browser API the panel's battery hook reads, made to refuse. */
function refuseBattery(): void {
  Object.defineProperty(navigator, 'getBattery', {
    configurable: true,
    value: () => Promise.reject(new Error('the battery read was refused')),
  })
}

afterEach(() => {
  cleanup()
  Reflect.deleteProperty(navigator, 'getBattery')
})

describe('the platform runtime surface, battery read refused', () => {
  it('names the battery reading in Arabic and never the key', async () => {
    refuseBattery()
    render(<PlatformRuntimeSurfacePanel />)

    const failure = await screen.findByTestId('localized-load-failure')
    expect(failure.textContent).toContain('قراءة البطارية')
    expect(failure.textContent).not.toContain('failure.what.batteryReading')
    expectArabicFailure(failure, 'the battery reading failure')
  })

  it('is sensitive to the language: the same assertion fails on the English copy', async () => {
    refuseBattery()
    render(<PlatformRuntimeSurfacePanel />)
    const failure = await screen.findByTestId('localized-load-failure')

    const english = failure.cloneNode(true) as Element
    english.textContent = failureT('en')('s4.el.failure.loadTitle', { what: 'the battery reading' })
    expect(() => expectArabicFailure(english, 'the English control')).toThrow()
  })
})
