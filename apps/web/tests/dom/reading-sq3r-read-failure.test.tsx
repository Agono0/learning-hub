/**
 * The SQ3R panel drew an empty session when the session read failed, and then wrote it back.
 *
 * `questions`, `reciteNotes` and `completedSteps` are local copies seeded from
 * `GET /api/reading/sq3r`. A failed read left them at their empty defaults, and the panel rendered
 * anyway: ticking a step sent `{ questions: [], reciteNotes: '' }` along with the step, and
 * `upsertSq3rSession` writes every field it receives. So one tick after a failed read cleared the
 * questions and notes of a session that had them.
 *
 * The panel is now withheld while that read has failed, and the save sends only the field the
 * action itself changes when the read has not answered.
 */
import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createAppTranslator } from '@/lib/app-translator'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {} }),
  usePathname: () => '/reading',
  useSearchParams: () => new URLSearchParams(''),
}))
vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}))

// The sweep's stub answers every route on the page; only the SQ3R session read is made to fail.
vi.mock('@/lib/transport', async () => {
  const real = await import('../../render-preview/sweep/stub-transport-full')
  const get = real.apiGet as (path: string, ...rest: unknown[]) => unknown
  return {
    ...real,
    apiGet: (path: string, ...rest: unknown[]) => {
      if (path.startsWith('/api/reading/sq3r')) {
        return Promise.reject(new Error('Request failed (500)'))
      }
      // The sweep's stub answers the document without a fragment, and the studio (where the study
      // modes live) only renders when the document read returns one.
      if (path === '/api/reading/1') {
        return Promise.resolve({
          source: { id: 1, title: 'The River and Its Delta', content: 'Rivers carry sediment.' },
          highlights: [],
          fragment: {
            text: 'Rivers carry sediment downstream.',
            nextPosition: 1,
            done: false,
            words: 4,
          },
        })
      }
      return get(path, ...rest)
    },
  }
})

import ReadingPage from '../../app/reading/page'

const t = createAppTranslator('en', 'latn')

function mount() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <ReadingPage />
    </QueryClientProvider>,
  )
}

afterEach(cleanup)

describe('the SQ3R panel', () => {
  it('says the session could not be read instead of drawing an empty one', async () => {
    mount()

    fireEvent.click(await screen.findByText('The River and Its Delta'))
    fireEvent.click(await screen.findByRole('tab', { name: new RegExp(t.t('l6rs.studyTab.sq3r')) }))

    const failure = await screen.findByTestId('localized-load-failure')
    expect(failure.textContent).toContain(t.t('failure.what.readingSession'))
    // The panel's own progress line is the thing that would have been drawn from the empty copy.
    expect(screen.queryByText(t.t('l6rs.sq3r.progress', { count: 0 }))).toBeNull()
  })
})
