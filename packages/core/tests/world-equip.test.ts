import { describe, expect, it } from 'vitest'
import {
  avatarPatchError,
  DEFAULT_MARKET_CATALOG,
  equipSlotError,
  isEquippableCategory,
  ownedItemNote,
  slotOf,
} from '../src/world'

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

describe('equippable categories (spec 07/MKT-38900)', () => {
  it('only character, companion and accessory can be equipped', () => {
    for (const c of ['character', 'companion', 'accessory'])
      expect(isEquippableCategory(c)).toBe(true)
    for (const c of ['tree', 'decor', 'timer_theme']) {
      expect(isEquippableCategory(c)).toBe(false)
      expect(ownedItemNote(c)).toBeTruthy()
    }
  })
  it('every catalog category is either equippable or has a note', () => {
    for (const item of DEFAULT_MARKET_CATALOG) {
      expect(isEquippableCategory(item.category) || ownedItemNote(item.category) !== null).toBe(
        true,
      )
    }
  })
})

describe('avatarPatchError (spec 07/MKT-39001, 39002)', () => {
  const owned = {
    unlockedCharacters: ['char_apprentice'],
    unlockedItems: ['head_straw_hat', 'comp_fox'],
  }
  it('refuses an empty string for every field', () => {
    for (const key of [
      'characterId',
      'equippedHead',
      'equippedHand',
      'equippedCompanion',
      'equippedSkin',
    ]) {
      expect(avatarPatchError({ [key]: '' }, owned, DEFAULT_MARKET_CATALOG)).toContain(
        'cannot be empty',
      )
    }
  })
  it('lets null empty a slot and an omitted field stay', () => {
    expect(avatarPatchError({ equippedHead: null }, owned, DEFAULT_MARKET_CATALOG)).toBeNull()
    expect(avatarPatchError({}, owned, DEFAULT_MARKET_CATALOG)).toBeNull()
  })
  it('allows the default skin and refuses a made-up one', () => {
    expect(avatarPatchError({ equippedSkin: 'default' }, owned, DEFAULT_MARKET_CATALOG)).toBeNull()
    expect(avatarPatchError({ equippedSkin: 'golden' }, owned, DEFAULT_MARKET_CATALOG)).toContain(
      'not available',
    )
  })
  it('keeps the unlock and slot refusals', () => {
    expect(
      avatarPatchError({ equippedHead: 'head_wizard_hat' }, owned, DEFAULT_MARKET_CATALOG),
    ).toContain('not unlocked')
    expect(
      avatarPatchError({ equippedHand: 'head_straw_hat' }, owned, DEFAULT_MARKET_CATALOG),
    ).toContain('hand slot')
  })
})
