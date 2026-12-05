/**
 * Pack sealing, expiry and storage rules (spec 24/07 ARE-086, ARE-088).
 *
 * The 30-day start-by window is a proposal, not an exam-board rule; the
 * constant says so because nothing here is sourced from an outside policy.
 */
import type { ExamPaper } from '../exam-profiles/paper'
import type { ExamProfile, ExamProfileConfig } from '../exam-profiles/types'
import type { ExamPack, ExamPackState } from './types'

/** Days a pack stays startable after download. A proposal, labelled as one. */
export const PACK_TTL_DAYS_PROPOSAL = 30

const DAY_MS = 86_400_000

/** Byte size of the sealed pack payload (paper plus config), as stored. */
export function packSizeBytes(paper: ExamPaper, config: ExamProfileConfig): number {
  return new TextEncoder().encode(JSON.stringify({ paper, config })).length
}

/** The instant a pack downloaded at `downloadedAtMs` stops being startable. */
export function packExpiresAtMs(downloadedAtMs: number): number {
  return downloadedAtMs + PACK_TTL_DAYS_PROPOSAL * DAY_MS
}

/**
 * The state a stored row is really in. `downloaded` past its start-by instant
 * reads as `expired`; started and synced packs keep their recorded state.
 */
export function packState(
  pack: { state: ExamPackState; expiresAt: string },
  nowMs: number,
): ExamPackState {
  if (pack.state !== 'downloaded') return pack.state
  return nowMs > Date.parse(pack.expiresAt) ? 'expired' : 'downloaded'
}

/**
 * Ids of packs the on-open sweep removes: expired and never started
 * (ARE-088 rule 2). A started pack is never swept; its offline run decides.
 */
export function sweepablePackIds(
  packs: readonly {
    id: number
    state: ExamPackState
    expiresAt: string
    startedAt: string | null
  }[],
  nowMs: number,
): number[] {
  return packs
    .filter((p) => p.startedAt === null && packState(p, nowMs) === 'expired')
    .map((p) => p.id)
}

/** True when the profile has a newer version than the pack (ARE-090 rule 2). */
export function packIsStale(
  pack: { profileVersion: number },
  profile: Pick<ExamProfile, 'version'> | null,
): boolean {
  return profile !== null && profile.version > pack.profileVersion
}

/** The named refusal when a profile disallows offline runs (ARE-089 rule 4). */
export function offlineRefusalReason(config: ExamProfileConfig): string | null {
  return config.offlineAllowed === false ? 'profile_disallows_offline' : null
}
