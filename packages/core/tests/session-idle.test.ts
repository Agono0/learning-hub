import { describe, expect, it } from 'vitest'
import {
  IDLE_DISCARD_MS,
  IDLE_IGNORE_MS,
  UNANSWERED_END_MS,
  answerIdle,
  idlePrompt,
  pageIdleMs,
  resolveIdleMs,
  summaryWords,
  unansweredEndsAt,
} from '../src/sessions/idle'
import { classifyIdle } from '../src/tasks/idle'

const MIN = 60_000
const session = { countedMs: 10 * MIN, removedMs: 0, lastActivityAt: 1_000 }

describe('idle handling for reading sessions (18.70 IDG-001..003)', () => {
  it('uses the task thresholds rather than a second set', () => {
    expect(IDLE_IGNORE_MS).toBe(120_000)
    expect(IDLE_DISCARD_MS).toBe(600_000)
    expect(classifyIdle(119_999).verdict).toBe('active')
    expect(classifyIdle(120_000).verdict).toBe('suggest-break')
    expect(classifyIdle(600_000).verdict).toBe('suggest-discard')
  })

  it('gap_1m_counted_no_prompt', () => {
    const prompt = idlePrompt(1 * MIN)
    expect(prompt.show).toBe(false)
    expect(prompt.buttons).toEqual([])
    const outcome = answerIdle(session, 'keep', 1 * MIN, prompt.classification)
    // Keep on a gap under the threshold is not a case the screen shows, but the
    // arithmetic still holds: the gap counts.
    expect(outcome.countedMs).toBe(11 * MIN)
  })

  it('gap_5m_keep_adds_5m', () => {
    const prompt = idlePrompt(5 * MIN)
    expect(prompt.show).toBe(true)
    expect(prompt.classification.verdict).toBe('suggest-break')
    expect(prompt.buttons).toEqual(['keep', 'break', 'discard'])
    const outcome = answerIdle(session, 'keep', 5 * MIN, prompt.classification)
    expect(outcome.countedMs).toBe(15 * MIN)
    expect(outcome.removedMs).toBe(0)
    expect(outcome.endedAt).toBeNull()
  })

  it('gap_12m_discard_removes_10m', () => {
    const prompt = idlePrompt(12 * MIN)
    expect(prompt.show).toBe(true)
    expect(prompt.classification.verdict).toBe('suggest-discard')
    // Discard is offered first, but the focused button stays Keep.
    expect(prompt.buttons).toEqual(['discard', 'keep', 'break'])
    expect(prompt.defaultFocus).toBe('keep')
    const outcome = answerIdle(session, 'discard', 12 * MIN, prompt.classification)
    expect(outcome.countedMs).toBe(0)
    expect(outcome.removedMs).toBe(10 * MIN)
    expect(summaryWords(outcome)).toEqual({
      key: 'l7h.idle.summary',
      params: { counted: '0', removed: '10' },
    })
  })

  it('a break ends the session at the last activity', () => {
    const prompt = idlePrompt(5 * MIN)
    const outcome = answerIdle(session, 'break', 5 * MIN, prompt.classification)
    expect(outcome.countedMs).toBe(10 * MIN)
    expect(outcome.endedAt).toBe(session.lastActivityAt)
  })

  it('focus_mode_no_prompt', () => {
    expect(idlePrompt(20 * MIN, { focusMode: true }).show).toBe(false)
    expect(idlePrompt(20 * MIN, { examMode: true }).show).toBe(false)
    expect(idlePrompt(20 * MIN, { focusMode: false }).show).toBe(true)
  })

  it('dialog_default_focus_keep', () => {
    // Enter never discards, whatever the suggestion.
    expect(idlePrompt(5 * MIN).defaultFocus).toBe('keep')
    expect(idlePrompt(30 * MIN).defaultFocus).toBe('keep')
  })

  it('dialog_states_minutes', () => {
    expect(idlePrompt(12 * MIN).sentence).toEqual({
      key: 'l7h.idle.sentence',
      params: { minutes: '12' },
    })
    // Rounding never says "away for 0 minutes".
    expect(idlePrompt(30_000).sentence.params.minutes).toBe('1')
  })

  it('hidden_10s_counts_idle', () => {
    const now = 100_000
    // Hidden for 9 seconds: not yet idle by the visibility rule.
    expect(pageIdleMs({ lastActivityAt: now - 2_000, hiddenSince: now - 9_000 }, now)).toBe(2_000)
    // Hidden for 30 seconds: idle since it was hidden.
    expect(pageIdleMs({ lastActivityAt: now - 2_000, hiddenSince: now - 30_000 }, now)).toBe(30_000)
  })

  it('unavailable_falls_back_to_page_signal', () => {
    expect(resolveIdleMs({ idle_ms: 0, available: false }, 45_000)).toBe(45_000)
    expect(resolveIdleMs({ idle_ms: Number.NaN, available: true }, 45_000)).toBe(45_000)
    expect(resolveIdleMs({ idle_ms: 5_000, available: true }, 45_000)).toBe(5_000)
  })

  it('an unavailable read never counts as zero idle', () => {
    const idle = resolveIdleMs({ idle_ms: 0, available: false }, 7 * MIN)
    const prompt = idlePrompt(idle)
    // The dialog suggests; it never discards on a signal this weak.
    expect(prompt.classification.verdict).toBe('suggest-break')
    expect(prompt.buttons).toEqual(['keep', 'break', 'discard'])
  })

  it('unanswered_30m_ends_at_last_activity', () => {
    const askedAt = 1_000
    expect(UNANSWERED_END_MS).toBe(30 * MIN)
    expect(unansweredEndsAt(askedAt, false, askedAt + 29 * MIN)).toBeNull()
    expect(unansweredEndsAt(askedAt, false, askedAt + 30 * MIN)).toBe(askedAt)
    expect(unansweredEndsAt(askedAt, true, askedAt + 60 * MIN)).toBeNull()
  })

  it('summary_words_counted_and_removed', () => {
    expect(summaryWords({ countedMs: 42 * MIN, removedMs: 10 * MIN })).toEqual({
      key: 'l7h.idle.summary',
      params: { counted: '42', removed: '10' },
    })
  })
})
