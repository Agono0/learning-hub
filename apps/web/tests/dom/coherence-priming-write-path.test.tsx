/**
 * The write path, exercised rather than declared: the studio finishes a session, the host's record
 * hook posts it, and the history panel shows the row that came back.
 *
 * This is not the end-to-end proof - the transport is stubbed at its own boundary and the route is
 * never reached, so the end-to-end case is `scripts/route-smoke/priming-live.mjs` in CI. What this
 * does hold down is the thing that was missing when the feature was opened: that a finished session
 * reaches the endpoint with the pacer's real numbers, and that the panel the person sees afterwards
 * is fed by the write rather than by nothing.
 */
import React from 'react'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/motion', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/motion')>()
  return {
    ...actual,
    MotionSurface: ({ children }: { children?: React.ReactNode }) => <section>{children}</section>,
  }
})

vi.mock('@/lib/audio-graph', () => {
  const node = {
    type: 'sine',
    frequency: { setValueAtTime: () => {} },
    gain: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} },
    connect: () => {},
    start: () => {},
    stop: () => {},
  }
  const ctx = {
    currentTime: 0,
    destination: {},
    createOscillator: () => node,
    createGain: () => node,
  }
  return { getSharedAudioContext: () => Promise.resolve(ctx) }
})

/** The transport boundary. Everything above it is the app's own code. */
const posted: { path: string; method: string; body: Record<string, unknown> }[] = []
/** What the endpoint would hold after the write, which is what the read then returns. */
const stored: PrimingSessionView[] = []
/** A late write from the previous test must not land in this one's history. */
let runId = 0
vi.mock('@/lib/transport', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/transport')>()),
  apiSend: async (path: string, method: string, body: Record<string, unknown>) => {
    const at = runId
    posted.push({ path, method, body })
    // A macrotask, so the write lands after the panel's first read has settled: the same order as a
    // real page, where the read answers before the person finishes a two-minute session.
    await new Promise((resolve) => setTimeout(resolve, 10))
    if (at !== runId) return { session: { id: 'stale', ...body } }
    const row: PrimingSessionView = {
      id: `p${stored.length + 1}`,
      protocol: String(body.protocol),
      startedAt: '2026-12-07T09:00:00.000Z',
      endedAt: '2026-12-07T09:00:30.000Z',
      localDate: '2026-12-07',
      plannedSeconds: Number(body.plannedSeconds),
      practicedSeconds: Number(body.practicedSeconds),
      completedCycles: Number(body.completedCycles),
      taps: Number(body.taps),
      source: String(body.source),
    }
    stored.push(row)
    return { session: row }
  },
}))

import { primingSessionInputSchema } from '@learning-hub/core/coherence/priming'
import { en as s61 } from '@learning-hub/core/i18n/catalogs/lanes/s61-coherence-studio'
import { BreathingCoherenceStudio } from '../../src/components/BreathingCoherenceStudio'
import {
  PrimingHistoryPanel,
  type PrimingSessionView,
  type PrimingSummaryView,
} from '../../src/components/PrimingHistoryPanel'
import { usePrimingRecord } from '../../src/lib/use-priming-record'

const pending = new Map<number, FrameRequestCallback>()
let nextId = 0

function installFrameClock() {
  pending.clear()
  nextId = 0
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
    nextId += 1
    pending.set(nextId, cb)
    return nextId
  })
  vi.stubGlobal('cancelAnimationFrame', (id: number) => {
    pending.delete(id)
  })
}

function runFrames(count: number) {
  for (let i = 0; i < count; i += 1) {
    const newest = [...pending.entries()].pop()
    if (!newest) throw new Error(`no frame armed for frame ${i + 1}`)
    const [id, cb] = newest
    pending.delete(id)
    act(() => {
      cb(performance.now())
    })
  }
}

const START = Date.UTC(2026, 11, 7, 9, 0, 0)
let now = START

/**
 * The page's composition in a host: the studio records through the same hook /physiology uses, and
 * the panel is fed by a query on the same key, so the hook's invalidation is what makes the row
 * appear. Nothing here re-implements the page's logic; the pieces are the page's own.
 */
function Host() {
  const record = usePrimingRecord('physiology')
  const priming = useQuery<{ sessions: PrimingSessionView[]; summary: PrimingSummaryView | null }>({
    queryKey: ['priming'],
    queryFn: () => {
      if (stored.length === 0) return Promise.resolve({ sessions: [], summary: null })
      return Promise.resolve({
        sessions: [...stored],
        summary: {
          sessions: 1,
          pacedSeconds: 30,
          pacedMinutes: 1,
          cycles: 3,
          lastEndedAt: '2026-12-07T09:00:30.000Z',
          lastProtocol: 'resonance_0_1hz',
          todayCount: 1,
        },
      })
    },
  })
  return (
    <div>
      <BreathingCoherenceStudio
        targetDurationSeconds={30}
        onSessionComplete={record.record}
        recordState={record.state}
      />
      <PrimingHistoryPanel
        state={priming.isError ? 'failed' : priming.data ? 'ready' : 'loading'}
        sessions={priming.data?.sessions}
        summary={priming.data?.summary ?? undefined}
      />
    </div>
  )
}

beforeEach(() => {
  window.localStorage.setItem('language.locale', 'en')
  runId += 1
  posted.length = 0
  stored.length = 0
  now = START
  vi.spyOn(Date, 'now').mockImplementation(() => now)
  installFrameClock()
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('the priming write path', () => {
  it('posts the session the pacer finished, with the surface and the offset the host adds', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={client}>
        <Host />
      </QueryClientProvider>,
    )
    fireEvent.click(screen.getByRole('button', { name: s61['s61.coherence.begin'] }))
    now += 30_050
    runFrames(1)

    expect(posted).toHaveLength(1)
    expect(posted[0].path).toBe('/api/physio/priming')
    expect(posted[0].method).toBe('POST')
    expect(posted[0].body).toMatchObject({
      protocol: 'resonance_0_1hz',
      plannedSeconds: 30,
      practicedSeconds: 30,
      completedCycles: 3,
      taps: 0,
      source: 'physiology',
    })
    // Thirty seconds is the shortest session the route accepts (PRIMING_LIMITS.plannedSeconds.min),
    // so the body asserted here is one the schema would take rather than one it would 400.
    // The two instants are required by that schema, and they span the session the pacer ran.
    const started = Date.parse(String(posted[0].body.startedAt))
    const ended = Date.parse(String(posted[0].body.endedAt))
    expect(Number.isFinite(started)).toBe(true)
    expect(Math.round((ended - started) / 1000)).toBe(30)
    // The offset is the reader's, so the row lands on their own calendar day rather than UTC's.
    expect(typeof posted[0].body.tzOffset).toBe('number')
    // And the body is one the route's own schema accepts, held to that schema rather than to a copy
    // of its rules. The transport is stubbed here, so this is the only way the test can say the
    // write would not be turned away before it reached the store. It is also the assertion that
    // would have caught #6291, which deleted the protocol validator and left this body unparseable.
    const parsed = primingSessionInputSchema.safeParse(posted[0].body)
    expect(parsed.success, parsed.success ? '' : JSON.stringify(parsed.error.issues)).toBe(true)
  })

  it('shows the row that came back from the write, not an empty history', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const { container } = render(
      <QueryClientProvider client={client}>
        <Host />
      </QueryClientProvider>,
    )
    fireEvent.click(screen.getByRole('button', { name: s61['s61.coherence.begin'] }))
    now += 30_050
    runFrames(1)

    // The hook invalidates the `priming` query on success, so the panel refetches and renders the
    // row without the person doing anything.
    // Asserted on the raw text, with no bidi characters stripped: measured on this component, the
    // row is `Dec 7 · 1 min · 3 cycles` with plain Latin digits and no U+2068/U+2069 around them.
    // The live driver reads the page the same way, so an isolate appearing here would break it too
    // and this is where that should show up first.
    const text = () => container.textContent || ''
    await waitFor(() => expect(text()).toContain('1 min · 3 cycles'), { timeout: 3000 })
    expect(text()).toContain('Sessions: 1')
    expect(text()).not.toContain('No priming session recorded yet')
  })
})
