/**
 * A gap card saved from a failed decks read went into deck 1.
 *
 * `handleSaveCard` resolved its deck as `decksData?.decks?.[0]?.id ?? 1`. When `GET /api/decks`
 * failed there was no deck list, so the card was written into deck 1 - a deck the person never
 * chose, and one that may not exist. Nothing on the page said the read had failed, and the write's
 * own errors were swallowed, so the button looked like it worked.
 *
 * The save now refuses when no read names a deck: it retries the read once, then says the decks
 * could not be loaded with a retry of its own, and nothing is written.
 */
import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {} }),
  usePathname: () => '/feynman',
  useSearchParams: () => new URLSearchParams(''),
}))
vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}))

const { writes, report } = vi.hoisted(() => ({
  writes: [] as unknown[],
  report: {
    concept: 'Bayesian updating',
    wordCount: 12,
    sentenceCount: 2,
    syllableCount: 20,
    fleschReadingEase: 62,
    fleschKincaidGradeLevel: 6.2,
    isTwelveYearOldAccessible: true,
    jargonTerms: [],
    jargonDensity: 0,
    causalMarkerCount: 1,
    causalDensity: 0.5,
    explanatoryDepthScore: 72,
    initialConfidence: 4,
    ioedGap: 10,
    socraticProbes: [],
    suggestedGapCards: [
      {
        front: 'What is a prior?',
        back: 'The belief you hold before the evidence arrives.',
        reason: 'The explanation named the update but not the starting belief.',
        tags: ['feynman'],
      },
    ],
    summaryVerdict: 'mastery_clarity',
  },
}))

// The sweep's stub answers every route on the page; the decks read is made to fail and the card
// write is recorded rather than sent.
vi.mock('@/lib/transport', async () => {
  const real = await import('../../render-preview/sweep/stub-transport-full')
  const get = real.apiGet as (path: string, ...rest: unknown[]) => unknown
  const send = real.apiSend as (path: string, method: string, body?: unknown) => unknown
  return {
    ...real,
    apiGet: (path: string, ...rest: unknown[]) => {
      if (path === '/api/decks') {
        return Promise.reject(new Error('Request failed (500)'))
      }
      return get(path, ...rest)
    },
    apiSend: (path: string, method: string, body?: unknown) => {
      if (path.startsWith('/api/cognitive/feynman-eval')) {
        return Promise.resolve({ ok: true, report })
      }
      if (path.startsWith('/api/cards')) {
        writes.push(body)
        return Promise.resolve({ ok: true })
      }
      return send(path, method, body)
    },
  }
})

import FeynmanPage from '../../app/feynman/page'

function mount() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <FeynmanPage />
    </QueryClientProvider>,
  )
}

afterEach(() => {
  cleanup()
  writes.length = 0
})

describe('saving a gap card', () => {
  it('writes nothing and names the failed decks read instead of using deck 1', async () => {
    mount()

    fireEvent.click(screen.getByRole('button', { name: 'AI Dialogue' }))
    fireEvent.change(screen.getByPlaceholderText('e.g. Bayesian updating'), {
      target: { value: 'Bayesian updating' },
    })
    fireEvent.change(screen.getByPlaceholderText('Explain it plainly. Jargon will be questioned…'), {
      target: { value: 'You start with a guess and move it as evidence arrives.' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Analyze Readability/ }))

    fireEvent.click(await screen.findByRole('button', { name: /Add Card/ }))

    await waitFor(() => expect(document.body.textContent).toContain('your decks'))
    expect(writes).toEqual([])
  })
})
