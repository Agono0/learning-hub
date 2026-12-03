import { describe, expect, it } from 'vitest'
import { SETTINGS_REGISTRY, type SettingDef } from '../src/settings/registry'
import { explainSetting, previewFor, resetOne, sameValue } from '../src/discover/explain'

const fontScale = SETTINGS_REGISTRY.get('appearance.font-scale') as SettingDef
const motion = SETTINGS_REGISTRY.get('appearance.reduced-motion') as SettingDef

describe('per setting explanation', () => {
  it('carries the effect key and the declared default', () => {
    const row = explainSetting(fontScale, fontScale.default)
    expect(row.effectKey).toBe(fontScale.descriptionKey)
    expect(row.defaultValue).toBe(fontScale.default)
    expect(row.atDefault).toBe(true)
  })

  it('knows when a value has moved off the default', () => {
    expect(explainSetting(motion, !(motion.default as boolean)).atDefault).toBe(false)
  })

  it('offers a preview only where one can be drawn', () => {
    expect(previewFor(fontScale)).toBe('text')
    expect(previewFor(motion)).toBe('motion')
    expect(previewFor(SETTINGS_REGISTRY.get('privacy.telemetry') as SettingDef)).toBe('none')
  })

  it('resets one setting to its default', () => {
    expect(resetOne(fontScale)).toBe(fontScale.default)
  })

  it('compares list values by content', () => {
    expect(sameValue(['a', 'b'], ['a', 'b'])).toBe(true)
    expect(sameValue(['a'], ['a', 'b'])).toBe(false)
    expect(sameValue(true, ['true'])).toBe(false)
/**
 * Spec 10.36 (DBG-001/DBG-002): the explanation reads recorded rows and never recomputes. The test
 * pins two things — the chain's numbers equal the card and revlog fields they claim to come from, and
 * each state gets its own shape rather than a shared template with words swapped.
 */
import { describe, it, expect } from 'vitest'
import {
  CARD_STATE,
  explainCard,
  localDay,
  type ExplainCardRow,
  type ExplainInput,
  type ExplainReviewRow,
} from '../src/cards/explain'

const card = (over: Partial<ExplainCardRow> = {}): ExplainCardRow => ({
  id: 1,
  state: CARD_STATE.review,
  due: '2026-12-02T05:00:00.000Z',
  suspended: false,
  buryUntil: null,
  learningStep: 0,
  reps: 4,
  lapses: 1,
  lastReview: '2026-11-28T05:00:00.000Z',
  scheduledDays: 4,
  elapsedDays: 3,
  stability: 12.5,
  difficulty: 5.1,
  ...over,
})

const review = (over: Partial<ExplainReviewRow> = {}): ExplainReviewRow => ({
  rating: 3,
  reviewedAt: '2026-11-28T05:00:00.000Z',
  scheduledDays: 4,
  elapsedDays: 3,
  retrievability: 0.91,
  state: CARD_STATE.review,
  ...over,
})

const input = (over: Partial<ExplainInput> = {}): ExplainInput => ({
  card: card(),
  lastReview: review(),
  offsetMinutes: -120,
  nowIso: '2026-12-01T21:00:00.000Z',
  deckPausedUntil: null,
  schedulerVersion: 'fsrs-6',
  ...over,
})

describe('card explanation', () => {
  it('walks from the last grade to the due day, naming the field behind each number', () => {
    const out = explainCard(input())
    expect(out.verdict).toBe('not-due')
    const byField = (field: string) => out.steps.find((s) => s.field === field)

    expect(byField('revlog.rating')?.values).toMatchObject({ rating: 3 })
    expect(byField('revlog.scheduled_days')?.values).toMatchObject({ days: 4, elapsed: 3 })
    expect(byField('cards.due')?.values).toMatchObject({ day: '2026-12-02' })
    // Every step says where it came from, or says it is a rule rather than a number.
    expect(out.steps.every((s) => s.field !== undefined)).toBe(true)
  })

  it('says the card is due when the due day is today in the learner timezone', () => {
    const out = explainCard(input({ card: card({ due: '2026-12-01T04:00:00.000Z' }) }))
    expect(out.verdict).toBe('due')
    expect(out.steps.at(-1)?.key).toBe('l6.explain.dueToday')
  })

  it('explains a learning step as a step, not as an interval', () => {
    const out = explainCard(
      input({
        card: card({ state: CARD_STATE.learning, learningStep: 2, reps: 1 }),
        lastReview: review({ rating: 3, scheduledDays: 0 }),
      }),
    )
    expect(out.verdict).toBe('learning')
    expect(out.steps.some((s) => s.field === 'cards.learning_step')).toBe(true)
  })

  it('explains a suspended card as suspended, and never reaches the interval', () => {
    const out = explainCard(input({ card: card({ suspended: true }) }))
    expect(out.verdict).toBe('suspended')
    expect(out.steps).toHaveLength(1)
    expect(out.steps[0]?.field).toBe('cards.suspended')
  })

  it('explains a buried card as buried until its date', () => {
    const out = explainCard(input({ card: card({ buryUntil: '2026-12-03T00:00:00.000Z' }) }))
    expect(out.verdict).toBe('buried')
    expect(out.steps[0]?.field).toBe('cards.bury_until')
  })

  it('explains a paused deck before anything about the card', () => {
    const out = explainCard(input({ deckPausedUntil: '2026-12-20T00:00:00.000Z' }))
    expect(out.verdict).toBe('deck-paused')
    expect(out.steps[0]?.field).toBe('decks.paused_until')
  })

  it('explains a new card as having no history', () => {
    const out = explainCard(
      input({ card: card({ state: CARD_STATE.new, reps: 0, lastReview: null }), lastReview: null }),
    )
    expect(out.verdict).toBe('new')
    expect(out.steps[0]?.field).toBe('cards.reps')
  })

  it('places the due day on the learner day boundary, not on UTC', () => {
    // 23:30 UTC on the 1st is already the 2nd in Cairo (+2).
    expect(localDay('2026-12-01T23:30:00.000Z', -120)).toBe('2026-12-02')
    expect(localDay('2026-12-01T23:30:00.000Z', 0)).toBe('2026-12-01')
    // A bad timestamp is reported as unknown rather than guessed.
    expect(localDay('not-a-date', -120)).toBeNull()
  })

  it('says it cannot know rather than inventing an answer', () => {
    const out = explainCard(input({ card: card({ due: 'not-a-date' }), nowIso: 'not-a-date' }))
    expect(out.verdict).toBe('unknown')
    expect(out.steps.at(-1)?.key).toBe('l6.explain.notYet')
  })
})
