/**
 * /curriculum: a failed tracks read left the rail loading for good.
 *
 * The tracks rail is drawn from `GET /api/curriculum`, and its "no courses yet" line is gated on the
 * answer, so a read that failed drew neither the line nor the list. What it drew instead was the
 * skeleton: `{!tree && …}` is true for a read that has not answered **and** for one that failed, so
 * the rail showed two placeholder cards forever and the page looked like it was still reading the
 * curriculum. Nothing on screen named the read or offered it again.
 *
 * A failed read now says so with a retry, the skeleton draws only while the read is genuinely in
 * flight, and a retry that answers draws the tracks.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createAppTranslator } from '@/lib/app-translator'

const fx = vi.hoisted(() => ({
  mode: { tree: 'fail' as 'fail' | 'ok' },
  track: {
    id: 1,
    title: 'Delta Geography',
    emoji: '🌊',
    description: null,
    courses: [{ id: 1, title: 'River Systems', units: [] }],
  },
}))

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(''),
  useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {}, prefetch: () => {} }),
  usePathname: () => '/curriculum',
}))

// Only the tracks read varies here; every other route on the page answers.
vi.mock('@/lib/transport', () => ({
  apiGet: vi.fn((url: string) => {
    if (url === '/api/curriculum') {
      return fx.mode.tree === 'fail'
        ? Promise.reject(new Error('HTTP 500: {"error":"boom"}'))
        : Promise.resolve({ tracks: [fx.track] })
    }
    return Promise.resolve({
      exam: null,
      plan: null,
      tracks: [],
      courses: [],
      skills: [],
      radar: null,
      recommendations: [],
      sources: [],
    })
  }),
  apiSend: () => Promise.resolve({ ok: true }),
}))

import CurriculumPage from '../../app/curriculum/page'

const t = createAppTranslator('en', 'latn')

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <CurriculumPage />
    </QueryClientProvider>,
  )
}

/** The rail under the "Tracks" label: where the skeletons and the list both live. */
function rail(): HTMLElement {
  return screen.getByText(t.t('cls.mock.tracks'), { selector: 'div.label' })
    .parentElement as HTMLElement
}

afterEach(() => {
  cleanup()
  fx.mode.tree = 'fail'
})

describe('/curriculum tracks rail', () => {
  it('says the curriculum could not be read instead of loading forever', async () => {
    mount()

    const failure = await screen.findByTestId('localized-load-failure')
    expect(failure.textContent).toContain(t.t('failure.what.curriculum'))
    // The skeleton is the thing the failed read used to leave behind.
    expect(rail().querySelectorAll('.animate-pulse')).toHaveLength(0)
    // And the empty claim is still only ever an answer.
    expect(screen.queryByText(t.t('cls.mock.noCourses'))).toBeNull()
  })

  it('re-reads and draws the tracks when the retry answers', async () => {
    mount()

    await screen.findByTestId('localized-load-failure')
    fx.mode.tree = 'ok'
    fireEvent.click(screen.getByRole('button', { name: t.t('s4.failure.retry') }))

    expect(await screen.findByText('Delta Geography')).toBeTruthy()
    await waitFor(() => expect(screen.queryByTestId('localized-load-failure')).toBeNull())
  })
})
