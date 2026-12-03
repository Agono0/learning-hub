/**
 * Order-key collisions in the list merge (spec 26-local-sync LSYN-029 rule 2).
 *
 * Two devices can assign the same order key to two different rows - the keys are generated
 * locally, and both devices are entitled to pick the same slot. The rule is that a collision never
 * resolves by discarding one side: the loser gets a fresh key and keeps its position intent, which
 * means the new key sorts immediately after the winner's rather than at the end of the list.
 *
 * Deterministic on purpose: the same collision resolved on two devices must produce the same
 * loser and the same new key, or the merge would ping-pong.
 */

/** Separator between the winner's key and the loser suffix; sorts after the plain key. */
export const ORDER_KEY_SEPARATOR = '~'

export interface OrderKeyRow {
  id: string | number
  /** The order key both devices happened to assign. */
  orderKey: string
  /** Last write time (HLC or ms); the newer row keeps the key. */
  updatedAt: number
}

export interface OrderKeyCollisionResult {
  /** The row that keeps the contested key. */
  winnerId: string | number
  /** The row that moves. */
  loserId: string | number
  /** The loser's fresh key: sorts immediately after the winner's, preserving position intent. */
  loserOrderKey: string
}

function compareRows(a: OrderKeyRow, b: OrderKeyRow): number {
  if (a.updatedAt !== b.updatedAt) return a.updatedAt - b.updatedAt
  // Stable tie-break on the id, so two devices pick the same winner.
  return String(a.id).localeCompare(String(b.id))
}

/**
 * Resolves one collision (rule 2). The newer row keeps the key; ties go to the higher id. The
 * loser's new key is `<winnerKey>~<loserId>`, which sorts after the winner and before whatever
 * came next, so the loser keeps its place instead of jumping to the end of the list.
 */
export function resolveOrderKeyCollision(a: OrderKeyRow, b: OrderKeyRow): OrderKeyCollisionResult {
  if (a.orderKey !== b.orderKey) {
    throw new Error('resolveOrderKeyCollision: the rows do not share an order key')
  }
  const [loser, winner] = compareRows(a, b) <= 0 ? [a, b] : [b, a]
  return {
    winnerId: winner.id,
    loserId: loser.id,
    loserOrderKey: `${winner.orderKey}${ORDER_KEY_SEPARATOR}${String(loser.id)}`,
  }
}

/**
 * Applies the rule to a whole list at once: every group of rows sharing a key is resolved in a
 * deterministic order, so a device can repair a list it received in any order.
 */
export function resolveOrderKeyCollisions(
  rows: readonly OrderKeyRow[],
): Map<string | number, string> {
  const byKey = new Map<string, OrderKeyRow[]>()
  for (const row of rows) {
    const group = byKey.get(row.orderKey) ?? []
    group.push(row)
    byKey.set(row.orderKey, group)
  }
  const moved = new Map<string | number, string>()
  for (const group of byKey.values()) {
    if (group.length < 2) continue
    // Sort so the newest is the winner and the rest keep a stable order among themselves.
    const ordered = [...group].sort((x, y) => compareRows(y, x))
    let anchor = ordered[0] as OrderKeyRow
    for (const loser of ordered.slice(1)) {
      // Each loser hangs off the previous one, so the group keeps its relative order instead of
      // collapsing onto one suffix.
      const key = `${anchor.orderKey}${ORDER_KEY_SEPARATOR}${String(loser.id)}`
      moved.set(loser.id, key)
      anchor = { ...loser, orderKey: key }
    }
  }
  return moved
}
