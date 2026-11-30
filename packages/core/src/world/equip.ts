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
