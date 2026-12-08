/**
 * Which families the mixer's picker groups, and in what order.
 *
 * The order comes from the catalogue rather than from a list beside it. The picker's own list had
 * already diverged from `CATALOGUE_FAMILIES` by leaving `mechanical` out, so these assert the groups
 * a reader would see, not the shape of the filter.
 */
import { describe, expect, it } from 'vitest'
import { CATALOGUE_FAMILIES } from '@learning-hub/core/audio/catalogue'
import { SOUND_GENERATORS } from '@learning-hub/core/audio/generators'
import { soundFamilyOrder } from '../src/components/ambient/sound-family-order'

describe('soundFamilyOrder', () => {
  it('renders the catalogue order for the generators the mixer ships', () => {
    const order = soundFamilyOrder(SOUND_GENERATORS)
    const expected = CATALOGUE_FAMILIES.filter((family) =>
      SOUND_GENERATORS.some((generator) => generator.family === family),
    )
    expect(order).toEqual(expected)
    expect(order.length).toBeGreaterThan(1)
  })

  it('keeps every family a generator declares, so no sound is missing from the picker', () => {
    const order = new Set(soundFamilyOrder(SOUND_GENERATORS))
    for (const generator of SOUND_GENERATORS) {
      expect(order.has(generator.family)).toBe(true)
    }
  })

  it('drops a family that has no generator to show', () => {
    expect(soundFamilyOrder([{ family: 'tonal' }])).toEqual(['tonal'])
    expect(soundFamilyOrder([])).toEqual([])
  })
})
