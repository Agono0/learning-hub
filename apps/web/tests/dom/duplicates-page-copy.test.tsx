/**
 * The duplicates screen says why a set could not be checked (spec 22.9 REL-1003).
 *
 * The server sends that reason as an English sentence. The screen has to translate the ones it
 * knows by key, because an Arabic frame with an English sentence inside it is the defect this
 * covers - and a key the screen does not know still shows the server's own words rather than
 * nothing, which the second case pins down.
 */
import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const apiGet = vi.fn()

vi.mock('@/lib/transport', () => ({ apiGet: (...args: unknown[]) => apiGet(...args) }))

import DuplicatesPage from '../../app/diagnostics/duplicates/page'
import { en as l3En } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings'

// The server sends its reason as an English sentence; the screen maps the ones it knows by key.
const SERVER_REASON = l3En['diagnostics.duplicates.unchecked.reason.acceptedAnswer']

const report = (unchecked: { key: string; reason: string }[]) => ({
  checkedAt: new Date('2026-12-05T10:00:00Z').toISOString(),
  limit: 100,
  findings: [],
  unchecked,
  uncheckedIndexes: [],
  liveConstraints: [],
  reachedLimit: false,
})

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <DuplicatesPage />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  window.localStorage.setItem('language.locale', JSON.stringify('ar'))
})

afterEach(() => {
  window.localStorage.removeItem('language.locale')
  vi.clearAllMocks()
})

it('gives a known reason in the reader language, not the server sentence', async () => {
  apiGet.mockResolvedValue(report([{ key: 'accepted-answer-per-question', reason: SERVER_REASON }]))
  renderPage()

  expect(await screen.findByText(/مفيش جدول بيحفظ إجابة/)).toBeTruthy()
  expect(screen.queryByText(new RegExp(SERVER_REASON.slice(0, 30)))).toBeNull()
})

it('shows a reason it does not know in the server words rather than dropping it', async () => {
  apiGet.mockResolvedValue(
    report([
      { key: 'a-set-this-page-has-never-seen', reason: 'the table is missing on this install' },
    ]),
  )
  renderPage()

  expect(await screen.findByText(/the table is missing on this install/)).toBeTruthy()
})
