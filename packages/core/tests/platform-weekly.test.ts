import { describe, expect, it } from 'vitest'
import {
  DAY_MS,
  WEEK_DAYS,
  WEEKLY_RAW_SOURCES,
  cardLabel,
  isServerOnly,
  weekWindow,
  windowSpansDays,
} from '../src/platform-weekly'

describe('weekly review window (PLAT-975)', () => {
  it('covers seven local days ending today (rule 2)', () => {
    expect(DAY_MS).toBe(86_400_000)
    expect(WEEK_DAYS).toBe(7)
    const window = weekWindow(0, new Date('2026-12-02T10:00:00.000Z'))
    expect(window.weekEnd).toBe('2026-12-02')
    expect(window.fetchFrom).toBe('2026-11-26T00:00:00.000Z')
    expect(window.fetchUntil).toBe('2026-12-03T00:00:00.000Z')
    expect(windowSpansDays(window)).toBe(7)
  })

  it('shifts the ISO window to the local day boundary (rule 5, acceptance 1)', () => {
    const window = weekWindow(-120, new Date('2026-12-02T10:00:00.000Z'))
    expect(window.weekEnd).toBe('2026-12-02')
    expect(window.fetchFrom).toBe('2026-11-25T22:00:00.000Z')
    expect(window.fetchUntil).toBe('2026-12-02T22:00:00.000Z')
    expect(windowSpansDays(window)).toBe(7)
  })

  it('names the raw sources the layer gathers and leaves metrics to core (rules 2-3)', () => {
    expect(WEEKLY_RAW_SOURCES).toEqual([
      'revlog',
      'xp_events',
      'focus_sessions',
      'cards',
      'streaks',
    ])
    expect(isServerOnly()).toBe(true)
  })

  it('renders a card as one line whatever its format (rule 4)', () => {
    expect(cardLabel({ basic: { front: 'What is 2+2?', back: '4' } })).toBe('What is 2+2?')
    expect(cardLabel({ mcq: { question: 'Pick one', options: [], correctIndex: 0 } })).toBe(
      'Pick one',
    )
    expect(cardLabel({ typein: { question: 'Type it', acceptedAnswers: ['x'] } })).toBe('Type it')
    expect(cardLabel({ occlusion: { imageId: 1, rects: [] } })).toBe('Image occlusion')
  })
})
