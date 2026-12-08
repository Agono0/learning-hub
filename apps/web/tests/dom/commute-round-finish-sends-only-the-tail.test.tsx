/**
 * A round that ends after a flush has saved part of it sends only the rest (#2953).
 *
 * The page saves the grades it is holding when the tab is hidden, and posts the round when the last
 * card is graded. Those two POSTs carry different request ids by design, one per body, so the
 * server's request-id claim cannot tell that a card in the second POST was already graded by the
 * first: the flush and the finish are two requests, and the server grades every input it is given.
 * A round that sent every grade again at the end would grade the flushed cards twice, which is two
 * reviews for one answer and a schedule advanced twice for it.
 *
 * The rule is the one the flush already follows: send the tail, the grades no POST has carried. Here
 * two of three cards are graded, the tab hides and that flush lands, the third card is graded and the
 * round ends, so the finishing POST must carry the third card alone. Without the tail it carries all
 * three, and the first two are graded a second time.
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
// The studio is a separate engine with its own card order. This test is about what the page posts
// when a round ends, so the stub grades the card it is told to and can end the round on demand.
vi.mock('@/components/AudioCommuteStudio', () => ({
  AudioCommuteStudio: ({
    cards,
    onGradeCard,
    onSessionFinish,
  }: {
    cards: Array<{ id: number }>
    onGradeCard?: (id: number, grade: 1 | 2 | 3 | 4) => void
    onSessionFinish?: () => void
  }) => (
    <>
      {cards.map((card, index) => (
        <button key={card.id} type="button" onClick={() => onGradeCard?.(card.id, 3)}>
          {`grade-${index + 1}`}
        </button>
      ))}
      <button type="button" onClick={() => onSessionFinish?.()}>
        finish
      </button>
    </>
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

const grade = async (index: number) => {
  const button = screen.getByText(`grade-${index}`)
  await act(async () => {
    button.click()
  })
}

beforeEach(() => {
  transport.bodies = []
  transport.apiGet.mockResolvedValue({ cues: [cue(1), cue(2), cue(3)] })
  transport.apiSend.mockResolvedValue({ ok: true })
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('a round that ends after a flush landed', () => {
  it('posts only the grades the flush did not carry', async () => {
    mount()
    await screen.findByText('grade-1')

    await grade(1)
    await grade(2)
    await hide()
    await grade(3)

    const finish = screen.getByText('finish')
    await act(async () => {
      finish.click()
    })
    await act(async () => {
      await Promise.resolve()
    })

    expect(transport.bodies).toHaveLength(2)
    const [flush, round] = transport.bodies
    expect((flush!.handsFreeInputs as unknown[]).length).toBe(2)
    expect((round!.handsFreeInputs as unknown[]).length).toBe(1)
    expect(round!.requestId).not.toBe(flush!.requestId)
  })
})
