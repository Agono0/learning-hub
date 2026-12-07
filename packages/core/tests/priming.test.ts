/**
 * The priming-session record: what the studio may store, and what a list of stored sessions adds up
 * to. No measurement of the body is in either.
 */
import { describe, expect, it } from 'vitest'
import {
  PRIMING_LIMITS,
  primingSessionInputSchema,
  summarizePrimingSessions,
  type PrimingSessionLike,
} from '../src/coherence/priming'

const valid = {
  protocol: 'resonance_0_1hz' as const,
  plannedSeconds: 120,
  practicedSeconds: 120,
  completedCycles: 12,
  taps: 3,
  startedAt: '2026-12-07T09:00:00.000Z',
  endedAt: '2026-12-07T09:02:00.000Z',
}

describe('primingSessionInputSchema', () => {
  it('accepts a session that reached its planned end', () => {
    const parsed = primingSessionInputSchema.parse(valid)
    expect(parsed.source).toBe('physiology')
    expect(parsed.practicedSeconds).toBe(120)
  })

  it('accepts the one-second shortfall the last frame can leave', () => {
    expect(() => primingSessionInputSchema.parse({ ...valid, practicedSeconds: 119 })).not.toThrow()
  })

  it('refuses a session that stopped well before its planned end', () => {
    const result = primingSessionInputSchema.safeParse({ ...valid, practicedSeconds: 60 })
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues.map((i) => i.path.join('.'))).toContain('practicedSeconds')
    }
  })

  it('refuses a practiced time past the planned end', () => {
    expect(primingSessionInputSchema.safeParse({ ...valid, practicedSeconds: 300 }).success).toBe(
      false,
    )
  })

  it('refuses an end before the start, and a protocol it does not know', () => {
    expect(
      primingSessionInputSchema.safeParse({
        ...valid,
        endedAt: '2026-12-07T08:59:00.000Z',
      }).success,
    ).toBe(false)
    expect(primingSessionInputSchema.safeParse({ ...valid, protocol: 'wim_hof' }).success).toBe(
      false,
    )
  })

  it('holds the stored numbers to their ranges', () => {
    expect(
      primingSessionInputSchema.safeParse({ ...valid, taps: PRIMING_LIMITS.taps.max + 1 }).success,
    ).toBe(false)
    expect(
      primingSessionInputSchema.safeParse({
        ...valid,
        plannedSeconds: PRIMING_LIMITS.plannedSeconds.min - 1,
        practicedSeconds: PRIMING_LIMITS.plannedSeconds.min - 1,
      }).success,
    ).toBe(false)
  })
})

describe('summarizePrimingSessions', () => {
  const row = (over: Partial<PrimingSessionLike> = {}): PrimingSessionLike => ({
    protocol: 'resonance_0_1hz',
    plannedSeconds: 120,
    practicedSeconds: 120,
    completedCycles: 12,
    endedAt: '2026-12-07T09:02:00.000Z',
    localDate: '2026-12-07',
    ...over,
  })

  it('counts sessions, time paced and cycles', () => {
    const summary = summarizePrimingSessions([
      row(),
      row({ practicedSeconds: 60, completedCycles: 6 }),
    ])
    expect(summary.sessions).toBe(2)
    expect(summary.pacedSeconds).toBe(180)
    expect(summary.pacedMinutes).toBe(3)
    expect(summary.cycles).toBe(18)
  })

  it('names the most recent session by its end instant, whatever order the rows arrive in', () => {
    const summary = summarizePrimingSessions([
      row({ endedAt: '2026-12-06T09:00:00.000Z', protocol: 'box_focus' }),
      row({ endedAt: '2026-12-07T09:00:00.000Z', protocol: 'calm_parasympathetic' }),
      row({ endedAt: '2026-12-05T09:00:00.000Z', protocol: 'energizing_gamma' }),
    ])
    expect(summary.lastEndedAt).toBe('2026-12-07T09:00:00.000Z')
    expect(summary.lastProtocol).toBe('calm_parasympathetic')
  })

  it('counts today on the reader’s own day key, and nothing on an empty list', () => {
    const summary = summarizePrimingSessions([row(), row({ localDate: '2026-12-06' })], {
      today: '2026-12-07',
    })
    expect(summary.todayCount).toBe(1)

    const empty = summarizePrimingSessions([])
    expect(empty).toMatchObject({
      sessions: 0,
      pacedSeconds: 0,
      pacedMinutes: 0,
      cycles: 0,
      lastEndedAt: null,
      lastProtocol: null,
    })
  })
})
