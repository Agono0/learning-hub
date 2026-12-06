/**
 * Maps from a code or a fixed server sentence to the catalog key (or plain line) a screen shows.
 *
 * They live here, not in the screens, so a table test can hold each one to every key it knows and
 * to its fallback: a screen must never print the value it was given. An unknown value gets a
 * generic line.
 */

/** Why one invite in a bulk member import was not sent, from `sendImportInvite`'s code. */
export function importFailureKey(code: string): string {
  if (code === 'no_seat') return 'admin.import.failed.noSeat'
  if (code === 'rate_limited') return 'admin.import.failed.rateLimited'
  if (code === 'invalid') return 'admin.import.failed.invalid'
  return 'admin.import.failedRefused'
}

/**
 * The delete checks in core refuse with a fixed English sentence. A known one is read from the
 * catalog by its text; an unknown one gets a generic line.
 */
const DANGER_REASON_KEYS: Record<string, string> = {
  'only an owner can delete the workspace': 'l7.admin.danger.reason.owner',
  'a delete is already scheduled; cancel it first or wait for confirmation time':
    'l7.admin.danger.reason.scheduled',
  'type the workspace name exactly to schedule its deletion': 'l7.admin.danger.reason.typeName',
  'type the workspace name exactly to delete it': 'l7.admin.danger.reason.typeName',
  'this workspace has content or history; use the scheduled delete with its grace period instead (danger zone)':
    'l7.admin.danger.reason.hasContent',
}
export function dangerReasonKey(reason: string): string {
  return DANGER_REASON_KEYS[reason] ?? 'l7.admin.danger.reason.generic'
}

/** Why a uniqueness set could not be checked, from the set's key. */
const UNCHECKED_REASON: Record<string, string> = {
  'accepted-answer-per-question': 'diagnostics.duplicates.unchecked.reason.acceptedAnswer',
}
export function uncheckedReasonKey(setKey: string): string {
  return UNCHECKED_REASON[setKey] ?? 'diagnostics.duplicates.unchecked.reason.unknown'
}

/**
 * The leaderboard sync route reports why a friend's stats could not be read as the sentence its
 * parser threw. Those are developer words, so a known one is shown as a plain line and any other
 * one as a generic line, never as it came.
 */
const SYNC_FAILURE_TEXT: Record<string, string> = {
  'unrecognized gist url': 'the gist link is not one we can read',
  'gist fetch failed': 'the gist could not be fetched',
  'gist fetch refused': 'the gist could not be fetched',
  'gist has no files': 'the gist has no files',
  'gist is not JSON': 'the gist is not stats data',
  'not an lh-stats/v1 envelope': 'the gist is not stats data',
}
export function syncFailureText(reason: string): string {
  return SYNC_FAILURE_TEXT[reason] ?? 'the stats could not be read'
}
