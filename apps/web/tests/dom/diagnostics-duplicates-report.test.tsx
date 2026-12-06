/**
 * The duplicates report: a scan with nothing to check says nothing, rather than a heading over an
 * empty list, and a failed first load can be retried.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const { get } = vi.hoisted(() => ({ get: vi.fn() }))
vi.mock('@/lib/transport', () => ({ apiGet: get }))

import DuplicatesPage from '../../app/diagnostics/duplicates/page'

const report = (extra: Record<string, unknown> = {}) => ({
  checkedAt: '2026-12-05T02:00:00.000Z',
  limit: 200,
  findings: [],
  unchecked: [],
  uncheckedIndexes: [],
  liveConstraints: [],
  reachedLimit: false,
  ...extra,
})

function page() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <DuplicatesPage />
    </QueryClientProvider>,
  )
}

beforeEach(() => get.mockReset())
afterEach(cleanup)

describe('the not-checked section', () => {
  it('is absent when the scan had nothing to report', async () => {
    get.mockResolvedValueOnce(report())
    page()
    await screen.findByTestId('duplicates-recheck')
    expect(screen.queryByTestId('duplicates-unchecked')).toBeNull()
  })

  it('is present when a set could not be checked', async () => {
    get.mockResolvedValueOnce(
      report({ unchecked: [{ key: 'owner-per-guild', reason: 'the guild table is not here' }] }),
    )
    page()
    const section = await screen.findByTestId('duplicates-unchecked')
    expect(section.textContent).toContain('owner-per-guild')
  })
})

describe('a failed check', () => {
  it('offers a retry that runs the check again', async () => {
    get.mockRejectedValueOnce({})
    page()
    const failed = await screen.findByTestId('duplicates-failed')
    get.mockResolvedValueOnce(report())
    fireEvent.click(failed.querySelector('button') as HTMLButtonElement)
    expect(await screen.findByTestId('duplicates-recheck')).toBeTruthy()
    expect(screen.queryByTestId('duplicates-failed')).toBeNull()
    expect(get).toHaveBeenCalledTimes(2)
  })
})
