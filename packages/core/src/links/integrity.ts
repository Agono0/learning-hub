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

export interface CheckInput {
  pages: PageText[]
  /** Stored index rows for the same workspace. */
  indexRows: LinkRow[]
  /** When the check runs, in epoch milliseconds. */
  now: number
  /** Parser for one page; defaults to `linksInText`, and may throw. */
  parse?: (text: string) => string[]
}

/**
 * Compare stored index rows with the links the page text names (KNW-420 rule 1).
 * A link in the text with no row is missing, a row with no link in the text is
 * stale (rule 2). Pages edited in the last minute are skipped (rule 6), a page
 * that fails to parse is listed and not counted as stale (rule 7), and each
 * finding list carries at most fifty examples while the counts stay exact (rule 3).
 */
export function checkLinkIndex(input: CheckInput): IntegrityReport {
  const parse = input.parse ?? linksInText
  const rowsByPage = new Map<string, LinkRow[]>()
  for (const row of input.indexRows) {
    const list = rowsByPage.get(row.pageId)
    if (list) list.push(row)
    else rowsByPage.set(row.pageId, [row])
  }
  const missing: LinkFinding[] = []
  const stale: LinkFinding[] = []
  const parseErrors: ParseError[] = []
  let missingCount = 0
  let staleCount = 0
  let pagesChecked = 0
  let skippedFresh = 0
  for (const page of input.pages) {
    if (input.now - page.editedAt < INTEGRITY_FRESH_MS) {
      skippedFresh++
      continue
    }
    let targets: string[]
    try {
      targets = parse(page.text)
    } catch (error) {
      parseErrors.push({
        pageId: page.id,
        message: error instanceof Error ? error.message : String(error),
      })
      continue
    }
    pagesChecked++
    const rows = rowsByPage.get(page.id) ?? []
    const inText = new Set(targets)
    const indexed = new Set(rows.map((r) => r.target))
    for (const target of inText) {
      if (!indexed.has(target)) {
        missingCount++
        if (missing.length < INTEGRITY_EXAMPLES) missing.push({ pageId: page.id, target })
      }
    }
    for (const row of rows) {
      if (!inText.has(row.target)) {
        staleCount++
        if (stale.length < INTEGRITY_EXAMPLES) stale.push({ pageId: page.id, target: row.target })
      }
    }
  }
  return {
    checkedAt: input.now,
    pagesChecked,
    skippedFresh,
    missing,
    stale,
    parseErrors,
    counts: { missing: missingCount, stale: staleCount, parseErrors: parseErrors.length },
  }
}
