/**
 * View helpers for the sessions screen (PRM-353, PRM-354, PRM-356).
 *
 * The rules themselves are in `@learning-hub/core/auth`; this file turns a row into the facts the
 * list shows, names the badge a row carries, and works out what an "end all others" action would
 * touch before the person confirms it.
 */
import type { AuthSessionRow } from '@learning-hub/core/auth/index'
import {
  PLACE_DERIVATION,
  UNFAMILIAR_SESSION_ACTIONS,
  endAllChoices,
  sessionUsable,
} from '@learning-hub/core/auth/sessions'

export { PLACE_DERIVATION, UNFAMILIAR_SESSION_ACTIONS, endAllChoices }

/**
 * The core module's own reason a row can no longer be used (DVC-001), or null while it can.
 *
 * The screen used to answer this itself from `state`; asking `sessionUsable` is what makes the
 * module a reader surface rather than a type import, and it keeps the sentence a member reads in
 * one place.
 */
export function unusableReason(row: AuthSessionRow): string | null {
  const ended = row.state === 'revoked' || row.state === 'expired'
  const answer = sessionUsable({
    id: row.id,
    memberId: (row as { memberId?: string }).memberId ?? '',
    deviceDesc: row.deviceLabel,
    approxPlace: row.region ?? '',
    signedInAt: row.createdAt,
    lastActiveAt: row.lastSeenAt,
    endedAt: ended ? row.lastSeenAt : null,
  })
  return answer.usable ? null : (answer.reason ?? null)
}

/**
 * Catalog keys for the module's own sentences (spec 13.05). The module stays the source: the test
 * asserts each key's English value equals what the module returns, so a reworded rule fails a test
 * rather than silently leaving the screen saying the old thing.
 */
export const SESSION_RULE_KEYS = {
  ended: 'sessions.ended.reason',
  place: 'sessions.place.note',
  confirm: {
    keptCurrent: 'sessions.endAll.confirm.keptCurrent',
    all: 'sessions.endAll.confirm.all',
  },
  passwordNote: 'sessions.endAll.passwordNote',
  endAll: [
    {
      choice: 'sessions.endAll.keep.choice',
      consequence: 'sessions.endAll.keep.consequence',
    },
    {
      choice: 'sessions.endAll.everywhere.choice',
      consequence: 'sessions.endAll.everywhere.consequence',
    },
  ],
} as const

/** The end-all choices with the module's consequences, so the screen cannot restate them. */
export function endAllChoiceLines(): readonly { choice: string; consequence: string }[] {
  return endAllChoices()
}

export type SessionBadge = 'current' | 'revoked' | 'expired' | 'stale' | null

/** One badge per row, most specific first: an ended session is ended before it is stale. */
export function rowBadge(row: AuthSessionRow): SessionBadge {
  if (row.state === 'revoked') return 'revoked'
  if (row.state === 'expired') return 'expired'
  if (row.current) return 'current'
  if (row.stale) return 'stale'
  return null
}

export function kindKey(kind: string): string {
  return kind === 'mobile' ? 'sessions.kind.mobile' : 'sessions.kind.browser'
}

/** The fields the list shows for one row (PRM-353 rule 1). */
export function rowFields(row: AuthSessionRow): {
  label: string
  kind: string
  region: string | null
  createdAt: string
  lastSeenAt: string
} {
  return {
    label: row.deviceLabel,
    kind: row.kind,
    region: row.region,
    createdAt: row.createdAt,
    lastSeenAt: row.lastSeenAt,
  }
}

/** How many sessions "end all others" would revoke right now (PRM-354 rule 2). */
export function endAllCount(rows: readonly AuthSessionRow[], currentId: string | null): number {
  return rows.filter((r) => r.state === 'active' && !r.current && r.id !== currentId).length
}

/** A row can be ended only while it is still active. */
export function canEnd(row: AuthSessionRow): boolean {
  return row.state === 'active'
}

/** The warning line, only inside the last five minutes of the idle window (PRM-350 rule 3). */
export function warningKey(row: AuthSessionRow): { key: string; n: number } | null {
  if (row.minutesLeft === null) return null
  return { key: 'sessions.warn.minutes', n: row.minutesLeft }
}

/** What the list says above the rows when it was cut at the cap (PRM-353 rule 5). */
export function capNoteKey(capped: boolean): string | null {
  return capped ? 'sessions.capped' : null
}

/** Sort order is the core's; this only says whether the list is empty. */
export function isEmpty(rows: readonly AuthSessionRow[]): boolean {
  return rows.length === 0
}

/**
 * Why a session ended, when it is worth saying (PRM-355 rule 2). A removal names the workspace, so
 * the person knows which one signed them out rather than guessing.
 */
export function revokedLine(
  row: AuthSessionRow,
): { key: string; params?: Record<string, string> } | null {
  if (row.state !== 'revoked' || !row.revokedReason) return null
  if (row.revokedReason === 'membership_removed') {
    return { key: 'sessions.revoked.membership', params: { workspace: row.revokedNote ?? '' } }
  }
  return { key: 'sessions.revoked.other' }
}
