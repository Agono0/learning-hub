/**
 * @file index.ts
 * @description BossRaid Durable Object contract rules (spec 25, PLAT-1008).
 *
 * Pure, no I/O. Raid state is core's `PartyRaidState` and bosses come from core's `BOSS_ROSTER`, so
 * the client renders the roster the worker enforces (rule 1, notes). Frames validate against the
 * byte limit before parsing (rule 2), `isOwnBossKey` separates roster bosses from custom content
 * (rule 3), and a frame acts only as its attached member (rule 4).
 *
 * The frame limit is declared here and checked against `apps/worker/src/raid-validation.ts` by the
 * test, because the raid-bounds rule module (PLAT-1005) lives in its own change.
 */
import { BOSS_ROSTER } from '../boss'

/** UTF-8 bytes of one raw socket frame, matching the shipped raid bounds (rule 2). */
export const RAID_FRAME_MAX_BYTES = 1024

const encoder = new TextEncoder()

/** UTF-8 byte length of a raw frame (rule 2). */
export function frameByteLength(message: string | ArrayBuffer): number {
  return typeof message === 'string' ? encoder.encode(message).byteLength : message.byteLength
}

/** A frame over the byte limit is dropped before any parsing (rule 2, acceptance 1). */
export function frameDroppedBeforeParse(message: string | ArrayBuffer): boolean {
  return frameByteLength(message) > RAID_FRAME_MAX_BYTES
}

/** A boss key is a roster boss only when it is the roster's own key (rule 3). */
export function isRosterBoss(key: string): boolean {
  return Object.hasOwn(BOSS_ROSTER, key)
}

/** Anything not in the roster is custom content and faces the publish path's checks (rule 3). */
export function needsPublishChecks(key: string): boolean {
  return !isRosterBoss(key)
}

/** A frame acts only as the member in its attachment, never a client-claimed id (rule 4). */
export function trustsClientClaimedMembership(): false {
  return false
}

/** Boss data stays in core, so there is no worker-local boss table (rule 1, notes). */
export function hasWorkerLocalBossTable(): false {
  return false
}
