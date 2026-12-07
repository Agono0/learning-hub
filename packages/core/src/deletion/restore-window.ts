/**
 * What a person can get back after deleting their own content (#3811, REL-1906).
 *
 * The policy this encodes, decided for Learning Hub rather than inferred here:
 *
 *   - content a person authored themselves, deleted within the last 30 days, is restorable;
 *   - a row that was anonymised is not, because anonymising is one way: the row that survived no
 *     longer holds the person's data, and re-attaching it would write a different record rather
 *     than restore the old one;
 *   - only the workspace owner may ask.
 *
 * Two facts about this tree shape what the module can promise. `workspace_pages` records
 * `deleted_at`, so a page's deletion has a date to measure against the window. Decks, cards and
 * notes record no deletion at all: the deletion registry says those tables carry no account column
 * and are removed with the database, not row by row, so there is no deleted row to bring back and
 * nothing to measure. `contentRestoreStatement` says that in words, because a response that lists
 * only the pages would let a person infer their decks were considered and found empty.
 */

/** The window the policy states. A deployment that changes it changes this one line. */
export const CONTENT_RESTORE_WINDOW_DAYS = 30

/** Why a requested row was not brought back. */
export type RestoreSkipReason =
  | 'older-than-window'
  | 'not-found'
  | 'anonymised'
  /** The row was eligible and the restore itself refused: named rather than counted. */
  | 'restore-failed'

export interface DeletedContentRow {
  readonly id: string
  readonly title: string
  /** Epoch milliseconds, as the table records it. */
  readonly deletedAt: number
  /** The principal the row belonged to; an anonymised ref means the row was anonymised. */
  readonly ownerRef: string | null
}

export interface NotRestored {
  readonly id: string
  readonly title: string
  readonly reason: RestoreSkipReason
  /** Set only for `restore-failed`: what the store said, so the response is not a bare refusal. */
  readonly detail?: string
}

export interface ContentRestorePlan {
  readonly restore: readonly DeletedContentRow[]
  readonly notRestored: readonly NotRestored[]
}

/** The prefix `accountRef` gives an anonymised row (packages/db/src/repos/account-deletion.ts). */
const ANONYMISED_PREFIX = 'anon-'

export function isAnonymisedRef(ref: string | null): boolean {
  return ref !== null && ref.startsWith(ANONYMISED_PREFIX)
}

/**
 * Which of the requested rows may be restored, and why the rest may not. Pure: it decides from the
 * rows it is given, so the same decision runs in a test and in the route.
 */
export function planContentRestore(input: {
  readonly rows: readonly DeletedContentRow[]
  /** The rows asked for; omit to consider every deleted row in the workspace. */
  readonly requestedIds?: readonly string[]
  readonly now: number
  readonly windowDays?: number
}): ContentRestorePlan {
  const windowDays = input.windowDays ?? CONTENT_RESTORE_WINDOW_DAYS
  const cutoff = input.now - windowDays * 24 * 60 * 60 * 1000
  const byId = new Map(input.rows.map((row) => [row.id, row]))
  const wanted = input.requestedIds ?? input.rows.map((row) => row.id)
  const restore: DeletedContentRow[] = []
  const notRestored: NotRestored[] = []
  const seen = new Set<string>()
  for (const id of wanted) {
    if (seen.has(id)) continue
    seen.add(id)
    const row = byId.get(id)
    if (!row) {
      notRestored.push({ id, title: '', reason: 'not-found' })
      continue
    }
    if (isAnonymisedRef(row.ownerRef)) {
      notRestored.push({ id, title: row.title, reason: 'anonymised' })
      continue
    }
    if (row.deletedAt < cutoff) {
      notRestored.push({ id, title: row.title, reason: 'older-than-window' })
      continue
    }
    restore.push(row)
  }
  return { restore, notRestored }
}

/** The kinds the policy names that this tree cannot restore, and the reason, in the same order. */
export const NOT_COVERED_KINDS = ['decks', 'cards', 'notes'] as const

/** The sentence the response carries, generated from the window rather than typed beside it. */
/** The catalog key the sentence lives under, so a screen can show it in the reader's language. */
export const CONTENT_RESTORE_STATEMENT_KEY = 'ptrash.restore.notCovered'

export function contentRestoreStatement(windowDays: number = CONTENT_RESTORE_WINDOW_DAYS): string {
  return `This restores pages deleted in the last ${windowDays} days. Decks, cards and notes are not restored: those tables keep no record of when a row was deleted, so there is nothing to measure a window against and nothing to bring back.`
}
