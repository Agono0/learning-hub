import { describe, expect, it } from 'vitest'
import { DEFAULT_MARKET_CATALOG } from '@learning-hub/core/world/catalog'
import {
  DRAWN_ACCESSORY_IDS,
  buildHeadphones,
  buildMug,
} from '../src/lib/three/character-accessories'
import { createLowPolyCharacter } from '../src/lib/three/LowPolyCharacter'

function meshCount(obj: { traverse: (f: (o: { type: string }) => void) => void }): number {
  let n = 0
  obj.traverse((o) => {
    if (o.type === 'Mesh') n++
  })
  return n
}

describe('catalog accessories all draw something', () => {
  const accessories = DEFAULT_MARKET_CATALOG.filter((i) => i.category === 'accessory')

  it('has a renderer for every sold accessory', () => {
    const missing = accessories.map((i) => i.id).filter((id) => !DRAWN_ACCESSORY_IDS.includes(id))
    expect(missing).toEqual([])
  })

  it('draws the headphones and the mug on the character', () => {
    const base = meshCount(
      createLowPolyCharacter({
        characterId: 'char_apprentice',
        headAccessory: null,
        handAccessory: null,
      }).group,
    )
    const phones = meshCount(
      createLowPolyCharacter({
        characterId: 'char_apprentice',
        headAccessory: 'head_headphones',
        handAccessory: null,
      }).group,
    )
    const mug = meshCount(
      createLowPolyCharacter({
        characterId: 'char_apprentice',
        headAccessory: null,
        handAccessory: 'hand_mug',
      }).group,
    )
    expect(phones).toBe(base + 3)
    expect(mug).toBe(base + 3)
  })

  it('builds the two accessories as non-empty groups', () => {
    expect(meshCount(buildHeadphones())).toBe(3)
    expect(meshCount(buildMug())).toBe(3)
  })
})
