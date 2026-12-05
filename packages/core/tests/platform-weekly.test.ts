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

  it('pins what a DST week does: one offset means one hour of drift at an edge (rule 2)', () => {
    // A week that straddles a transition (clocks going back an hour inside the window). The
    // module takes a single offset, so it cannot model the transition itself: the window is
    // always seven 24-hour days from the offset it was given. Pinned here so the limitation is
    // visible rather than discovered later as a missing review.
    const beforeTransition = weekWindow(-180, new Date('2026-10-31T12:00:00.000Z'))
    const afterTransition = weekWindow(-120, new Date('2026-10-31T12:00:00.000Z'))
    expect(windowSpansDays(beforeTransition)).toBe(7)
    expect(windowSpansDays(afterTransition)).toBe(7)
    // The same local week, one hour apart in UTC: the caller's offset decides which hour.
    expect(Date.parse(afterTransition.fetchFrom) - Date.parse(beforeTransition.fetchFrom)).toBe(
      3_600_000,
    )
    expect(Date.parse(afterTransition.fetchUntil) - Date.parse(beforeTransition.fetchUntil)).toBe(
      3_600_000,
    )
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
