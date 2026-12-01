/**
 * @file index.ts
 * @description Raid validation bounds (spec 25, PLAT-1005).
 *
 * Pure, no I/O. Alias and boss keys bound at 1..40 like the web routes; ids accept all three
 * shipped shapes under 64 characters with no character set, but never control characters (rule 2);
 * rosters cap at 50, the study-room limit (rule 3). Lengths are UTF-16 code units while the frame
 * limit is UTF-8 bytes of the raw message, and mixing them is how a frame slips past (rule 4). The
 * worker revalidates even when the web route already did (rule 5).
 */

/** The bounds, each traced to its source in the doc comment above. */
export const RAID_BOUNDS = {
  idMax: 64,
  aliasMax: 40,
  bossKeyMax: 40,
  maxMembers: 50,
  /** UTF-8 bytes of one raw socket frame. */
  maxFrameBytes: 1024,
} as const

const CONTROL = /[\u0000-\u001f\u007f-\u009f]/

const encoder = new TextEncoder()

/** Code-unit length, the unit zod's `.max()` counts (rule 4). */
export function codeUnitLength(value: string): number {
  return value.length
}

/** UTF-8 byte length of a raw frame, the unit the frame limit counts (rule 4). */
export function frameByteLength(message: string | ArrayBuffer): number {
  return typeof message === 'string' ? encoder.encode(message).byteLength : message.byteLength
}

/** A non-empty id under 64 characters with no control characters; all three shipped shapes pass. */
export function acceptsRaidId(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length > 0 &&
    value.length <= RAID_BOUNDS.idMax &&
    !CONTROL.test(value)
  )
}

/** An alias is 1..40 characters, trimmed non-empty, without control characters. */
export function acceptsRaidAlias(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.trim().length > 0 &&
    value.length <= RAID_BOUNDS.aliasMax &&
    !CONTROL.test(value)
  )
}

/** The roster is full at the participant cap; a 51st member is refused (rule 3, acceptance 2). */
export function rosterFull(members: number): boolean {
  return members >= RAID_BOUNDS.maxMembers
}

/** The socket path must not trust upstream checks (rule 5). */
export function trustsUpstreamValidation(): false {
  return false
}
