/**
 * The order the mixer's picker groups its sound families in.
 *
 * `CATALOGUE_FAMILIES` (`packages/core/src/audio/catalogue.ts`) declares the families once, and it
 * carries `mechanical` as well: a family the catalogue has and the generator set does not have yet.
 * This surface kept its own `FAMILY_ORDER` list beside it, and the two had already diverged, because
 * the local list left `mechanical` out. A mechanical generator would have been dropped from the
 * picker's grouping with nothing failing to say so.
 *
 * The order is the catalogue's. This module only drops the families that have no generator to show,
 * so a new family appears in the picker the moment its first generator does.
 */
import { CATALOGUE_FAMILIES } from '@learning-hub/core/audio/catalogue'
import type { SoundFamily } from '@learning-hub/core/audio/generators/types'

export function soundFamilyOrder(generators: readonly { family: SoundFamily }[]): SoundFamily[] {
  const present = new Set<SoundFamily>(generators.map((generator) => generator.family))
  return CATALOGUE_FAMILIES.filter((family): family is SoundFamily =>
    present.has(family as SoundFamily),
  )
}
