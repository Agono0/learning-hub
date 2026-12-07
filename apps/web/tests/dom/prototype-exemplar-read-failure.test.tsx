/**
 * A failed read of the example sets must not be drawn as the bundled sets.
 *
 * The query used to swallow its own error and return `CANONICAL_CATEGORIZATION_SETS`, with
 * `initialData` for the first paint as well. So a read that never arrived produced a studio full
 * of example sets, presented as the person's own: he would rate and classify against canonical
 * content believing it was his. A wrong sentence is a nuisance; this one changes what he edits.
 *
 * The error propagates now and a failed read draws the shared notice with a retry. A successful
 * read that comes back with no scenarios still falls back to the canonical sets, which is a real
 * answer.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { en as failureWhatEn } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'
import { CANONICAL_CATEGORIZATION_SETS } from '@learning-hub/core/prototype-exemplar/content'

const h = vi.hoisted(() => ({ apiGet: vi.fn(), apiSend: vi.fn(async () => ({ ok: true })) }))

vi.mock('@/lib/transport', () => ({ apiGet: h.apiGet, apiSend: h.apiSend }))

import { PrototypeExemplarStudio } from '@/components/PrototypeExemplarStudio'

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <PrototypeExemplarStudio />
    </QueryClientProvider>,
  )
}

const reads = () =>
  h.apiGet.mock.calls.filter(([p]) => String(p).includes('/api/prototype-exemplar')).length

beforeEach(() => h.apiGet.mockReset())
afterEach(() => cleanup())

describe('the prototype exemplar studio', () => {
  it('says the sets could not be loaded instead of drawing the bundled ones', async () => {
    h.apiGet.mockImplementation(async (path: string) => {
      if (String(path).includes('/api/prototype-exemplar')) throw new Error('Request failed (500)')
      return {}
    })
    mount()

    const notice = await screen.findByTestId('localized-load-failure')
    expect(notice.textContent).toContain(failureWhatEn['failure.what.exemplarSets']!)
    expect(notice.textContent).not.toContain('Request failed')

    const canonicalTitle = CANONICAL_CATEGORIZATION_SETS[0]!.title
    expect(screen.queryByText(canonicalTitle)).toBeNull()

    expect(reads()).toBe(1)
    fireEvent.click(within(notice).getByRole('button'))
    await waitFor(() => expect(reads()).toBe(2))
  })

  it('still falls back to the bundled sets when the read succeeds with none configured', async () => {
    h.apiGet.mockResolvedValue({ ok: true, scenarios: [] })
    mount()

    expect(await screen.findByText(CANONICAL_CATEGORIZATION_SETS[0]!.title)).toBeTruthy()
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })
})
