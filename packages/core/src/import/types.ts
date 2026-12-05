/**
 * Shared vocabulary for the import pipeline.
 *
 * An import is always: read the input into items, report what would happen
 * (dry run), then write on confirm. Every stage speaks these two types, so the
 * report a user confirms is built from the same objects the writer later uses.
 */

/** Where the data came from. "obsidian" is a markdown folder with vault rules. */
export type ImportSource = 'markdown' | 'obsidian' | 'csv' | 'archive'

export type IssueSeverity = 'info' | 'warning' | 'error'

/**
 * One line of the import report. `location` is the place in the INPUT (a file
 * path, `file.md:12`, `row 7, column "due"`), so a user can fix it at the
 * source instead of guessing (IPT-001 rule 3).
 */
export interface ImportIssue {
  severity: IssueSeverity
  /** Stable machine code, e.g. "encoding", "broken-embed", "cell-type". */
  code: string
  location: string
  message: string
}

export function issue(
  severity: IssueSeverity,
  code: string,
  location: string,
  message: string,
): ImportIssue {
  return { severity, code, location, message }
}

/**
 * One page or record as the confirm step receives it. The importer produces
 * this, the job stores it, and the writer consumes it, so all three agree on
 * one shape.
 */
export interface ImportableNoteShape {
  /** Path inside the imported folder, lower-cased; the repeat-import identity. */
  sourceKey: string
  title: string
  content: string
  properties?: Record<string, string>
  folderPath?: string
  /**
   * Values a source can carry that a note has its own columns for.
   *
   * Only a notes CSV this app wrote fills these in (`readNotesCsv`); a Markdown
   * page or a foreign spreadsheet leaves them undefined, and the writer falls
   * back to its own defaults. The writer re-checks each one before it reaches a
   * column, because a stored job payload is editable text.
   */
  status?: string
  supertag?: string
  /** ISO timestamps; the writer keeps them only when they are not in the future. */
  createdAt?: string
  updatedAt?: string
}

/** Count issues by severity, for the report header. */
export function countIssues(issues: readonly ImportIssue[]): {
  errors: number
  warnings: number
  infos: number
} {
  let errors = 0
  let warnings = 0
  let infos = 0
  for (const item of issues) {
    if (item.severity === 'error') errors += 1
    else if (item.severity === 'warning') warnings += 1
    else infos += 1
  }
  return { errors, warnings, infos }
}
