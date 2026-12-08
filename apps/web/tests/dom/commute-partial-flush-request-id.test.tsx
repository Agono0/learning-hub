/**
 * A partial flush whose response was lost must resend the same request, not a new one (#2953).
 *
 * The page sends the grades it is holding when the tab is hidden. If that POST reaches the server and
 * the answer never comes back, the next hide runs the flush again. A body built fresh on the second
 * run carries a new request id, so the server cannot tell it from a new round and grades those cards a
 * second time. The id belongs to the window of grades the flush carries, not to the attempt to send
 * them: the second run must send the same body, id included.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const transport = vi.hoisted(() => ({
  apiGet: vi.fn(),
  apiSend: vi.fn(),
  bodies: [] as Array<Record<string, unknown>>,
}))

vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  return {
    ...actual,
    apiGet: (path: string, params?: Record<string, unknown>) => transport.apiGet(path, params),
    apiSend: (path: string, method: string, body?: unknown) => {
      if (body && typeof body === 'object') transport.bodies.push(body as Record<string, unknown>)
      return transport.apiSend(path, method, body)
    },
  }
})
vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({ t: (key: string) => key, locale: 'en', dir: 'ltr' }),
}))
vi.mock('@/lib/settings-store', () => ({
  useStoredSetting: (key: string) => (key === 'language.locale' ? 'en' : 1),
  readStoredSetting: () => undefined,
  writeStoredSetting: () => {},
}))
vi.mock('@/lib/useGsapReveal', () => ({ useGsapReveal: () => undefined }))
vi.mock('@/motion', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>()
  return {
    ...actual,
    MotionSurface: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
  }
})
// The studio is a separate engine with its own card order; this test is about the page's flush, so the
// stub grades a card on demand instead of playing audio.
vi.mock('@/components/AudioCommuteStudio', () => ({
  AudioCommuteStudio: ({ cards, onGradeCard }: { cards: Array<{ id: number }>; onGradeCard?: (id: number, grade: 1 | 2 | 3 | 4) => void }) => (
    <button type="button" onClick={() => onGradeCard?.(cards[0]!.id, 3)}>
      studio-grade
    </button>
  ),
}))

import AudioCommutePage from '../../app/audio-commute/page'

const cue = (cardId: number) => ({
  cardId,
  promptText: `prompt ${cardId}`,
  answerText: `answer ${cardId}`,
  pauseMs: 10,
})

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <AudioCommutePage />
    </QueryClientProvider>,
  )
}

const hide = async () => {
  await act(async () => {
    window.dispatchEvent(new Event('pagehide'))
  })
  await act(async () => {
    await Promise.resolve()
  })
}

beforeEach(() => {
  transport.bodies = []
  transport.apiGet.mockResolvedValue({ cues: [cue(1), cue(2), cue(3)] })
  // The first flush reaches the server and its answer is lost; the second is the retry.
  transport.apiSend.mockRejectedValueOnce(new Error('network lost')).mockResolvedValue({ ok: true })
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('a partial flush that has to be retried', () => {
  it('resends the same request id, so the cards it carries are graded once', async () => {
    mount()
    const grade = await screen.findByText('studio-grade')
    act(() => {
      grade.click()
    })
    act(() => {
      grade.click()
    })

    await hide()
    await hide()

    expect(transport.bodies.length).toBe(2)
    const [first, second] = transport.bodies
    expect(first!.handsFreeInputs).toHaveLength(2)
    expect(second!.requestId).toBe(first!.requestId)
  })
})
