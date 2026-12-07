import { describe, expect, it } from 'vitest'
import { queryKeys } from '@/lib/query-keys'

// The factory claims to produce exactly the literals already used across the app, so a refactor
// from ['decks'] to queryKeys.decks changes no cache key. These pin those literals.
describe('queryKeys', () => {
  it('flat keys are the plain one-element arrays callers used before', () => {
    expect(queryKeys.decks).toEqual(['decks'])
    expect(queryKeys.settings).toEqual(['settings'])
    expect(queryKeys.dashboard).toEqual(['dashboard'])
    expect(queryKeys.focus).toEqual(['focus'])
    expect(queryKeys.notes).toEqual(['notes'])
    expect(queryKeys.quests).toEqual(['quests'])
  })

  it('workload.all is the prefix of every other workload key (invalidate-by-root works)', () => {
    const root = queryKeys.workload.all
    expect(root).toEqual(['workload'])
    expect(queryKeys.workload.forDeck(3)[0]).toBe(root[0])
    expect(queryKeys.workload.forecast(14, 'all')[0]).toBe(root[0])
  })

  it('forDeck keeps an undefined deck as an explicit second slot', () => {
    expect(queryKeys.workload.forDeck(7)).toEqual(['workload', 7])
    expect(queryKeys.workload.forDeck()).toEqual(['workload', undefined])
  })

  it('forecast orders days before deck and accepts "all"', () => {
    expect(queryKeys.workload.forecast(30, 4)).toEqual(['workload', 30, 4])
    expect(queryKeys.workload.forecast(30, 'all')).toEqual(['workload', 30, 'all'])
  })
})
