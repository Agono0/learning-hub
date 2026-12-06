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

// The ambient mixer builds a Web Audio graph on mount, and the DOM project's own setup
// (`tests/setup/webaudio.ts`) is what makes that constructible. This file used to carry a local
// SilentAudioContext that replaced it and then threw on the two calls the graph makes first -
// `gain.setValueAtTime` and `createDynamicsCompressor` - which left eight unhandled rejections in
// a run that still reported the file green.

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

// The graph builds inside a promise, so a broken audio surface shows up as an unhandled rejection
// and not as a failure: this file reported two passing tests while eight rejections sat beside them.
// The count is the assertion now, so the noise cannot come back quietly.
describe('the focus page audio graph', () => {
  it('leaves no unhandled rejection behind', async () => {
    const rejections: unknown[] = []
    const onRejection = (reason: unknown) => rejections.push(reason)
    process.on('unhandledRejection', onRejection)
    try {
      render(
        <QueryClientProvider client={new QueryClient()}>
          <GlobalTimerProvider>
            <FocusPage />
          </GlobalTimerProvider>
        </QueryClientProvider>,
      )
      await new Promise((resolve) => setTimeout(resolve, 150))
      cleanup()
    } finally {
      process.off('unhandledRejection', onRejection)
    }
    expect(rejections).toEqual([])
  })
})
