import { describe, expect, it } from 'vitest'
import { DEFAULT_MARKET_CATALOG, equipSlotError, slotOf } from '../src/world'

describe('equipSlotError', () => {
  it('accepts every accessory in its own slot and every companion', () => {
    for (const item of DEFAULT_MARKET_CATALOG) {
      const slot = slotOf(item)
      if (slot) expect(equipSlotError(slot, item.id, DEFAULT_MARKET_CATALOG)).toBeNull()
    }
  })
  it('refuses a hat in the hand slot and a handheld on the head', () => {
    expect(equipSlotError('hand', 'head_straw_hat', DEFAULT_MARKET_CATALOG)).toBe(
      'Straw Field Hat does not fit the hand slot',
    )
    const handItem = DEFAULT_MARKET_CATALOG.find((i) => slotOf(i) === 'hand')!
    expect(equipSlotError('head', handItem.id, DEFAULT_MARKET_CATALOG)).toContain('head slot')
  })
  it('refuses a companion as an accessory and an accessory as the companion', () => {
    expect(equipSlotError('head', 'comp_fox', DEFAULT_MARKET_CATALOG)).toContain('head slot')
    expect(equipSlotError('companion', 'head_straw_hat', DEFAULT_MARKET_CATALOG)).toContain(
      'companion slot',
    )
  })
  it('lets null empty a slot and refuses an unknown id', () => {
    expect(equipSlotError('head', null, DEFAULT_MARKET_CATALOG)).toBeNull()
    expect(equipSlotError('head', undefined, DEFAULT_MARKET_CATALOG)).toBeNull()
    expect(equipSlotError('head', 'nope', DEFAULT_MARKET_CATALOG)).toContain('not a world item')
  })
})
