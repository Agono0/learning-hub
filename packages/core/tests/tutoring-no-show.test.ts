/** Repeated no-shows pause new requests (SOC-408 rule 5). Fake clock, no I/O. */
import { describe, expect, it } from 'vitest'
import { NO_SHOW_PAUSE_MS, NO_SHOW_WINDOW_MS, judgeRequestPause } from '../src/tutoring/no-show'

const DAY = 86_400_000
const NOW = Date.UTC(2026, 11, 20)

describe('judgeRequestPause', () => {
  it('does not pause on two no-shows', () => {
    expect(judgeRequestPause([NOW - DAY, NOW - 2 * DAY], NOW)).toEqual({ paused: false })
  })
  it('pauses on three in the window until 14 days after the latest', () => {
    const at = [NOW - 20 * DAY, NOW - 10 * DAY, NOW - 2 * DAY]
    expect(judgeRequestPause(at, NOW)).toEqual({
      paused: true,
      until: NOW - 2 * DAY + NO_SHOW_PAUSE_MS,
      count: 3,
    })
  })
  it('lifts once the latest is 14 days old', () => {
    const at = [NOW - 40 * DAY, NOW - 30 * DAY, NOW - NO_SHOW_PAUSE_MS]
    expect(judgeRequestPause(at, NOW)).toEqual({ paused: false })
  })
  it('does not count no-shows older than the window', () => {
    const at = [NOW - NO_SHOW_WINDOW_MS - DAY, NOW - 5 * DAY, NOW - 4 * DAY]
    expect(judgeRequestPause(at, NOW)).toEqual({ paused: false })
  })
})
