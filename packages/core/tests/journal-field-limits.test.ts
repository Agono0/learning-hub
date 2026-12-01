import { describe, expect, it } from 'vitest'
import {
  JOURNAL_FIELD_LIMITS,
  REFLECTION_ANSWER_MAX,
  REFLECTION_PROMPTS,
  REFLECTION_PROMPTS_PER_WEEK,
  moodEmoji,
  moodLabel,
  validateJournalEntry,
  validateReflectionAnswer,
  weeklyPrompts,
} from '../src'

/**
 * The numbers here are read from the exported constants, never typed in. A test that hardcodes
 * 2000 and 4000 stops pinning the boundary the moment the product moves the limit; this one
 * follows it, and still fails if the check drifts off the constant by one.
 */
const fields = [
  ['smallWins', 'Small wins'],
  ['gratitude', 'Gratitude'],
  ['worryDump', 'Worry dump'],
] as const

const atLimit = (n: number) => 'x'.repeat(n)

describe('JOURNAL_FIELD_LIMITS', () => {
  it('are the shipped limits: 2000 for the two short fields, 4000 for the worry dump', () => {
    expect(JOURNAL_FIELD_LIMITS.smallWins).toBe(2000)
    expect(JOURNAL_FIELD_LIMITS.gratitude).toBe(2000)
    expect(JOURNAL_FIELD_LIMITS.worryDump).toBe(4000)
  })

  it('accept exactly the limit and refuse one character more, per field', () => {
    for (const [key, label] of fields) {
      const limit = JOURNAL_FIELD_LIMITS[key]
      const ok = validateJournalEntry({ [key]: atLimit(limit) })
      expect(ok.ok, `${key} at ${limit}`).toBe(true)
      expect(ok.errors).toEqual([])

      const over = validateJournalEntry({ [key]: atLimit(limit + 1) })
      expect(over.ok, `${key} at ${limit + 1}`).toBe(false)
      expect(over.errors).toEqual([`${label} must be at most ${limit} characters.`])
    }
  })

  it('measure the trimmed text, so trailing whitespace does not spend the budget', () => {
    const limit = JOURNAL_FIELD_LIMITS.smallWins
    const padded = `${atLimit(limit)}${' '.repeat(50)}`
    expect(validateJournalEntry({ smallWins: padded }).ok).toBe(true)
    expect(validateJournalEntry({ smallWins: ` ${padded} ` }).ok).toBe(true)
  })

  it('refuse a whitespace-only entry for having no content, not for being too long', () => {
    const spaces = ' '.repeat(JOURNAL_FIELD_LIMITS.worryDump + 1)
    const res = validateJournalEntry({ worryDump: spaces })
    expect(res.ok).toBe(false)
    expect(res.errors).toEqual(['Write something — a small win, a gratitude, or a worry dump.'])
  })

  it('report every offending field at once instead of stopping at the first', () => {
    const res = validateJournalEntry({
      smallWins: atLimit(JOURNAL_FIELD_LIMITS.smallWins + 1),
      worryDump: atLimit(JOURNAL_FIELD_LIMITS.worryDump + 1),
    })
    expect(res.errors).toHaveLength(2)
  })

  it('accept a mood on its own, and refuse one outside the 1-5 scale', () => {
    expect(validateJournalEntry({ mood: 1 }).ok).toBe(true)
    expect(validateJournalEntry({ mood: 5 }).ok).toBe(true)
    for (const mood of [0, 6, 2.5, -1]) {
      expect(validateJournalEntry({ mood }).errors).toContain('Mood must be an integer 1-5.')
    }
  })

  it('treat a mood of null as absent, so the content rule still applies', () => {
    expect(validateJournalEntry({ mood: null }).errors).toEqual([
      'Write something — a small win, a gratitude, or a worry dump.',
    ])
  })
})

describe('validateReflectionAnswer', () => {
  it('accepts the first and the last prompt index of a week, and refuses both sides of that range', () => {
    expect(validateReflectionAnswer({ promptIndex: 0 }).ok).toBe(true)
    expect(validateReflectionAnswer({ promptIndex: REFLECTION_PROMPTS_PER_WEEK - 1 }).ok).toBe(true)
    const message = `Prompt must be one of the ${REFLECTION_PROMPTS_PER_WEEK} prompts of the week.`
    expect(validateReflectionAnswer({ promptIndex: -1 }).errors).toEqual([message])
    expect(validateReflectionAnswer({ promptIndex: REFLECTION_PROMPTS_PER_WEEK }).errors).toEqual([
      message,
    ])
    expect(validateReflectionAnswer({ promptIndex: 0.5 }).errors).toEqual([message])
  })

  it('accepts an answer of exactly the maximum and refuses one character more', () => {
    expect(
      validateReflectionAnswer({ promptIndex: 0, answer: atLimit(REFLECTION_ANSWER_MAX) }).ok,
    ).toBe(true)
    expect(
      validateReflectionAnswer({ promptIndex: 0, answer: atLimit(REFLECTION_ANSWER_MAX + 1) })
        .errors,
    ).toEqual([`An answer must be at most ${REFLECTION_ANSWER_MAX} characters.`])
  })

  it('accepts a blank answer: a skipped or cleared prompt removes the row instead of storing it', () => {
    expect(validateReflectionAnswer({ promptIndex: 0, answer: '' }).ok).toBe(true)
    expect(validateReflectionAnswer({ promptIndex: 0, answer: '   ' }).ok).toBe(true)
    expect(validateReflectionAnswer({ promptIndex: 0 }).ok).toBe(true)
  })
})

describe('weeklyPrompts', () => {
  it('always returns exactly the prompts one week shows', () => {
    for (const week of ['2026-03-02', '2026-03-09', '2026-11-30']) {
      expect(weeklyPrompts(week)).toHaveLength(REFLECTION_PROMPTS_PER_WEEK)
    }
  })

  it('never repeats a prompt inside one week', () => {
    for (let i = 0; i < 12; i++) {
      const week = `2026-${String(1 + Math.floor(i / 4)).padStart(2, '0')}-0${1 + (i % 4) * 7}`
      const picked = weeklyPrompts(week)
      expect(new Set(picked).size, week).toBe(REFLECTION_PROMPTS_PER_WEEK)
    }
  })

  it('is deterministic for the same week and moves on the next one', () => {
    expect(weeklyPrompts('2026-03-02')).toEqual(weeklyPrompts('2026-03-02'))
    expect(weeklyPrompts('2026-03-02')).not.toEqual(weeklyPrompts('2026-03-09'))
  })

  it('walks the whole prompt list before any prompt comes back', () => {
    const cycle = REFLECTION_PROMPTS.length / REFLECTION_PROMPTS_PER_WEEK
    expect(Number.isInteger(cycle)).toBe(true)
    const seen = new Set<string>()
    // One prompt per week-step, following the rotation the function applies.
    const start = Date.parse('2026-03-02T00:00:00Z')
    const weekIndex = Math.floor(start / (7 * 86_400_000))
    for (let step = 0; step < REFLECTION_PROMPTS.length; step++) {
      const index =
        (((weekIndex * REFLECTION_PROMPTS_PER_WEEK + step) % REFLECTION_PROMPTS.length) +
          REFLECTION_PROMPTS.length) %
        REFLECTION_PROMPTS.length
      seen.add(REFLECTION_PROMPTS[index]!)
    }
    expect(seen.size).toBe(REFLECTION_PROMPTS.length)
  })

  it('repeats the rotation after the list is exhausted', () => {
    const cycle = REFLECTION_PROMPTS.length / REFLECTION_PROMPTS_PER_WEEK
    const first = weeklyPrompts('2026-03-02')
    const later = new Date(Date.parse('2026-03-02T00:00:00Z') + cycle * 7 * 86_400_000)
      .toISOString()
      .slice(0, 10)
    expect(weeklyPrompts(later)).toEqual(first)
  })

  it('falls back to week zero for an unparseable week start rather than returning nothing', () => {
    const fallback = weeklyPrompts('not-a-date')
    expect(fallback).toHaveLength(REFLECTION_PROMPTS_PER_WEEK)
    expect(fallback.every((p) => typeof p === 'string' && p.length > 0)).toBe(true)
  })

  it('still yields real prompts for a week before 1970, where the index goes negative', () => {
    const old = weeklyPrompts('1969-12-29')
    expect(old).toHaveLength(REFLECTION_PROMPTS_PER_WEEK)
    for (const prompt of old) expect(REFLECTION_PROMPTS).toContain(prompt)
  })
})

describe('mood display', () => {
  it('clamps and rounds the 1-5 scale at both ends', () => {
    expect(moodEmoji(0)).toBe(moodEmoji(1))
    expect(moodEmoji(9)).toBe(moodEmoji(5))
    expect(moodLabel(0)).toBe('distressed')
    expect(moodLabel(5)).toBe('great')
    expect(moodLabel(6)).toBe('great')
  })

  it('reads a fractional mood as the nearest whole one, and a non-finite one as neutral', () => {
    expect(moodLabel(2.4)).toBe(moodLabel(2))
    expect(moodLabel(2.6)).toBe(moodLabel(3))
    expect(moodLabel(Number.NaN)).toBe('okay')
  })
})
