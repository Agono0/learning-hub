import { describe, expect, it } from 'vitest'
import {
  CATALOGS,
  inspectLaneCatalogs,
  registerLaneCatalogs,
  registerWholeEnglish,
} from '../src/i18n/catalogs/registry'

/**
 * The lane registry merges every surface's English lane maps into one object. Before this guard, two
 * maps claiming one key merged and the second silently won, so a screen could print another lane's
 * sentence with nothing to notice it. These cases pin the three outcomes: add, shadow a core key,
 * and refuse a disagreement.
 */
describe('registerLaneCatalogs', () => {
  it('adds keys and marks the lane loaded', () => {
    registerLaneCatalogs({ 'conflict-add': { 'conflict.add': 'Added words' } })
    expect(CATALOGS.en!['conflict.add']).toBe('Added words')
  })

  it('accepts the same lane registered twice with the same words', () => {
    const map = { 'conflict.same': 'Same words' }
    registerLaneCatalogs({ 'conflict-same': map })
    expect(() => registerLaneCatalogs({ 'conflict-same': { ...map } })).not.toThrow()
    expect(CATALOGS.en!['conflict.same']).toBe('Same words')
  })

  it('refuses two maps for one lane that disagree, and names the lane and the key', () => {
    registerLaneCatalogs({ 'conflict-drift': { 'conflict.drift': 'First words' } })
    expect(() =>
      registerLaneCatalogs({ 'conflict-drift': { 'conflict.drift': 'Second words' } }),
    ).toThrow(/two maps for lane "conflict-drift" disagree on "conflict.drift"/)
    // The first words stay: the refusal happens before anything is merged.
    expect(CATALOGS.en!['conflict.drift']).toBe('First words')
  })

  it('refuses two lanes claiming one key with different words, and names both', () => {
    registerLaneCatalogs({ 'conflict-owner-a': { 'conflict.shared': 'From A' } })
    expect(() =>
      registerLaneCatalogs({ 'conflict-owner-b': { 'conflict.shared': 'From B' } }),
    ).toThrow(/lanes "conflict-owner-a" and "conflict-owner-b" both claim "conflict.shared"/)
    expect(CATALOGS.en!['conflict.shared']).toBe('From A')
  })

  it('lets two lanes share a key when they agree on the words', () => {
    registerLaneCatalogs({ 'conflict-agree-a': { 'conflict.agree': 'One sentence' } })
    expect(() =>
      registerLaneCatalogs({ 'conflict-agree-b': { 'conflict.agree': 'One sentence' } }),
    ).not.toThrow()
  })

  it('lets a lane shadow a core key, because a surface customising a shared string is the point', () => {
    registerWholeEnglish({ 'conflict.core': 'Core words' })
    expect(() =>
      registerLaneCatalogs({ 'conflict-shadow': { 'conflict.core': 'Surface words' } }),
    ).not.toThrow()
    expect(CATALOGS.en!['conflict.core']).toBe('Surface words')
  })

  it('catches two entries of one call that disagree, before merging either', () => {
    expect(() =>
      registerLaneCatalogs({
        'conflict-call-a': { 'conflict.call': 'From A' },
        'conflict-call-b': { 'conflict.call': 'From B' },
      }),
    ).toThrow(/both claim "conflict.call"/)
    expect(CATALOGS.en!['conflict.call']).toBeUndefined()
  })

  it('reports what a registration would do without changing the catalog', () => {
    registerWholeEnglish({ 'conflict.report.core': 'Core words' })
    const report = inspectLaneCatalogs({
      'conflict-report': {
        'conflict.report.new': 'New words',
        'conflict.report.core': 'Other words',
      },
    })
    expect(report.added).toEqual(['conflict.report.new'])
    expect(report.changed).toEqual([
      { key: 'conflict.report.core', from: 'Core words', to: 'Other words' },
    ])
    expect(report.conflicts).toEqual([])
    expect(CATALOGS.en!['conflict.report.new']).toBeUndefined()
    expect(CATALOGS.en!['conflict.report.core']).toBe('Core words')
  })

  it('does not let a whole catalog registered after a lane revert the lane words', () => {
    registerLaneCatalogs({ 'conflict-whole': { 'conflict.whole': 'Lane words' } })
    registerWholeEnglish({ 'conflict.whole': 'Stale words', 'conflict.whole.new': 'New words' })
    // The lane keeps its sentence; the key the lane does not own is written as before (#3799).
    expect(CATALOGS.en!['conflict.whole']).toBe('Lane words')
    expect(CATALOGS.en!['conflict.whole.new']).toBe('New words')
  })
})
