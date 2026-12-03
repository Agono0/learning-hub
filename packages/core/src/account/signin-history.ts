/**
 * Sign-in history (SGH-001 to SGH-003, spec 15.48).
 *
 * The past tense of access. The live session list (26) says who is signed in now;
 * this module says what happened: sign-ins, sign-outs, failures and how each
 * session ended, for the member and, in a narrower shape, for their owner.
 *
 * The rules this module holds:
 *
 * - Every row carries time, device, an approximate place and the ending
 *   (SGH-001 rule 1), and the place says it is approximate (rule 3).
 * - Failed attempts appear in the member's own history, marked (rule 2).
 * - A member reads their own rows only (rule 4), and the owner's view is a
 *   separate surface (SGH-002).
 * - Rows page by keyset cursor, never by offset (rule 5).
 * - Where the record cannot know something it says so: an unrecorded ending
 *   renders as a stated gap (SGH-003 rule 2), and the page states when the record
 *   starts (rule 3).
 * - Retention is stated and prunes on schedule (rule 1).
 */

export const SIGNIN_ENDINGS = [
  'signed_out',
  'expired',
  'revoked_remotely',
  'still_live',
  'unrecorded',
] as const
export type SignInEnding = (typeof SIGNIN_ENDINGS)[number]

/** SGH-003 rule 1: stated on the page, so a truncated history cannot pretend to be whole. */
export const SIGNIN_RETENTION_DAYS = 180

/** SGH-003 rule 3: backfilled history is invented history, so the start date is stated. */
export const SIGNIN_RECORD_STARTS_ON = '2026-06-01'

export const SIGNIN_PAGE_DEFAULT = 20
export const SIGNIN_PAGE_MAX = 100

export const SIGNIN_PLACE_NOTE =
  'The place is approximate, from the network the sign-in came from. It is a city, never a street address.'

export const SIGNIN_OWNER_NOTICE =
  'Reads of a member sign-in history are logged in the audit log, with who read it and when.'

export const SIGNIN_DELETION_NOTE =
  'Deleting an account deletes its sign-in history with it. You are told this before the deletion runs.'

export interface SignInRow {
  id: string
  memberId: string
  /** The workspaces this sign-in reached. The owner's view filters on this. */
  workspaceIds: string[]
  at: string
  device: string
  place: string
  outcome: 'success' | 'failed'
  endedAt: string | null
  endKind: SignInEnding
}

/** Newest first, then id descending, so equal times keep a stable order. */
export function compareSignin(a: SignInRow, b: SignInRow): number {
  if (a.at !== b.at) return a.at < b.at ? 1 : -1
  return a.id < b.id ? 1 : a.id > b.id ? -1 : 0
}

export function encodeSigninCursor(row: Pick<SignInRow, 'at' | 'id'>): string {
  return `${row.at}|${row.id}`
}

export function decodeSigninCursor(cursor: string | undefined): { at: string; id: string } | null {
  if (!cursor) return null
  const i = cursor.lastIndexOf('|')
  if (i < 0) return null
  const at = cursor.slice(0, i)
  const id = cursor.slice(i + 1)
  if (id === '' || Number.isNaN(Date.parse(at))) return null
  return { at, id }
}

/** SGH-001 rule 5: keyset paging on (at, id) so a new sign-in cannot shift a page. */
export function pageSignins(
  sorted: readonly SignInRow[],
  cursor: string | undefined,
  limit: number,
): { rows: SignInRow[]; nextCursor: string | null } {
  const size = Math.min(SIGNIN_PAGE_MAX, Math.max(1, Math.floor(limit || SIGNIN_PAGE_DEFAULT)))
  const c = decodeSigninCursor(cursor)
  const start = c ? sorted.findIndex((r) => r.at < c.at || (r.at === c.at && r.id < c.id)) : 0
  if (start < 0) return { rows: [], nextCursor: null }
  const rows = sorted.slice(start, start + size)
  const more = start + size < sorted.length
  const last = rows[rows.length - 1]
  return { rows, nextCursor: more && last ? encodeSigninCursor(last) : null }
}

/** SGH-003 rule 2: an honest gap beats a precise fiction. */
export function endingLabel(endKind: SignInEnding, endedAt: string | null): string {
  switch (endKind) {
    case 'signed_out':
      return endedAt ? `Signed out at ${endedAt}` : 'Signed out, exact time unrecorded'
    case 'expired':
      return 'Session expired'
    case 'revoked_remotely':
      return 'Signed out from another device'
    case 'still_live':
      return 'Still signed in'
    case 'unrecorded':
      return 'Ended, exact time unrecorded'
  }
}

/** SGH-001 rules 1 to 3: the row as the member reads it. */
export function signinRowView(row: SignInRow): {
  when: string
  device: string
  place: string
  placeNote: string
  outcome: 'success' | 'failed'
  ending: string
} {
  return {
    when: row.at,
    device: row.device,
    place: row.place,
    placeNote: SIGNIN_PLACE_NOTE,
    outcome: row.outcome,
    ending: row.outcome === 'failed' ? 'Failed attempt' : endingLabel(row.endKind, row.endedAt),
  }
}

/** SGH-001 rule 4: no member reads another member's rows through their own page. */
export function memberSeesRow(viewerId: string, row: SignInRow): boolean {
  return row.memberId === viewerId
}

export type OwnerViewResult =
  | {
      allowed: true
      rows: SignInRow[]
      sameRowsAsMember: true
      audited: true
      notice: string
    }
  | { allowed: false; reason: string }

/**
 * SGH-002 rules 1 to 5: the owner's per-member view. It is gated by a role, it
 * shows the member's own rows and nothing more, it is workspace-scoped, it is
 * audited, and it feeds no report.
 */
export function ownerView(input: {
  mayReadMemberHistory: boolean
  actorWorkspaceId: string
  subjectMemberId: string
  rows: readonly SignInRow[]
}): OwnerViewResult {
  if (!input.mayReadMemberHistory) {
    return {
      allowed: false,
      reason: 'reading a member sign-in history needs the workspace admin role',
    }
  }
  const rows = input.rows
    .filter((r) => r.memberId === input.subjectMemberId)
    .filter((r) => r.workspaceIds.includes(input.actorWorkspaceId))
    .sort(compareSignin)
  return { allowed: true, rows, sameRowsAsMember: true, audited: true, notice: SIGNIN_OWNER_NOTICE }
}

/** SGH-003 rule 1: retention prunes on the schedule, and the page states the period. */
export function pruneSignins(rows: readonly SignInRow[], nowIso: string): SignInRow[] {
  const cutoff = Date.parse(nowIso) - SIGNIN_RETENTION_DAYS * 86_400_000
  return rows.filter((r) => Date.parse(r.at) >= cutoff)
}

/** SGH-003 rules 1, 3 and 5: the notes the page carries, in one place. */
export function historyNotes(): {
  retention: string
  start: string
  gaps: string
  deletion: string
} {
  return {
    retention: `Sign-in history is kept for ${SIGNIN_RETENTION_DAYS} days and then removed.`,
    start: `The record starts on ${SIGNIN_RECORD_STARTS_ON}. Sign-ins from before that date are not shown.`,
    gaps: 'Where the exact ending was never recorded, the row says so instead of showing a time.',
    deletion: SIGNIN_DELETION_NOTE,
  }
}
