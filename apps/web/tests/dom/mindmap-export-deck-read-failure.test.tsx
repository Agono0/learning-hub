/**
 * The Generate Flashcards dialog must not draw a failed deck read as an empty picker.
 *
 * Its deck select comes from /api/decks. When that read failed, the select held nothing but
 * "-- Choose deck --" and Generate Cards stayed disabled, which reads as a person with no decks rather
 * than a read that never answered. The dialog now says the deck list could not be loaded, with a retry.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { en as studiosLane } from '@learning-hub/core/i18n/catalogs/lanes/s4-ar-studios'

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
vi.mock('@/lib/useGsapReveal', () => ({ useGsapReveal: () => undefined }))
vi.mock('@/motion', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>()
  return {
    ...actual,
    MotionSurface: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
  }
})

import MindmapPage from '../../app/mindmap/page'

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MindmapPage />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  transport.apiGet.mockImplementation((path: string) => {
    if (String(path).startsWith('/api/decks')) return Promise.reject(new Error('decks unavailable'))
    if (String(path).startsWith('/api/mindmaps'))
      return Promise.resolve({
        mindmaps: [{ id: 1, title: 'Bayes', markdown: '# Bayes', createdAt: 'x', updatedAt: 'x' }],
      })
    return Promise.resolve({})
  })
  transport.apiSend.mockResolvedValue({ ok: true })
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('the export dialog when the deck list did not load', () => {
  it('says the deck list failed instead of drawing an empty picker', async () => {
    mount()
    fireEvent.click(await screen.findByText('Classic Editor'))
    const generate = await screen.findByText(studiosLane['s4m.categorization.deck.generate']!)
    fireEvent.click(generate)

    await waitFor(() => {
      expect(screen.getByText('s4.el.shared.loadFailure.tryAgain')).toBeTruthy()
    })
    expect(screen.queryByText('-- Choose deck --')).toBeNull()
  })
})
