/**
 * Vacation mode (spec 10.48, VAC-001): one switch, every deck paused through the ordinary per-deck
 * pause, a longer pause kept, and ending early resuming exactly what it set.
 */
import { describe, expect, it } from 'vitest'
import { planEndVacation, planVacation, vacationSize } from '../src/decks/vacation'

const TODAY = '2026-12-01'

describe('taking the vacation switch', () => {
  it('needs a return day, like any pause', () => {
    expect(planVacation({ returnDate: '', today: TODAY, decks: [] })).toEqual({
      ok: false,
      refusal: 'date_required',
    })
    expect(planVacation({ returnDate: '2026-11-01', today: TODAY, decks: [] })).toEqual({
      ok: false,
      refusal: 'date_already_past',
    })
  })

  it('pauses every deck that is not paused, all to the same day', () => {
    const res = planVacation({
      returnDate: '2026-12-15',
      today: TODAY,
      decks: [
        { deckId: 1, pausedUntil: null },
        { deckId: 2, pausedUntil: null },
      ],
    })
    expect(res.ok).toBe(true)
    if (!res.ok) return
    expect(res.plan.pauses).toEqual([
      { deckId: 1, until: '2026-12-15' },
      { deckId: 2, until: '2026-12-15' },
    ])
    expect(res.plan.kept).toEqual([])
  })

  it('never shortens a pause the learner already set for longer', () => {
    const res = planVacation({
      returnDate: '2026-12-10',
      today: TODAY,
      decks: [
        { deckId: 1, pausedUntil: '2026-12-20' },
        { deckId: 2, pausedUntil: '2026-12-05' },
        { deckId: 3, pausedUntil: null },
      ],
    })
    if (!res.ok) throw new Error('expected a plan')
    expect(res.plan.kept).toEqual([{ deckId: 1, until: '2026-12-20' }])
    expect(res.plan.pauses.map((p) => p.deckId)).toEqual([2, 3])
    expect(vacationSize(res.plan)).toEqual({ decks: 2, kept: 1 })
  })
})

describe('ending it early', () => {
  it('resumes exactly the decks it paused, and leaves a longer pause alone', () => {
    const decks = [
      { deckId: 1, pausedUntil: '2026-12-10' },
      { deckId: 2, pausedUntil: '2026-12-10' },
      { deckId: 3, pausedUntil: '2026-12-20' },
      { deckId: 4, pausedUntil: null },
    ]
    expect(planEndVacation({ returnDate: '2026-12-10', decks })).toEqual([1, 2])
  })

  it('resumes nothing when no deck carries the return day', () => {
    expect(
      planEndVacation({ returnDate: '2026-12-10', decks: [{ deckId: 1, pausedUntil: null }] }),
    ).toEqual([])
  })
})
