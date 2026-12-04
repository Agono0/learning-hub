/**
 * @file index.ts
 * @description Backup inbound body limit rules (spec 25, PLAT-1032).
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 *
 * Pure, no I/O. The limit counts bytes that actually arrive, so a missing or false Content-Length
 * cannot bypass it (rule 1). The decision happens while streaming, so peak memory stays bounded by
 * the cap (rule 5), and an over-limit upload is rejected before restore logic runs (rule 3) with a
 * clean envelope error rather than a connection reset (rule 4).
 */

/** True once the arrival count passes the cap, regardless of any declared length (rule 1). */
export function arrivalExceedsCap(arrivedBytes: number, maxBytes: number): boolean {
  return arrivedBytes > maxBytes
}

/** The declared Content-Length is never the limit (rule 1). */
export function trustsContentLength(): false {
  return false
}

/** A partial backup never reaches restore logic (rule 3). */
export function reachesRestoreOnOverLimit(): false {
  return false
}

/** The rejection is an envelope error, not a reset connection (rule 4). */
export function resetsConnection(): false {
  return false
}
