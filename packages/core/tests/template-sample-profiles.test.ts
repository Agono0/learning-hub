import { describe, expect, it } from 'vitest'
import { SAMPLE_PROFILES, sampleSource } from '../src/template-runtime'

describe('sample learner profiles (VTB-220 rule 4)', () => {
  it('offers the three profiles the spec names', () => {
    expect(SAMPLE_PROFILES.map((p) => p.id)).toEqual(['empty', 'new', 'heavy'])
  })

  it('the new learner has ten cards due, the heavy one five hundred', () => {
    const fresh = sampleSource('new')('reviews.dueToday', {})
    const heavy = sampleSource('heavy')('reviews.dueToday', {})
    expect(fresh).toEqual({ status: 'ok', value: 10 })
    expect(heavy).toEqual({ status: 'ok', value: 500 })
  })

  it('the empty profile answers empty, so a widget shows its empty state not a zero', () => {
    for (const id of ['reviews.dueToday', 'streak.current', 'deck.accuracy'])
      expect(sampleSource('empty')(id, {})).toEqual({ status: 'empty' })
  })

  it('an unknown source is an error, never a made-up value', () => {
    expect(sampleSource('new')('nope.nothing', {})).toEqual({ status: 'error' })
  })
})
