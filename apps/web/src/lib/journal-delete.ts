/**
 * The day-level delete the journal page offers (JRA-701, PLN-253 rule 5).
 *
 * The row, its sync tombstone and the XP that survives are the server's business: the route
 * `DELETE /api/journal?date=` already removes the day, records the tombstone in the same
 * transaction and keeps the XP. This file decides only what the page may offer and what it says,
 * so the rules can be checked without a browser.
 */
export interface DeletableDay {
  mood: number | null
  smallWins: string | null
  gratitude: string | null
  worryDump: string | null
}

/** idle → confirming → deleting → idle. A confirm is never skipped by a second click. */
export type DeleteStage = 'idle' | 'confirming' | 'deleting'

/**
 * Only a day the server holds a row for can be deleted. An unsaved form has nothing to remove,
 * and asking the route about a day with no entry would only earn a 404.
 */
export function canDeleteDay(entry: DeletableDay | null | undefined): boolean {
  return entry != null
}

/** The day travels in the query, as the route reads it; there is no body to get wrong. */
export function journalDeletePath(date: string): string {
  return `/api/journal?date=${encodeURIComponent(date)}`
}

/** The confirm names the day it removes, and says plainly what survives. */
export function deleteConfirmCopy(date: string, today: string): string {
  const keeps = 'The words go for good, and the day keeps the XP it already earned.'
  return date === today
    ? `Delete today's entry? ${keeps}`
    : `Delete the entry for ${date}? ${keeps}`
}

export function nextDeleteStage(
  stage: DeleteStage,
  event: 'ask' | 'cancel' | 'confirm' | 'settled',
): DeleteStage {
  if (event === 'ask') return stage === 'idle' ? 'confirming' : stage
  // Cancel cannot interrupt a request already on the wire.
  if (event === 'cancel') return stage === 'deleting' ? stage : 'idle'
  if (event === 'confirm') return stage === 'confirming' ? 'deleting' : stage
  return 'idle'
}

export function deleteOutcomeCopy(date: string, today: string): string {
  return date === today ? 'Deleted · today is blank again' : `Deleted · ${date} is blank again`
}

/** A 404 here is the honest answer for a day another device already cleared. */
export function deleteFailedCopy(message?: string): string {
  const text = message?.trim()
  if (!text) return 'Could not delete. Try again.'
  if (/no entry for that date/i.test(text)) return 'That day has nothing saved to delete.'
  return text
}

/**
 * Drop the deleted day from a cached entry list. Without this the prefill effect refills the form
 * from the cache that still holds the removed text, and a failed refetch leaves it there.
 */
export function withoutDay<T extends { date: string }>(entries: T[], date: string): T[] {
  return entries.filter((entry) => entry.date !== date)
}
