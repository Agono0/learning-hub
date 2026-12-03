/**
 * The definition of done for an accessibility feature (MNT-002).
 *
 * A feature is not done because it renders. It is done when every row of the definition is answered,
 * a reviewer has signed off, and any exception is written down with who allowed it and why.
 *
 * What it does not do: it does not check a branch. It scores one definition-of-done record.
 */

/** One row of the definition. */
export interface DodRow {
  id: string
  key: string
  required: boolean
}

/** The rows (rule 1). */
export const DOD_ROWS: readonly DodRow[] = [
  { id: 'keyboard', key: 'a16.maint.dod.keyboard', required: true },
  { id: 'names', key: 'a16.maint.dod.names', required: true },
  { id: 'focus', key: 'a16.maint.dod.focus', required: true },
  { id: 'rtl', key: 'a16.maint.dod.rtl', required: true },
  { id: 'contrast', key: 'a16.maint.dod.contrast', required: true },
  { id: 'tests', key: 'a16.maint.dod.tests', required: true },
  { id: 'docs', key: 'a16.maint.dod.docs', required: true },
  { id: 'manual', key: 'a16.maint.dod.manual', required: false },
] as const

/** An exception to a row (rule 4). */
export interface DodException {
  rowId: string
  reason: string
  allowedBy: string
  until: number | null
}

/** The record for one feature. */
export interface DodRecord {
  feature: string
  /** The note per row, keyed by row id (rule 2). */
  notes: Record<string, string>
  signedOffBy: string | null
  exceptions: DodException[]
}

/** Rows that are unanswered and have no exception. */
export function missingRows(record: DodRecord): string[] {
  const excused = new Set(record.exceptions.map((e) => e.rowId))
  return DOD_ROWS.filter((row) => {
    if (excused.has(row.id)) return false
    const note = record.notes[row.id]
    return note === undefined || note.trim() === ''
  }).map((row) => row.id)
}

/** True when the feature is done (rules 2 and 3). */
export function isDone(record: DodRecord): boolean {
  return missingRows(record).length === 0 && (record.signedOffBy ?? '').trim() !== ''
}

/** Exceptions that have expired, which stop a feature counting as done (rule 4). */
export function expiredExceptions(record: DodRecord, now: number): DodException[] {
  return record.exceptions.filter((e) => e.until !== null && e.until <= now)
}

/** The template a new record starts from (rule 5). */
export function dodTemplate(feature: string): string {
  const lines = [`Feature: ${feature}`, '']
  for (const row of DOD_ROWS) lines.push(`${row.required ? '[ ]' : '[optional]'} ${row.id}: `)
  lines.push('', 'Signed off by: ')
  return lines.join('\n')
}
