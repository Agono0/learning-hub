/**
 * Link index integrity (spec 05.28, KNW-420).
 *
 * `noteLinks` is written when a link is saved; nothing checks that it still
 * matches the page text. This module is that check, as a pure function: it reads
 * pages and index rows and reports where the two disagree. It writes nothing.
 */

/** Most examples of each finding a report carries (KNW-420 rule 3). */
export const INTEGRITY_EXAMPLES = 50

/** A page edited this recently is skipped, to avoid false findings (rule 6). */
export const INTEGRITY_FRESH_MS = 60_000

/** One stored index row: a page links to a target. */
export interface LinkRow {
  pageId: string
  target: string
}

/** A page and when it was last edited, in epoch milliseconds. */
export interface PageText {
  id: string
  text: string
  editedAt: number
}

export interface LinkFinding {
  pageId: string
  target: string
}

export interface ParseError {
  pageId: string
  message: string
}

export interface IntegrityReport {
  /** When the check ran, in epoch milliseconds. */
  checkedAt: number
  /** Pages actually compared. */
  pagesChecked: number
  /** Pages left out because they were edited too recently. */
  skippedFresh: number
  /** Links in the text with no index row. */
  missing: LinkFinding[]
  /** Index rows with no link in the text. */
  stale: LinkFinding[]
  /** Pages that could not be parsed, listed and not counted as stale (rule 7). */
  parseErrors: ParseError[]
  counts: { missing: number; stale: number; parseErrors: number }
}

const LINK_RE = /\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|[^\]]*)?\]\]/g

/** Every link target a page text names, in order, without duplicates. */
export function linksInText(text: string): string[] {
  const out = new Set<string>()
  LINK_RE.lastIndex = 0
  let m: RegExpExecArray | null
  while ((m = LINK_RE.exec(text)) !== null) out.add(m[1].trim())
  return [...out]
}
