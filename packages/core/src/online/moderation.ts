/**
 * Takedown, appeal and author notice (spec 07.03 MKT-205).
 *
 * A reviewer removes an item for a policy reason and writes what happened; the author is told the
 * reason and can appeal once within thirty days; a second reviewer decides the appeal. A restored
 * item keeps its identity, so ratings and installs survive a takedown that was wrong.
 */
export const TAKEDOWN_REASONS = [
  'copyright',
  'harmful_content',
  'impersonation',
  'malware_or_scam',
  'privacy',
  'policy_other',
] as const
export type TakedownReason = (typeof TAKEDOWN_REASONS)[number]

export const TAKEDOWN_REASON_LABEL_KEY: Readonly<Record<TakedownReason, string>> = {
  copyright: 'marketplace.takedown.copyright',
  harmful_content: 'marketplace.takedown.harmful',
  impersonation: 'marketplace.takedown.impersonation',
  malware_or_scam: 'marketplace.takedown.malware',
  privacy: 'marketplace.takedown.privacy',
  policy_other: 'marketplace.takedown.other',
}

export const NOTE_MIN_CHARS = 20
export const APPEAL_MAX_CHARS = 2000
export const APPEAL_WINDOW_MS = 30 * 24 * 60 * 60 * 1000
/** The same window in whole days, for copy that names it rather than implying it. */
export const APPEAL_WINDOW_DAYS = APPEAL_WINDOW_MS / (24 * 60 * 60 * 1000)
export const RETENTION_MS = 365 * 24 * 60 * 60 * 1000

/**
 * Rule 8: moderation is allowlist-only. Holding it is a row on the moderator allowlist, never a
 * role, so the default state of a new install is that nobody can hide, remove or take anything
 * down. The empty allowlist is therefore a supported state, not a misconfiguration.
 */
export function mayModerate(key: string, allowlist: readonly string[]): boolean {
  if (!key?.trim()) return false
  return allowlist.includes(key)
}

export interface Takedown {
  itemId: string
  reason: TakedownReason
  note: string
  reviewer: string
  at: number
}

export type TakedownProblem = 'reason_required' | 'note_too_short'

/** Rule 1: a takedown needs a reason from the fixed list and a note of at least twenty characters. */
export function takedownProblem(
  takedown: Pick<Takedown, 'reason' | 'note'>,
): TakedownProblem | null {
  if (!TAKEDOWN_REASONS.includes(takedown.reason)) return 'reason_required'
  if (takedown.note.trim().length < NOTE_MIN_CHARS) return 'note_too_short'
  return null
}

export interface Appeal {
  itemId: string
  text: string
  authorKey: string
  /** The takedown being appealed. */
  appealOf: number
  at: number
}

export type AppealProblem = 'too_long' | 'window_closed' | 'already_appealed'

/** Rules 3 and 4: one appeal, inside thirty days, capped at two thousand characters. */
export function appealProblem(
  appeal: Pick<Appeal, 'text' | 'at' | 'appealOf'>,
  existing: readonly Pick<Appeal, 'itemId' | 'appealOf'>[],
  itemId: string,
  now: number,
): AppealProblem | null {
  if (appeal.text.length > APPEAL_MAX_CHARS) return 'too_long'
  if (now - appeal.appealOf > APPEAL_WINDOW_MS) return 'window_closed'
  if (existing.some((other) => other.itemId === itemId && other.appealOf === appeal.appealOf)) {
    return 'already_appealed'
  }
  return null
}

/** Rule 5: the reviewer who took the item down cannot decide its appeal. */
export function mayDecideAppeal(decider: string, originalReviewer: string): boolean {
  return decider !== originalReviewer
}

export interface ItemIdentity {
  itemId: string
  ratingCount: number
  installCount: number
}

/** Rule 6: a restored item keeps its id, ratings and installs. */
export function restore(identity: ItemIdentity, at: number): ItemIdentity & { restoredAt: number } {
  return { ...identity, restoredAt: at }
}

/** Rule 7: records are kept for a year for audit, then only aggregates remain. */
export function retentionCutoff(now: number, retentionMs = RETENTION_MS): number {
  return now - retentionMs
}
