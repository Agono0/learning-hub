/** A lane registered with no words is not loaded, so its chunk is still fetched (#3802). */
import { describe, expect, it } from 'vitest'
import { isLaneLoaded, registerLaneCatalogs } from '../src/i18n/catalogs/registry'

describe('registerLaneCatalogs', () => {
  it('does not mark a lane loaded when its map is empty', () => {
    registerLaneCatalogs({ 'zz-empty-lane': {} })
    expect(isLaneLoaded('zz-empty-lane')).toBe(false)
  })

  it('marks a lane loaded once it carries words', () => {
    registerLaneCatalogs({ 'zz-full-lane': { 'zz.key': 'A word' } })
    expect(isLaneLoaded('zz-full-lane')).toBe(true)
  })

  it('lets a later non-empty registration load a lane that first came empty', () => {
    registerLaneCatalogs({ 'zz-late-lane': {} })
    registerLaneCatalogs({ 'zz-late-lane': { 'zz.late': 'Later' } })
    expect(isLaneLoaded('zz-late-lane')).toBe(true)
  })
})
