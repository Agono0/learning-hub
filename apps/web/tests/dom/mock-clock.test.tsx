/**
 * The mock exam countdown. Three things the old inline expression got wrong, each pinned here:
 * it read 20:60 at elapsed zero, it read 0:60 when the time was up, and it never moved unless
 * something else re-rendered the page, so a learner who sat still watched a frozen clock.
 */
import React from 'react'
import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MockClock, mockRemainingMs } from '../../src/components/MockClock'

const T0 = Date.UTC(2026, 11, 5, 10, 0, 0)

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(T0)
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const shown = () => screen.getByTestId('mock-clock').textContent

describe('MockClock', () => {
  it('elapsed zero reads 20:00, not 20:60', () => {
    render(<MockClock limitMinutes={20} startedAt={T0} />)
    expect(shown()).toBe('20:00')
  })

  it('elapsed the whole limit reads 0:00, not 0:60, and stays there past the end', () => {
    vi.setSystemTime(T0 + 20 * 60_000)
    render(<MockClock limitMinutes={20} startedAt={T0} />)
    expect(shown()).toBe('0:00')
    act(() => {
      vi.advanceTimersByTime(5_000)
    })
    expect(shown()).toBe('0:00')
  })

  it('advances with no other state change: the timer ticks on its own', () => {
    render(<MockClock limitMinutes={20} startedAt={T0} />)
    expect(shown()).toBe('20:00')
    act(() => {
      vi.advanceTimersByTime(1_000)
    })
    expect(shown()).toBe('19:59')
    act(() => {
      vi.advanceTimersByTime(59_000)
    })
    expect(shown()).toBe('19:00')
    act(() => {
      vi.advanceTimersByTime(1_000)
    })
    expect(shown()).toBe('18:59')
  })

  it('turns to the warning tone at two minutes left, not at 2:59', () => {
    vi.setSystemTime(T0 + 17 * 60_000 + 1_000) // 2:59 left
    render(<MockClock limitMinutes={20} startedAt={T0} />)
    expect(screen.getByTestId('mock-clock').className).not.toContain('text-danger-text')
    act(() => {
      vi.advanceTimersByTime(59_000) // 2:00 left
    })
    expect(screen.getByTestId('mock-clock').className).toContain('text-danger-text')
  })

  it('stops its timer when the clock unmounts', () => {
    const { unmount } = render(<MockClock limitMinutes={20} startedAt={T0} />)
    expect(vi.getTimerCount()).toBe(1)
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('mockRemainingMs', () => {
  it('is the limit before the start and never negative after the end', () => {
    expect(mockRemainingMs(20, T0, T0 - 5_000)).toBe(20 * 60_000)
    expect(mockRemainingMs(20, T0, T0 + 99 * 60_000)).toBe(0)
  })
})
