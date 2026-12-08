/**
 * /focus (Max): a failed bridge read must not leave the pairing token "loading" for good.
 *
 * The extension card's token field is the bridge read. When that read failed the field showed the
 * loading sentence forever, so the desktop lock was neither applied nor released and nothing on
 * screen said why. The card names the read now, with the retry.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { en as failureWhat } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'

vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>()
  return {
    ...actual,
    apiGet: (path: string) => {
      if (path.includes('/api/focus/bridge')) {
        return Promise.reject(new Error('HTTP 500: {"error":"boom"}'))
      }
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

afterEach(() => cleanup())

describe('the focus bridge card when the pairing read failed', () => {
  it('names the read it could not do instead of showing a loading token', async () => {
    await mountMax()
    await screen.findAllByTestId('localized-load-failure').catch(() => [])
    const body = document.body.textContent ?? ''
    expect(body).toContain(failureWhat['failure.what.maxFocusLock']!)
  })
})
