/**
 * Publishing from the owner's side (SOP-001 rule 5, FRS-001 rule 1).
 *
 * The ask is a value, not a dialog: these cases pin down when it is owed, that
 * the recorded yes stops it, and that a surface is never offered an action the
 * server would refuse.
 */
import { describe, expect, it } from 'vitest'
import { FormError } from '../src/forms/model'
import {
  assertPublishable,
  confirmOpenEnded,
  needsOpeningAsk,
  ownerActionFor,
  OPENING_CONFIRMED_KEY,
} from '../src/forms/publish'

describe('the open-ended ask (SOP-001 rule 5)', () => {
  it('is owed when there is no moment and no recorded yes', () => {
    expect(needsOpeningAsk({}, null)).toBe(true)
    expect(needsOpeningAsk({ openingConfirmed: false }, null)).toBe(true)
  })

  it('is not owed once a moment exists or the owner said yes', () => {
    expect(needsOpeningAsk({}, '2026-12-05T07:00:00.000Z')).toBe(false)
    expect(needsOpeningAsk({ openingConfirmed: true }, null)).toBe(false)
  })

  it('records the yes without touching the other settings', () => {
    const before = { language: 'ar', timezone: 'Africa/Cairo' }
    const after = confirmOpenEnded(before)
    expect(after[OPENING_CONFIRMED_KEY]).toBe(true)
    expect(after.language).toBe('ar')
    expect(after.timezone).toBe('Africa/Cairo')
    expect(needsOpeningAsk(after, null)).toBe(false)
    // The input is not mutated: a settings write is a new object.
    expect(before).not.toHaveProperty(OPENING_CONFIRMED_KEY)
  })
})

describe('the action a state allows (FRS-001 rule 1)', () => {
  it('offers one action per state and none for an unknown one', () => {
    expect(ownerActionFor('draft')).toBe('publish')
    expect(ownerActionFor('published')).toBe('close')
    expect(ownerActionFor('closed')).toBe('reopen')
    expect(ownerActionFor('broken')).toBe('fix')
    expect(ownerActionFor('something-else')).toBeNull()
  })

  it('refuses to publish a form with no fields', () => {
    expect(() => assertPublishable(0)).toThrow(FormError)
    expect(() => assertPublishable(1)).not.toThrow()
  })
})
