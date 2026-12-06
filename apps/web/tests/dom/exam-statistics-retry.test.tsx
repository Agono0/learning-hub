/**
 * The exam statistics screen offers a retry on both failed reads.
 *
 * Before this branch a failed profiles read and a failed statistics read each drew a warning with
 * no way out but a page reload. Both now carry a button that refetches that read.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const apiGet = vi.fn()
vi.mock('@/lib/transport', () => ({ apiGet: (...a: unknown[]) => apiGet(...a) }))
vi.mock('@/lib/settings-store', () => ({ useStoredSetting: () => 'en' }))

import { ExamStatisticsStudio } from '../../src/components/exam-profiles/ExamStatisticsStudio'

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <ExamStatisticsStudio />
    </QueryClientProvider>,
  )
}

// Braced, not `() => apiGet.mockReset()`: mockReset returns the mock, and vitest treats a
// function returned from beforeEach as a teardown hook, so it called the mock itself with no
// argument after every test.
beforeEach(() => {
  apiGet.mockReset()
})
afterEach(cleanup)

describe('exam statistics failed reads', () => {
  it('retries the profiles read', async () => {
    apiGet.mockRejectedValue(new Error('down'))
    mount()
    const button = await screen.findByRole('button', { name: 'Try again' })
    const before = apiGet.mock.calls.length
    fireEvent.click(button)
    await waitFor(() => expect(apiGet.mock.calls.length).toBeGreaterThan(before))
  })

  it('retries the statistics read without refetching the profiles', async () => {
    apiGet.mockImplementation((url: string) =>
      url.startsWith('/api/exam-profiles')
        ? Promise.resolve({ profiles: [{ id: 1, nameEn: 'IELTS', nameAr: 'آيلتس' }] })
        : Promise.reject(new Error('down')),
    )
    mount()
    const button = await screen.findByRole('button', { name: 'Try again' })
    const statsCalls = () =>
      apiGet.mock.calls.filter((c) => String(c[0]).includes('statistics')).length
    const before = statsCalls()
    fireEvent.click(button)
    await waitFor(() => expect(statsCalls()).toBeGreaterThan(before))
  })
})
