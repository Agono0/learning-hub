/**
 * The night's record, and what the schedule is built on (spec 46.03 MTC-306, ARE-622 lane).
 *
 * Two defects on the TMR page, both of them about a number or a fact the page presented as
 * something it had measured:
 *
 * 1. The sleep-cue record is the one write the page makes, and its rejection was discarded
 *    (`.catch(() => undefined)`). A batch that never reached the server left `timesCuedSleep`
 *    short, and the next night's queue was built on that short history with nothing on screen
 *    to say so. The page now keeps the unsent ids and offers them again.
 * 2. The schedule was laid over a hard-coded eight hours with a hard-coded 0.5 difficulty and a
 *    35 dBA ceiling, in the same panel position as the page's measured figures. The plan payload
 *    already carries its own night length and ceiling, so those are used, and the inputs that are
 *    still defaults are named as defaults where the schedule is.
 *
 * The studio is stubbed to the props the page passes it, so what is asserted is what the page
 * hands the player, not what the player draws.
 */
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const apiGet = vi.fn(async (_path: string) => ({}) as Record<string, unknown>)
const apiSend = vi.fn(async (_path: string, _method: string, _body?: unknown) => ({}))

vi.mock('@/lib/transport', () => ({
  apiGet: (...args: unknown[]) => apiGet(...(args as [string])),
  apiSend: (...args: unknown[]) => apiSend(...(args as [string, string, unknown])),
}))
vi.mock('@/motion', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/motion')>()
  return {
    ...actual,
    MotionSurface: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
  }
})
vi.mock('@/lib/useGsapReveal', () => ({ useGsapReveal: () => ({ current: null }) }))
vi.mock('@/lib/audio-graph', () => ({ getSharedAudioContext: () => Promise.resolve({}) }))
vi.mock('@/components/TonightConsolidationPanel', () => ({ TonightConsolidationPanel: () => null }))
vi.mock('@/components/SleepConsolidationStudio', () => ({
  SleepConsolidationStudio: (props: {
    sleepHours?: number
    maxAcousticDba?: number
    onRecordSleepPlayback?: (ids: number[]) => void
  }) => (
    <div data-testid="studio-stub">
      <span data-testid="stub-sleep-hours">{String(props.sleepHours)}</span>
      <span data-testid="stub-ceiling">{String(props.maxAcousticDba)}</span>
      <button type="button" onClick={() => props.onRecordSleepPlayback?.([11, 12, 13])}>
        stub play
      </button>
    </div>
  ),
}))

import SleepTmrPage from '../../app/sleep-tmr/page'

const cue = {
  cardId: 11,
  earconSignature: { baseFrequency: 220, harmonicType: 'major_triad', durationMs: 800 },
  timesCuedAwake: 0,
  timesCuedSleep: 2,
}

function mount() {
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <SleepTmrPage />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  apiGet.mockReset()
  apiSend.mockReset()
  apiGet.mockImplementation(async (path: string) => {
    if (path === '/api/cognitive/tmr') {
      return { ok: true, plan: { targetAcousticDba: 41, sleepDurationHours: 6.5 } }
    }
    return { ok: true, cues: [cue] }
  })
  apiSend.mockResolvedValue({})
})

describe('the TMR night', () => {
  it('plays over the plan\u2019s own night length and ceiling, and names what is still a default', async () => {
    mount()

    await waitFor(() => expect(screen.getByTestId('stub-sleep-hours').textContent).toBe('6.5'))
    expect(screen.getByTestId('stub-ceiling').textContent).toBe('41')
    expect(screen.getByTestId('sleep-tmr-plan-basis').textContent).toContain('defaults')
    expect(screen.getByTestId('sleep-tmr-plan-basis').textContent).toContain('difficulty 0.5')
  })

  it('says a rejected playback record on the page, and sends the same ids again', async () => {
    apiSend.mockRejectedValueOnce(new Error('offline'))
    mount()

    fireEvent.click(await screen.findByRole('button', { name: 'stub play' }))

    await waitFor(() => expect(screen.getByTestId('sleep-tmr-unsaved')).toBeTruthy())
    expect(apiSend.mock.calls[0]).toEqual([
      '/api/audio/tmr/cues',
      'POST',
      { action: 'record_sleep_playback', playedCardIds: [11, 12, 13] },
    ])

    fireEvent.click(screen.getByTestId('sleep-tmr-unsaved-retry'))

    await waitFor(() => expect(apiSend).toHaveBeenCalledTimes(2))
    expect(apiSend.mock.calls[1]).toEqual([
      '/api/audio/tmr/cues',
      'POST',
      { action: 'record_sleep_playback', playedCardIds: [11, 12, 13] },
    ])
    await waitFor(() => expect(screen.queryByTestId('sleep-tmr-unsaved')).toBeNull())
  })
})
