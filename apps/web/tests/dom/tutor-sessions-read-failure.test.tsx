/**
 * The tutor's "Past sessions" disclosure is drawn from GET /api/ai/chat/sessions. When that read
 * failed the list fell through to its own empty state, so a reader with a year of past sessions was
 * told "No past sessions yet." These assert the failure is said with a retry, that the retry
 * re-reads and lists them, and that a read which answers still lists them.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const stub = vi.hoisted(() => ({ get: vi.fn(), send: vi.fn(), stream: vi.fn() }))

vi.mock('@/lib/transport', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/transport')>()
  return { ...original, apiGet: stub.get, apiSend: stub.send, apiStream: stub.stream }
})
vi.mock('@/components/TransportPanel', () => ({
  TransportPanel: () => null,
  useAiStatus: () => ({ data: { configured: true } }),
}))
import { en as enTutor } from '@learning-hub/core/i18n/catalogs/lanes/tutor-page'
import { en as enShared } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers'
import TutorPage from '../../app/tutor/page'

const HEADING = enTutor['tutorChat.sessions.heading']!
const NONE = enTutor['tutorChat.sessions.none']!
const TRY_AGAIN = enShared['s4.el.shared.loadFailure.tryAgain']!
const TITLE = 'Fractions review'

const sessions = { sessions: [{ id: 1, title: TITLE, createdAt: Date.UTC(2026, 11, 1, 16, 0) }] }

/** Only the session list varies here; the page's other reads answer with quiet shapes. */
function serve(sessionsRead: () => Promise<unknown>) {
  stub.get.mockImplementation(async (url: string) => {
    if (String(url).includes('/api/ai/chat/sessions')) return sessionsRead()
    if (String(url).includes('/api/notes')) return { notes: [] }
    if (String(url).includes('/api/curriculum')) return { tracks: [] }
    if (String(url).includes('/api/decks')) return { decks: [] }
    return {}
  })
  stub.send.mockResolvedValue({})
  stub.stream.mockResolvedValue(undefined)
}

beforeEach(() => {
  window.localStorage.clear()
})

const mount = async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <TutorPage />
    </QueryClientProvider>,
  )
  fireEvent.click(await screen.findByRole('button', { name: new RegExp(HEADING) }))
}

afterEach(() => {
  cleanup()
  stub.get.mockReset()
  stub.send.mockReset()
  stub.stream.mockReset()
})

describe('/tutor past sessions on a failed read', () => {
  it('says the read failed instead of saying there are no past sessions', async () => {
    serve(async () => {
      throw new Error('boom')
    })
    await mount()

    expect(await screen.findByTestId('localized-load-failure')).toBeTruthy()
    expect(screen.queryByText(NONE)).toBeNull()
  })

  it('offers a retry that re-reads and lists the sessions', async () => {
    let attempt = 0
    serve(async () => {
      attempt += 1
      if (attempt === 1) throw new Error('boom')
      return sessions
    })
    await mount()

    fireEvent.click(await screen.findByRole('button', { name: TRY_AGAIN }))

    expect(await screen.findByText(TITLE)).toBeTruthy()
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
    expect(screen.queryByText(NONE)).toBeNull()
  })

  it('lists the sessions when the read answers', async () => {
    serve(async () => sessions)
    await mount()

    expect(await screen.findByText(TITLE)).toBeTruthy()
    expect(screen.queryByText(NONE)).toBeNull()
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })
})
