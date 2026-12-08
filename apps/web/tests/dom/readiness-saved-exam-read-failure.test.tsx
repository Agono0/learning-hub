/**
 * The readiness studio must not draw a failed exam read as a picker with nothing in it.
 *
 * Its "Saved exam" select comes from /api/readiness. When that read failed the select held only
 * "Choose an exam date…", which reads as a person with no saved exams rather than a read that
 * never answered. The panel now says the saved exams could not be loaded, with a retry, and
 * "or any date" keeps working without them.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const transport = vi.hoisted(() => ({ apiGet: vi.fn(), apiSend: vi.fn() }))

vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  return {
    ...actual,
    apiGet: (path: string, params?: Record<string, unknown>) => transport.apiGet(path, params),
    apiSend: (path: string, method: string, body?: unknown) => transport.apiSend(path, method, body),
  }
})
vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({ t: (key: string) => key, locale: 'en', dir: 'ltr' }),
}))

import { ReadinessStudio } from '../../src/components/readiness/ReadinessStudio'

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <ReadinessStudio />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  transport.apiGet.mockImplementation((path: string) => {
    if (String(path).startsWith('/api/readiness')) return Promise.reject(new Error('unavailable'))
    return Promise.resolve({})
  })
  transport.apiSend.mockResolvedValue({ ok: true })
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('the readiness studio when the saved exams did not load', () => {
  it('says the saved exams failed and offers a retry', async () => {
    mount()
    await waitFor(() => {
      expect(screen.getByTestId('localized-load-failure')).toBeTruthy()
    })
    expect(screen.getByText('s4.failure.retry')).toBeTruthy()
  })
})
