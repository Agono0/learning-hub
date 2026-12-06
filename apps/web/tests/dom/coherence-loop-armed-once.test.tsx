/**
 * The breathing pacer arms its animation loop once per start (#2205).
 *
 * The loop sets `elapsedMs` every frame, and `elapsedMs` used to sit in the effect's dependency
 * array. So every frame re-rendered the studio, the effect tore down and re-armed
 * `requestAnimationFrame`, and the loop was rebuilt about sixty times a second instead of being
 * armed once when the session starts. This test counts the scheduling instead of watching the orb:
 * a session that has run five frames must have armed six frames in total (the first one plus one
 * per frame) and cancelled none. Before the fix it armed eleven and cancelled five.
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

// The chime only plays on a phase change; the fake context keeps the loop's `void playPhaseChime()`
// from reaching a real Web Audio graph that happy-dom does not have.
vi.mock('@/lib/audio-graph', () => {
  const node = {
    type: 'sine',
    frequency: { setValueAtTime: () => {} },
    gain: {
      setValueAtTime: () => {},
      exponentialRampToValueAtTime: () => {},
    },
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

import { BreathingCoherenceStudio } from '../../src/components/BreathingCoherenceStudio'

/**
 * A frame clock the test drives by hand: `requestAnimationFrame` records the callback and hands
 * back an id, `cancelAnimationFrame` drops it, and `runFrames(n)` runs the newest pending callback
 * n times, the way a browser would.
 */
const clock = {
  scheduled: 0,
  cancelled: 0,
  pending: new Map<number, FrameRequestCallback>(),
  nextId: 0,
}

function installFrameClock() {
  clock.scheduled = 0
  clock.cancelled = 0
  clock.pending.clear()
  clock.nextId = 0
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
    clock.scheduled += 1
    clock.nextId += 1
    clock.pending.set(clock.nextId, cb)
    return clock.nextId
  })
  vi.stubGlobal('cancelAnimationFrame', (id: number) => {
    clock.cancelled += 1
    clock.pending.delete(id)
  })
}

function runFrames(count: number) {
  for (let i = 0; i < count; i += 1) {
    const newest = [...clock.pending.entries()].pop()
    if (!newest) throw new Error(`no frame armed for frame ${i + 1}`)
    const [id, cb] = newest
    clock.pending.delete(id)
    act(() => {
      cb(performance.now())
    })
  }
}

beforeEach(() => {
  window.localStorage.setItem('language.locale', 'en')
  installFrameClock()
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('BreathingCoherenceStudio animation loop', () => {
  it('arms one frame per frame and cancels none while a session runs', () => {
    render(<BreathingCoherenceStudio />)

    fireEvent.click(screen.getByRole('button', { name: 'Begin resonance' }))
    expect(clock.scheduled).toBe(1)

    runFrames(5)

    // Five frames ran, so the loop armed the sixth and nothing tore it down.
    expect(clock.scheduled).toBe(6)
    expect(clock.cancelled).toBe(0)
  })

  it('cancels the armed frame when the session is paused', () => {
    render(<BreathingCoherenceStudio />)

    fireEvent.click(screen.getByRole('button', { name: 'Begin resonance' }))
    runFrames(3)
    const armed = clock.scheduled

    fireEvent.click(screen.getByRole('button', { name: 'Pause' }))

    expect(clock.cancelled).toBe(1)
    expect(clock.scheduled).toBe(armed)
    expect(clock.pending.size).toBe(0)
  })
})
