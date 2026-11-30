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
  catalog: EquipCatalogItem[],
): string | null {
  if (!itemId) return null
  const item = catalog.find((i) => i.id === itemId)
  if (!item) return `${itemId} is not a world item`
  if (slotOf(item) === slot) return null
  const name = item.name ?? item.id
  return `${name} does not fit the ${slot} slot`
}
