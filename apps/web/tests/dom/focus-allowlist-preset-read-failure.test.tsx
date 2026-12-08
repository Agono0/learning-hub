/**
 * /focus (Max): a failed allowlist read must not read as "you have no presets".
 *
 * The preset picker in the Max Focus configurator is drawn from GET /api/focus/allowlists. When
 * that read failed the select rendered with no options at all, which is the same sentence an empty
 * answer would draw - a fact about the person's presets taken from a read that never answered. The
 * picker now goes through ReadOutcome, so its options are only reachable from a resolved answer.
 *
 * Two cases: the failure is named when the read fails, and the picker still draws its presets when
 * the read answers, so the fix cannot be "remove the picker".
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createTranslator } from '@learning-hub/core/i18n/index'

const state = { allowlists: 'fail' as 'fail' | 'ok' }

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
              allowlists: [{ id: 1, name: 'Deep work', domains: ['a.com'], apps: [], isDefault: true }],
            })
      }
      // Every other read on this screen gets an answer shaped like an empty one, so the render
      // reaches the configurator instead of failing on some unrelated `.length`.
      return Promise.resolve({
        ok: true,
        sessions: [],
        blocks: [],
        distractions: [],
        allowlists: [],
        steps: [],
        state: {},
        done: true,
        active: null,
        lock: null,
        total: 0,
        rows: [],
      })
    },
    apiSend: () => Promise.resolve({}),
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

const { t } = createTranslator('en')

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

afterEach(cleanup)

describe('the allowlist preset picker', () => {
  it('says the read failed instead of drawing an empty picker', async () => {
    state.allowlists = 'fail'
    await mountMax()
    expect((await screen.findAllByTestId('localized-load-failure', {}, { timeout: 5000 })).length).toBeGreaterThan(0)
    // The defect itself: a select drawn from a read that failed has no options, which says "you
    // have no presets" in the one way a dropdown can. No select on this screen may be empty.
    const empty = Array.from(document.querySelectorAll('select')).filter((s) => s.options.length === 0)
    expect(empty.length).toBe(0)
    expect(document.body.textContent ?? '').not.toContain('boom')
  })

  it('still draws the presets when the read answers', async () => {
    state.allowlists = 'ok'
    await mountMax()
    expect((await screen.findAllByText(/Deep work/, {}, { timeout: 5000 })).length).toBeGreaterThan(0)
    expect(screen.queryAllByTestId('localized-load-failure').length).toBe(0)
  })
})
