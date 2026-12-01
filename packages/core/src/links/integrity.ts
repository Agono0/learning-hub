/**
 * Knowledge integrity check (spec 05.28 KNW-340).
 *
 * Compares the links typed in a page with the rows in the index. A missing
 * row is a link in the text with no index row; a stale row is an index row
 * with no link in the text. The check is read only, reports counts and the
 * first 50 examples of each kind, skips pages edited in the last 60 seconds
 * so a just-saved page does not produce false findings, and lists a page that
 * fails to parse with its error instead of counting it as stale.
 *
 * Pure: the caller supplies typed links and index rows.
 */

export const EXAMPLE_LIMIT = 50
export const SKIP_RECENT_MS = 60_000

export interface TypedLink {
  pageId: string
  target: string
}

export interface IndexRow {
  pageId: string
  target: string
}

export interface Finding {
  pageId: string
  target: string
}

export interface PageState {
  pageId: string
  typed: readonly TypedLink[]
  rows: readonly IndexRow[]
  editedAt: number
  /** Set when the page did not parse; it is then never counted as stale. */
  parseError?: string
}

export interface IntegrityResult {
  checkedPages: number
  skippedRecent: number
  missing: { count: number; examples: Finding[] }
  stale: { count: number; examples: Finding[] }
  parseFailures: { pageId: string; error: string }[]
  finishedAt: number
  clean: boolean
}

const key = (pageId: string, target: string) => `${pageId}\u0000${target}`

function group(findings: Finding[]): { count: number; examples: Finding[] } {
  return { count: findings.length, examples: findings.slice(0, EXAMPLE_LIMIT) }
}

/** Runs the read-only check over the pages the caller could read. */
export function checkIntegrity(pages: readonly PageState[], nowMs: number): IntegrityResult {
  const missing: Finding[] = []
  const stale: Finding[] = []
  const parseFailures: { pageId: string; error: string }[] = []
  let checked = 0
  let skipped = 0

  for (const page of pages) {
    if (nowMs - page.editedAt < SKIP_RECENT_MS) {
      skipped += 1
      continue
    }
    if (page.parseError) {
      parseFailures.push({ pageId: page.pageId, error: page.parseError })
      continue
    }
    checked += 1
    const typedKeys = new Set(page.typed.map((t) => key(t.pageId, t.target)))
    const rowKeys = new Set(page.rows.map((r) => key(r.pageId, r.target)))
    for (const t of page.typed)
      if (!rowKeys.has(key(t.pageId, t.target)))
        missing.push({ pageId: t.pageId, target: t.target })
    for (const r of page.rows)
      if (!typedKeys.has(key(r.pageId, r.target)))
        stale.push({ pageId: r.pageId, target: r.target })
  }

  return {
    checkedPages: checked,
    skippedRecent: skipped,
    missing: group(missing),
    stale: group(stale),
    parseFailures,
    finishedAt: nowMs,
    clean: missing.length === 0 && stale.length === 0 && parseFailures.length === 0,
  }
}

/** A clean result states the time and the number of pages checked. */
export function resultSummary(r: IntegrityResult): string {
  if (r.clean) return `Clean. ${r.checkedPages} pages checked at ${r.finishedAt}.`
  return `${r.missing.count} missing, ${r.stale.count} stale, ${r.parseFailures.length} unreadable across ${r.checkedPages} pages.`
}

/** The weekly run happens in idle time; an on-demand run never waits. */
export function dueForWeekly(lastRunAt: number | null, nowMs: number): boolean {
  return lastRunAt === null || nowMs - lastRunAt >= 7 * 24 * 60 * 60 * 1000
}
