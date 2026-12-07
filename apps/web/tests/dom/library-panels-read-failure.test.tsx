/**
 * Two library panels whose reads failed into an empty state.
 *
 * `GovernanceChecklistPanel` drew a checklist with every row missing, and `InstalledThemesPanel`
 * drew "no themes installed" - both from reads that never arrived. Each names what it could not
 * read now and offers the retry for that read, and the "none installed" line is held back on a
 * failed read.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { en as failureWhatEn } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'
import { expectArabicFailure } from '../support/arabic-failure'
import { primeLocale } from '../support/render-in-locale'

const h = vi.hoisted(() => ({ apiGet: vi.fn(), apiSend: vi.fn(async () => ({ ok: true })) }))

vi.mock('@/lib/transport', () => ({ apiGet: h.apiGet, apiSend: h.apiSend }))

import { GovernanceChecklistPanel, InstalledThemesPanel } from '@/components/online/LibraryPanels'

function mount(ui: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>)
}

beforeEach(() => {
  h.apiGet.mockReset()
  h.apiGet.mockImplementation(async (path: string) => {
    if (String(path).includes('/api/online/themes')) throw new Error('Request failed (500)')
    if (String(path).includes('/api/online/library/governance'))
      throw new Error('Request failed (500)')
    return {}
  })
})
afterEach(() => cleanup())

describe('library panels when their read fails', () => {
  it('says the failed read in Arabic, on the rendered text', async () => {
    // The shared notice is the same component in every language, so the Arabic it paints is only
    // proven by rendering it: a key would pass every catalog gate and still reach the reader.
    window.localStorage.setItem('language.locale', JSON.stringify('ar'))
    try {
      mount(<GovernanceChecklistPanel />)
      const notice = await screen.findByTestId('localized-load-failure')
      expectArabicFailure(notice, 'governance checklist read')
    } finally {
      window.localStorage.removeItem('language.locale')
      primeLocale('en')
    }
  })

  it('GovernanceChecklistPanel names the checklist it could not read and retries it', async () => {
    mount(<GovernanceChecklistPanel />)
    const notice = await screen.findByTestId('localized-load-failure')
    expect(notice.textContent).toContain(failureWhatEn['failure.what.libraryRows']!)
    expect(notice.textContent).not.toContain('Request failed')

    const reads = () =>
      h.apiGet.mock.calls.filter(([p]) => String(p).includes('/governance')).length
    expect(reads()).toBe(1)
    fireEvent.click(within(notice).getByRole('button'))
    await waitFor(() => expect(reads()).toBe(2))
  })

  it('InstalledThemesPanel names the themes it could not read and does not claim none are installed', async () => {
    mount(<InstalledThemesPanel />)
    const notice = await screen.findByTestId('localized-load-failure')
    expect(notice.textContent).toContain(failureWhatEn['failure.what.libraryThemes']!)
    // The empty line is a fact about the library, so it may not stand in for a failed read.
    expect(screen.queryByText(/no themes/i)).toBeNull()

    const reads = () =>
      h.apiGet.mock.calls.filter(([p]) => String(p).includes('/api/online/themes')).length
    expect(reads()).toBe(1)
    fireEvent.click(within(notice).getByRole('button'))
    await waitFor(() => expect(reads()).toBe(2))
  })
})
