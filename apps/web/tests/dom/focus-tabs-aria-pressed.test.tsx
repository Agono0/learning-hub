/**
 * /focus: the two view tabs say which one is showing.
 *
 * Both tab buttons are plain buttons, so a screen reader read two identical controls and could
 * not say which view was on. The page already tracked `activeTab`; each button now reports it
 * as `aria-pressed`. Remove either `aria-pressed` line in `app/focus/page.tsx` and these fail.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

vi.mock('@/lib/transport', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/transport')>()),
  apiGet: vi.fn(() => Promise.resolve({})),
  apiSend: vi.fn(() => Promise.resolve({})),
}))

vi.mock('@/platform/pwa', () => ({
  requestFocusPresentation: () => Promise.resolve(),
  releaseFocusPresentation: () => Promise.resolve(),
}))

;(globalThis as unknown as { React: typeof React }).React = React

vi.mock('@/platform/permissions', () => ({
  deliverLocalNotification: () => Promise.resolve(),
}))

import FocusPage from '../../app/focus/page'
import { GlobalTimerProvider } from '../../src/lib/use-global-timer'
import { writeStoredSetting } from '../../src/lib/settings-store'

// The ambient mixer builds a Web Audio graph on mount; happy-dom has no AudioContext constructor.
class SilentAudioContext {
  currentTime = 0
  destination = {}
  createGain() {
    return { gain: { value: 0 }, connect() {}, disconnect() {} }
  }
  createBufferSource() {
    return { buffer: null, connect() {}, start() {}, stop() {} }
  }
  createBiquadFilter() {
    return { frequency: { value: 0 }, connect() {}, disconnect() {} }
  }
  close() {
    return Promise.resolve()
  }
}
;(window as unknown as { AudioContext: unknown }).AudioContext = SilentAudioContext
;(window as unknown as { webkitAudioContext: unknown }).webkitAudioContext = SilentAudioContext

beforeEach(() => window.localStorage.clear())
afterEach(cleanup)

function mount(locale: 'en' | 'ar') {
  // The page reads its language from the stored setting, the same way the app does.
  writeStoredSetting('language.locale', locale)
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <GlobalTimerProvider>
        <FocusPage />
      </GlobalTimerProvider>
    </QueryClientProvider>,
  )
}

const pressed = (name: string) => screen.getByRole('button', { name }).getAttribute('aria-pressed')

for (const [locale, standard, max] of [
  ['en', 'Standard Focus', 'Max Focus Mode'],
  ['ar', 'التركيز العادي', 'وضع التركيز الأقصى'],
] as const) {
  describe(`the view tabs, ${locale}`, () => {
    it('says which view is showing, and says it again when the other is picked', () => {
      mount(locale)
      expect(pressed(standard)).toBe('true')
      expect(pressed(max)).toBe('false')

      fireEvent.click(screen.getByRole('button', { name: max }))
      expect(pressed(max)).toBe('true')
      expect(pressed(standard)).toBe('false')

      fireEvent.click(screen.getByRole('button', { name: standard }))
      expect(pressed(standard)).toBe('true')
      expect(pressed(max)).toBe('false')
    })
  })
}
