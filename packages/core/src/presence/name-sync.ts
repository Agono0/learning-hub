/**
 * How a name and a color travel (spec 09 COL-1115). They sync as small member rows, so a change on
 * one device shows on the member's other devices; an offline change applies on reconnect, last
 * writer wins. A removed member's name shows as Former member, and an old name is not kept after a
 * change.
 */
export interface MemberPresenceRow {
  memberId: string
  displayName: string
  colorIndex: number | null
  updatedAtMs: number
  removedAtMs: number | null
}

export const FORMER_MEMBER = 'Former member'

/** Last writer wins: the row with the later update replaces the earlier one whole. */
export function resolvePresenceRow(
  local: MemberPresenceRow,
  incoming: MemberPresenceRow,
): MemberPresenceRow {
  return incoming.updatedAtMs >= local.updatedAtMs ? incoming : local
}

/** A removed member shows as Former member; an active one shows the name they chose. */
export function presenceLabel(row: MemberPresenceRow): string {
  if (row.removedAtMs !== null) return FORMER_MEMBER
  return row.displayName
}

/** A change replaces the old name; nothing keeps a history of names. */
export function keepsOldNames(): false {
  return false
}
