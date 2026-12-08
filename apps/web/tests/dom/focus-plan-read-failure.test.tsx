/**
 * /focus (Max): a failed plan read must not make the page look like a first visit.
 *
 * `firstVisit` is true when there is no session, no plan row and no running session. A failed plan
 * read left the plan rows empty, so the page drew itself as a first visit and the history panel -
 * the only place the failure could be said - was hidden with it. A failed read is no longer a first
 * visit, and the plan failure is named.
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
      if (path.includes('/api/planner/blocks')) {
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
        pairingToken: 'tok',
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

describe('the focus plan when the block read failed', () => {
  it('names the plan read instead of hiding the panel as a first visit', async () => {
    await mountMax()
    await screen.findAllByTestId('localized-load-failure').catch(() => [])
    const body = document.body.textContent ?? ''
    expect(body).toContain(failureWhat['failure.what.plannedBlock']!)
  })
})
