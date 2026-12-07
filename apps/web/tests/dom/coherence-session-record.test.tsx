/**
 * The studio's completion handler: a session that reaches its planned end hands the host exactly the
 * facts the pacer can vouch for, once, and a session that is reset hands it nothing.
 *
 * The numbers are the point. A pacer knows how long it ran, how many cycles it completed at the
 * protocol's cadence and how many taps were entered; it does not know a heart rate, and the payload
 * must not grow one. The last test pins the banner's honest wording when the host reports the write.
 */
import React from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/motion', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/motion')>()
  return {
    ...actual,
    MotionSurface: ({ children }: { children?: React.ReactNode }) => <section>{children}</section>,
  }
})

// The chime reaches a Web Audio graph happy-dom does not have; the loop's `void playPhaseChime()`
// must not throw on a phase change.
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

import { en as s61 } from '@learning-hub/core/i18n/catalogs/lanes/s61-coherence-studio'
import { BreathingCoherenceStudio } from '../../src/components/BreathingCoherenceStudio'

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

beforeEach(() => {
  window.localStorage.setItem('language.locale', 'en')
  now = START
  vi.spyOn(Date, 'now').mockImplementation(() => now)
  installFrameClock()
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('BreathingCoherenceStudio completion handler', () => {
  it('reports one session with the pacer’s own counts when the planned end is reached', () => {
    const onSessionComplete = vi.fn()
    render(
      <BreathingCoherenceStudio targetDurationSeconds={10} onSessionComplete={onSessionComplete} />,
    )

    fireEvent.click(screen.getByRole('button', { name: s61['s61.coherence.begin'] }))
    // Ten seconds of pacer at a ten-second cycle: one completed cycle, no taps.
    now += 10_050
    runFrames(1)

    expect(onSessionComplete).toHaveBeenCalledTimes(1)
    expect(onSessionComplete.mock.calls[0][0]).toMatchObject({
      protocol: 'resonance_0_1hz',
      plannedSeconds: 10,
      practicedSeconds: 10,
      completedCycles: 1,
      taps: 0,
    })
    // The payload is the whole record: no heart rate, HRV, coherence or readiness field exists to
    // send, and a field added here would be a measurement the studio cannot take.
    expect(Object.keys(onSessionComplete.mock.calls[0][0]).sort()).toEqual([
      'completedCycles',
      'endedAt',
      'plannedSeconds',
      'practicedSeconds',
      'protocol',
      'startedAt',
      'taps',
    ])
  })

  it('reports nothing for a session that was reset before its planned end', () => {
    const onSessionComplete = vi.fn()
    render(
      <BreathingCoherenceStudio targetDurationSeconds={10} onSessionComplete={onSessionComplete} />,
    )

    fireEvent.click(screen.getByRole('button', { name: s61['s61.coherence.begin'] }))
    runFrames(3)
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }))
    // A reset stops the loop, so no frame is armed to complete anything later.
    expect(pending.size).toBe(0)
    now += 20_000

    expect(onSessionComplete).not.toHaveBeenCalled()
  })

  it('counts the taps entered during the session', () => {
    const onSessionComplete = vi.fn()
    render(
      <BreathingCoherenceStudio targetDurationSeconds={10} onSessionComplete={onSessionComplete} />,
    )

    fireEvent.click(screen.getByRole('button', { name: s61['s61.coherence.begin'] }))
    const tap = screen.getByRole('button', { name: s61['s61.coherence.tap'] })
    fireEvent.click(tap)
    now += 1_000
    fireEvent.click(tap)
    now += 9_050
    runFrames(1)

    expect(onSessionComplete.mock.calls[0][0]).toMatchObject({ taps: 1 })
  })

  it('says the session was saved only when the host reports that it was', () => {
    const { rerender } = render(<BreathingCoherenceStudio targetDurationSeconds={10} />)
    fireEvent.click(screen.getByRole('button', { name: s61['s61.coherence.begin'] }))
    now += 10_050
    runFrames(1)
    expect(screen.queryByText(s61['s61.coherence.record.saved'])).toBeNull()

    rerender(<BreathingCoherenceStudio targetDurationSeconds={10} recordState="saved" />)
    expect(screen.getByText(s61['s61.coherence.record.saved'])).toBeTruthy()
  })

  it('renders the cycle count in the reader’s numerals, not always Latin', () => {
    // The count used to be a bare React number, so it stayed Latin whatever the stored preference
    // said. It goes through formatAppNumber now, which is what this reads back.
    // Stored settings are JSON, so a bare 'arab' would fail to parse and fall back to the default.
    window.localStorage.setItem('language.numerals', JSON.stringify('arab'))
    try {
      render(<BreathingCoherenceStudio targetDurationSeconds={10} />)
      fireEvent.click(screen.getByRole('button', { name: s61['s61.coherence.begin'] }))
      now += 10_050
      runFrames(1)

      const label = screen.getByText(s61['s61.coherence.stat.cycles'])
      const cell = label.closest('div')?.querySelector('p')
      expect(cell?.textContent).toContain('١')
    } finally {
      window.localStorage.removeItem('language.numerals')
    }
  })

  it('says a session could not be saved rather than staying silent about it', () => {
    render(<BreathingCoherenceStudio targetDurationSeconds={10} recordState="failed" />)
    fireEvent.click(screen.getByRole('button', { name: s61['s61.coherence.begin'] }))
    now += 10_050
    runFrames(1)
    expect(screen.getByRole('alert').textContent).toContain('could not be saved')
  })
})
