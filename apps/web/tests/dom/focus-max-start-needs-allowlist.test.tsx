/**
 * /focus (Max): a session cannot start while the allowlist read has failed.
 *
 * A Max session freezes an allowlist for the length of the block. If GET /api/focus/allowlists
 * failed, no preset can be picked and the precheck can only draw the defaults, so a start would
 * lock the person behind a list they were never shown. The start button is disabled on that read's
 * failure, and this test asserts the request is never sent - not that a sentence appears.
 *
 * Two cases: no POST to /api/focus/max while the read is failed, and the POST when it answers, so
 * the fix cannot be "disable the button always".
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { en as focPhone } from '@learning-hub/core/i18n/catalogs/lanes/foc-phone'

const state = { allowlists: 'fail' as 'fail' | 'ok' }
const sends: string[] = []

vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>()
  return {
    ...actual,
    apiGet: (path: string) => {
      if (path.includes('/api/focus/allowlists')) {
        return state.allowlists === 'fail'
          ? Promise.reject(new Error('HTTP 500: {"error":"boom"}'))
          : Promise.resolve({
              ok: true,
              allowlists: [{ id: 1, name: 'Deep work', domains: [], apps: [], isDefault: true }],
            })
      }
      return Promise.resolve({
        ok: true,
        sessions: [],
        blocks: [],
        distractions: [],
        steps: [],
        state: {},
        done: true,
        active: null,
        lock: null,
      })
    },
    apiSend: (path: string, method: string) => {
      sends.push(`${method} ${path}`)
      return Promise.resolve({ ok: true, session: null, lock: null })
    },
  }
})

vi.mock('@/platform/pwa', () => ({
  requestFocusPresentation: () => Promise.resolve(),
  releaseFocusPresentation: () => {},
}))

vi.mock('@/ui', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>()
  return { ...actual, useToast: () => ({ toast: () => {} }) }
})

;(globalThis as unknown as { React: typeof React }).React = React

async function mountMax() {
  const { GlobalTimerProvider } = await import('../../src/lib/use-global-timer')
  const { FocusScreen } = await import('../../app/focus/page')
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <GlobalTimerProvider>
        <FocusScreen mode="max" />
      </GlobalTimerProvider>
    </QueryClientProvider>,
  )
}

/** The precheck's own confirm - a Toggle, which is a switch, not a checkbox. */
function confirmPrecheck() {
  fireEvent.click(screen.getAllByRole('switch')[0]!)
}

/** The engage button, whatever the configurator's default length happens to be. */
function startButton() {
  const lead = (focPhone as Record<string, string>)['focPhone.max.engage']!.split('{')[0]!.trim()
  return screen.getByRole('button', { name: new RegExp(`^${lead} \\d+ `) })
}

afterEach(cleanup)

describe('starting a Max session', () => {
  it('does not start while the allowlist read has failed', async () => {
    state.allowlists = 'fail'
    sends.length = 0
    await mountMax()
    await screen.findAllByTestId('localized-load-failure', {}, { timeout: 5000 })
    confirmPrecheck()
    const button = startButton()
    expect((button as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(button)
    await new Promise((r) => setTimeout(r, 100))
    expect(sends.filter((s) => s.includes('/api/focus/max')).length).toBe(0)
  })

  it('starts when the allowlist read answered', async () => {
    state.allowlists = 'ok'
    sends.length = 0
    await mountMax()
    expect((await screen.findAllByText(/Deep work/, {}, { timeout: 5000 })).length).toBeGreaterThan(0)
    confirmPrecheck()
    const button = startButton()
    expect((button as HTMLButtonElement).disabled).toBe(false)
    fireEvent.click(button)
    await new Promise((r) => setTimeout(r, 200))
    expect(sends.filter((s) => s.includes('/api/focus/max')).length).toBe(1)
  })
})
