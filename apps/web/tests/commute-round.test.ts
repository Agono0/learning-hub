/**
 * Partial-round saving for the audio commute (spec 46.04 MTC-404): the grades still owed to the
 * server, and the body that carries them. A grade must never be sent twice, because the route grades
 * each input through `executeReview`.
 */
import { describe, expect, it } from 'vitest'
import { partialRoundBody, shouldFlushPartial, unsavedInputs } from '../src/lib/commute-round'

const grade = (cardId: number) => ({ cardId, grade: 3, inputType: 'tap' as const })

describe('commute partial round', () => {
  it('owes everything before the first successful POST', () => {
    expect(unsavedInputs([grade(1), grade(2)], 0)).toHaveLength(2)
  })

  it('owes only the tail after a POST carried the rest', () => {
    const all = [grade(1), grade(2), grade(3)]
    expect(unsavedInputs(all, 2).map((g) => g.cardId)).toEqual([3])
  })

  it('owes nothing once every grade has been sent', () => {
    const all = [grade(1), grade(2)]
    expect(unsavedInputs(all, 2)).toEqual([])
    expect(shouldFlushPartial(all, 2)).toBe(false)
  })

  it('does not treat a nonsense count as a reason to resend', () => {
    const all = [grade(1)]
    expect(unsavedInputs(all, Number.NaN)).toHaveLength(1)
    expect(unsavedInputs(all, -4)).toHaveLength(1)
  })

  it('carries only the unsent grades, with their own count', () => {
    const body = partialRoundBody([grade(1), grade(2), grade(3)], 1, 125.4, 'gamma_40hz')
    expect(body).not.toBeNull()
    expect(body!.cardsReviewed).toBe(2)
    expect(body!.durationSeconds).toBe(125)
    expect(body!.sessionMode).toBe('commute')
    expect(body!.binauralMode).toBe('gamma_40hz')
    expect(body!.handsFreeInputs.map((g) => g.cardId)).toEqual([2, 3])
  })

  it('sends nothing when there is nothing owed', () => {
    expect(partialRoundBody([grade(1)], 1, 60, 'none')).toBeNull()
    expect(partialRoundBody([], 0, 60, 'none')).toBeNull()
  })
})

describe('partialRoundBody request id', () => {
  it('carries an id the route accepts, and mints a new one for each body', () => {
    const a = partialRoundBody([grade(1)], 0, 10, 'none')!
    const b = partialRoundBody([grade(1)], 0, 10, 'none')!
    expect(a.requestId.length).toBeGreaterThanOrEqual(8)
    expect(a.requestId.length).toBeLessThanOrEqual(64)
    expect(a.requestId).not.toBe(b.requestId)
  })
})
