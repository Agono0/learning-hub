/**
 * Reading session idle rules (spec 18.70, IDG-002 and IDG-003).
 *
 * The classification math itself is covered by tasks-idle.test.ts; these tests cover the reading
 * session built on it: silent counting under the ignore threshold, the Keep/Break/Discard
 * outcomes, the focus-mode suppression, the 30-minute unanswered timeout and the summary words
 * data. Test names match the spec's test plan.
 */
import { describe, expect, it } from 'vitest'
import {
  IDLE_ANSWER_TIMEOUT_MS,
  noteReaderActivity,
  readingSessionSummary,
  resolveReadingGap,
  startReadingSession,
  tickReadingSession,
} from '../src/reading-session'
import { en as l6en, ar as l6ar } from '../src/i18n/catalogs/lanes/l6-learning-capture'

const T0 = new Date('2026-12-01T10:00:00Z')
const later = (ms: number) => new Date(T0.getTime() + ms)

describe('reading session idle rules', () => {
  it('gap_1m_counted_no_prompt', () => {
    const s = startReadingSession(T0)
    const { session, prompted } = noteReaderActivity(s, later(60_000))
    expect(prompted).toBeNull()
    expect(session.countedMs).toBe(60_000)
    expect(session.pending).toBeNull()
  })

  it('gap_5m_keep_adds_5m', () => {
    const s = startReadingSession(T0)
    const held = noteReaderActivity(s, later(5 * 60_000))
    expect(held.prompted?.verdict).toBe('suggest-break')
    expect(held.session.countedMs).toBe(0) // held aside until answered
    const resolved = resolveReadingGap(held.session, 'assign')
    expect(resolved.countedMs).toBe(5 * 60_000)
    expect(resolved.pending).toBeNull()
  })

  it('gap_12m_discard_removes_10m', () => {
    const s = startReadingSession(T0)
    const held = noteReaderActivity(s, later(12 * 60_000))
    expect(held.prompted?.verdict).toBe('suggest-discard')
    const resolved = resolveReadingGap(held.session, 'discard')
    // The cap protects the day: exactly 10 minutes removed, the remaining 2 counted.
    expect(resolved.removedMs).toBe(10 * 60_000)
    expect(resolved.countedMs).toBe(2 * 60_000)
  })

  it('gap_5m_break_ends_at_last_activity', () => {
    const s = startReadingSession(T0)
    const held = noteReaderActivity(s, later(5 * 60_000))
    const resolved = resolveReadingGap(held.session, 'break')
    expect(resolved.endedAt).toBe(s.lastActivityAt)
    expect(resolved.countedMs).toBe(0)
  })

  it('focus_mode_no_prompt', () => {
    const s = startReadingSession(T0)
    const { session, prompted } = noteReaderActivity(s, later(30 * 60_000), {
      maxFocusActive: true,
    })
    expect(prompted).toBeNull()
    expect(session.pending).toBeNull()
    expect(session.countedMs).toBe(0) // focus mode counts only visible time
  })

  it('unanswered_30m_ends_at_last_activity', () => {
    const s = startReadingSession(T0)
    const held = noteReaderActivity(s, later(5 * 60_000))
    const stillWaiting = tickReadingSession(
      held.session,
      later(5 * 60_000 + IDLE_ANSWER_TIMEOUT_MS - 1),
    )
    expect(stillWaiting.endedAt).toBeNull()
    const ended = tickReadingSession(held.session, later(5 * 60_000 + IDLE_ANSWER_TIMEOUT_MS))
    expect(ended.endedAt).toBe(s.lastActivityAt)
    expect(ended.autoEnded).toBe(true)
    expect(ended.pending).toBeNull()
  })

  it('activity_during_pending_never_double_counts', () => {
    const s = startReadingSession(T0)
    const held = noteReaderActivity(s, later(5 * 60_000))
    const again = noteReaderActivity(held.session, later(6 * 60_000))
    expect(again.session).toBe(held.session) // frozen while the question is open
  })

  it('summary_words_counted_and_removed', () => {
    const s = startReadingSession(T0)
    let cur = noteReaderActivity(s, later(42 * 60_000)).session // pending (>= discard threshold)
    cur = resolveReadingGap(cur, 'discard') // 42m gap -> remove 10m, count 32m
    const summary = readingSessionSummary(cur)
    expect(summary).toEqual({ countedMin: 32, removedMin: 10 })
    // The UI words come from the L6 catalog and carry both numbers in both locales.
    expect(l6en['l6.idle.summary']).toContain('{counted}')
    expect(l6en['l6.idle.summary']).toContain('{removed}')
    expect(l6ar['l6.idle.summary']).toContain('{counted}')
    expect(l6ar['l6.idle.summary']).toContain('{removed}')
  })
})
