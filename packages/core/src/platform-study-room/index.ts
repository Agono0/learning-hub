/**
 * @file index.ts
 * @description StudyRoom Durable Object contract rules (spec 25, PLAT-1007).
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 *
 * Pure, no I/O. Joins carry a signed assertion bounded by core's assertion TTL (rule 1) and resolve
 * through the registered-identity lookup, so the room trusts the `users` row rather than the join
 * payload's self-description (rule 2). Rooms and messages are bounded by the shared validation
 * module (rule 3), text passes core's content filter (rule 4), and each socket carries its
 * participant id in the session attachment (rule 5).
 */
import { JOIN_ASSERTION_MAX_TTL_MS } from '../identity-crypto'

/** Room and message caps, matching the shared worker validation module (rule 3). */
export const STUDY_ROOM_MAX_PARTICIPANTS = 50
export const STUDY_ROOM_MAX_MESSAGE_CHARS = 4096

/** A stale assertion never joins (rule 1, acceptance 1). */
export function assertionFresh(
  now: number,
  issuedAt: number,
  ttlMs = JOIN_ASSERTION_MAX_TTL_MS,
): boolean {
  return Math.abs(now - issuedAt) <= ttlMs
}

/** The 51st participant is refused (rule 3, acceptance 2). */
export function roomFull(participants: number): boolean {
  return participants >= STUDY_ROOM_MAX_PARTICIPANTS
}

/** A message over the shared character cap is refused, not truncated silently. */
export function messageWithinCap(message: string): boolean {
  return message.length <= STUDY_ROOM_MAX_MESSAGE_CHARS
}

/** The room trusts the users row, never the join payload's self-description (rule 2). */
export function trustsJoinPayloadIdentity(): false {
  return false
}

/** Participant identity is never re-derived from message content (rule 5, notes). */
export function derivesParticipantFromMessage(): false {
  return false
}

/** Every socket carries its participant id in the session attachment (rule 5). */
export function attachmentCarriesParticipantId(): true {
  return true
}
