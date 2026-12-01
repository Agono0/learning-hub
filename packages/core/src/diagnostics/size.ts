/**
 * Where the local database's space goes (spec 22.19, REL-2101, REL-2102 and REL-2104).
 *
 * Tables are grouped into families, so a size problem points at something rather than at "the
 * database" (REL-2101 rule 1). A size comes from page accounting where it is available; where it is
 * not, the row count is shown and labelled as a count rather than a guessed byte figure (rule 2). The
 * append-only event tables are their own family because they grow forever by design (rule 3), and the
 * full-text table is separate because it duplicates text and is rebuildable (rule 4). The screen
 * states the file size and the free page count, so a database that grew and shrank is visible
 * (rule 5). Nothing on the screen is an estimate presented as a measurement (rule 6).
 *
 * Deleting rows frees pages inside the file without shrinking it, so the free page count is reported
 * and the vacuum is a manual action that states the space it needs (REL-2104 rules 1 to 5).
 */

export const SIZE_FAMILIES = [
  'review-events',
  'cards-and-notes',
  'sessions-and-focus',
  'social-and-groups',
  'media-references',
  'append-only-events',
  'full-text',
  'rest',
] as const
export type SizeFamily = (typeof SIZE_FAMILIES)[number]

/** REL-2102 rule 1: these grow forever by design and are kept. */
export const UNBOUNDED_TABLES = ['revlog', 'xp_events', 'elo_events'] as const

export const UNAVAILABLE = 'unavailable'

export interface TableSize {
  readonly table: string
  readonly family: SizeFamily
  /** Bytes from page accounting, when the engine can report them. */
  readonly bytes?: number
  readonly rows?: number
}

export interface FamilyTotal {
  readonly family: SizeFamily
  /** Null when no table in the family had a measured byte figure. */
  readonly bytes: number | null
  readonly rows: number
  readonly measured: boolean
}

export function familyTotals(tables: readonly TableSize[]): readonly FamilyTotal[] {
  return SIZE_FAMILIES.map((family) => {
    const inFamily = tables.filter((entry) => entry.family === family)
    const measured = inFamily.filter((entry) => typeof entry.bytes === 'number')
    return {
      family,
      bytes:
        measured.length > 0 ? measured.reduce((sum, entry) => sum + (entry.bytes ?? 0), 0) : null,
      rows: inFamily.reduce((sum, entry) => sum + (entry.rows ?? 0), 0),
      measured: measured.length > 0,
    }
  })
}

/** Rule 2: a count is labelled a count, and an unavailable figure reads as unavailable. */
export function displayFigure(total: FamilyTotal): string {
  if (total.bytes !== null) return `${total.bytes} bytes measured`
  if (total.rows > 0) return `${total.rows} rows (count)`
  return UNAVAILABLE
}

/** Rule 8: the families sum to the reported total, inside a stated tolerance. */
export function familiesSumTo(
  totals: readonly FamilyTotal[],
  reportedBytes: number,
  toleranceRatio = 0.02,
): boolean {
  const measured = totals.filter((total) => total.bytes !== null)
  if (measured.length === 0) return false
  const sum = measured.reduce((total, entry) => total + (entry.bytes ?? 0), 0)
  return Math.abs(sum - reportedBytes) <= Math.max(1, reportedBytes * toleranceRatio)
}

export interface PageReport {
  readonly pageSize: number
  readonly pageCount: number
  readonly freePages: number
}

/** REL-2104 rule 1: free pages are shown, so a file that did not shrink is visible. */
export function pageReport(input: PageReport): {
  readonly fileBytes: number
  readonly freeBytes: number
  readonly grewAndShrank: boolean
} {
  const fileBytes = input.pageSize * input.pageCount
  const freeBytes = input.pageSize * input.freePages
  return { fileBytes, freeBytes, grewAndShrank: freeBytes > 0 }
}

export type VacuumRefusal = 'needs-more-free-space' | 'write-in-progress'

/** REL-2104 rules 3 to 5: manual, confirmed with both numbers, and never under a write. */
export function planVacuum(input: {
  readonly fileBytes: number
  readonly freeBytes: number
  readonly availableBytes: number
  readonly writeInProgress: boolean
}): {
  readonly allowed: boolean
  readonly needsBytes: number
  readonly refusal?: VacuumRefusal
} {
  const needsBytes = input.fileBytes
  if (input.writeInProgress) return { allowed: false, needsBytes, refusal: 'write-in-progress' }
  if (input.availableBytes < needsBytes) {
    return { allowed: false, needsBytes, refusal: 'needs-more-free-space' }
  }
  return { allowed: true, needsBytes }
}

/** REL-2102 rule 7: a growth rate is a measurement or a stated absence, never an invention. */
export function growthStatement(rowsPerActiveDay: number | null): string {
  if (rowsPerActiveDay === null) return 'No measurement of append-only growth exists yet.'
  return `Append-only tables grow by about ${rowsPerActiveDay} rows per active day, measured.`
}
