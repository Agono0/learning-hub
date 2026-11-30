/**
 * Slot rules for equipping a world item (spec 07/MKT-39000). The avatar route
 * only checked that an item was unlocked; a hat could be sent as the hand item.
 * The slot comes from the catalog entry, never from the id text.
 */
export interface EquipCatalogItem {
  id: string
  category: string
  name?: string
  previewProps?: Record<string, unknown> | null
}

export type EquipSlot = 'head' | 'hand' | 'companion'

/** What the catalog says about where an item may be worn, or null when it is not wearable. */
export function slotOf(item: EquipCatalogItem): EquipSlot | null {
  if (item.category === 'companion') return 'companion'
  if (item.category === 'accessory') {
    const slot = item.previewProps?.slot
    return slot === 'head' || slot === 'hand' ? slot : null
  }
  return null
}

/**
 * Returns a plain refusal message when `itemId` does not fit `slot`, else null.
 * A null or empty id empties the slot and is always allowed.
 */
export function equipSlotError(
  slot: EquipSlot,
  itemId: string | null | undefined,
  catalog: readonly EquipCatalogItem[],
): string | null {
  if (!itemId) return null
  const item = catalog.find((i) => i.id === itemId)
  if (!item) return `${itemId} is not a world item`
  if (slotOf(item) === slot) return null
  const name = item.name ?? item.id
  return `${name} does not fit the ${slot} slot`
}

/** Categories the Equip button can act on. Trees, decor and timer themes are not equipped. */
export const EQUIPPABLE_CATEGORIES = ['character', 'companion', 'accessory'] as const

export function isEquippableCategory(category: string): boolean {
  return (EQUIPPABLE_CATEGORIES as readonly string[]).includes(category)
}

/** One line for an owned item that has no Equip button (spec 07/MKT-38900), or null. */
export function ownedItemNote(category: string): string | null {
  if (category === 'tree') return 'Grows in your forest when a focus block ends.'
  if (category === 'decor') return 'Placed on your island automatically.'
  if (category === 'timer_theme') return 'Pick it under Timer theme.'
  return null
}

export interface AvatarPatch {
  characterId?: string
  equippedHead?: string | null
  equippedHand?: string | null
  equippedCompanion?: string | null
  equippedSkin?: string
}

export interface AvatarUnlocks {
  unlockedCharacters: readonly string[]
  unlockedItems: readonly string[]
}

/** The skin every avatar starts with and may always wear. */
export const DEFAULT_SKIN = 'default'

/**
 * One plain refusal for an avatar patch, or null when it may be written (spec 07/MKT-39000,
 * 39001, 39002). An empty string is refused (null empties a slot); a skin must be the default
 * or an owned catalog skin, and the catalog has no skin category yet, so only the default passes.
 */
export function avatarPatchError(
  body: AvatarPatch,
  current: AvatarUnlocks,
  catalog: readonly EquipCatalogItem[],
): string | null {
  for (const key of [
    'characterId',
    'equippedHead',
    'equippedHand',
    'equippedCompanion',
    'equippedSkin',
  ] as const) {
    if (body[key] === '') return `${key} cannot be empty. Send null to empty a slot.`
  }
  if (body.characterId && !current.unlockedCharacters.includes(body.characterId)) {
    return `Character ${body.characterId} is not unlocked`
  }
  for (const [value, label] of [
    [body.equippedHead, 'Accessory'],
    [body.equippedHand, 'Accessory'],
    [body.equippedCompanion, 'Companion'],
  ] as const) {
    if (value && !current.unlockedItems.includes(value)) return `${label} ${value} is not unlocked`
  }
  if (body.equippedSkin && body.equippedSkin !== DEFAULT_SKIN) {
    const skin = catalog.find((i) => i.id === body.equippedSkin)
    if (!skin || !current.unlockedItems.includes(skin.id)) {
      return `Skin ${body.equippedSkin} is not available`
    }
  }
  return (
    equipSlotError('head', body.equippedHead, catalog) ??
    equipSlotError('hand', body.equippedHand, catalog) ??
    equipSlotError('companion', body.equippedCompanion, catalog)
  )
}
