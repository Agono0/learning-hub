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
  /**
   * The targets this page names, when the caller's links are structured rather than written as
   * `[[...]]` text (#4859). Present, the text is not parsed and these are used as they are; absent,
   * `parse` reads the text exactly as it did before, so a text-shaped caller is unaffected. The
   * diagnostics check passes the targets its own extractor produced, because this app stores a link
   * as a run ref and its plain text carries the target's title, not its brackets.
   */
  targets?: readonly string[]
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
  /**
   * Parser for one page; defaults to `linksInText`, and may throw. Not called for a page that
   * carries its own `targets`.
   */
  parse?: (text: string) => string[]
}

/**
 * Compare stored index rows with the links the page text names (KNW-420 rule 1). A page that carries
 * its own `targets` is compared against those instead of its text, which is how a caller whose links
 * are structured rather than written as `[[...]]` uses this check (#4859). A link in the text with no
 * row is missing, a row with no link in the text is stale (rule 2). Pages edited in the last minute are
 * skipped (rule 6), a page that fails to parse is listed and not counted as stale (rule 7), and each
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
      targets = page.targets ? [...page.targets] : parse(page.text)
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

/** Pages a rebuild handles in one batch (KNW-421 rule 3). */
export const REBUILD_BATCH = 500

/** Page count above which a rebuild runs in batches rather than one pass (rule 3). */
export const REBUILD_BATCH_THRESHOLD = 10_000

/** Pages a rebuild gets through in a second, for the time estimate (rule 5). */
export const REBUILD_PAGES_PER_SECOND = 200

export type RebuildScope = 'page' | 'space' | 'workspace'

export interface RebuildInput {
  pageCount: number
  scope: RebuildScope
  /** Who is asking. A workspace rebuild is an admin action (rule 6). */
  role: 'admin' | 'editor' | 'viewer'
  /** Where a stopped build left off, in pages (rule 3). */
  cursor?: number
}

export interface RebuildPlan {
  allowed: boolean
  refusal?: 'needs-admin' | 'needs-edit-rights' | 'nothing-to-do'
  /** Pages in one batch, and how many batches the run takes. */
  batchSize: number
  batches: number
  /** True when a stop can be resumed from the cursor rather than restarted. */
  resumable: boolean
  /** Where this run starts. */
  start: number
  /** Rough seconds for the remaining pages. */
  estimatedSeconds: number
}

/**
 * Plan a link index rebuild (KNW-421): who may run it, how it is batched, and
 * where it resumes. Only an admin rebuilds the workspace, an editor may rebuild a
 * page or a space, and a build over 10000 pages runs in batches of 500 that
 * resume from a stored cursor.
 */
export function planRebuild(input: RebuildInput): RebuildPlan {
  const start = Math.max(0, Math.floor(input.cursor ?? 0))
  const remaining = Math.max(0, Math.floor(input.pageCount) - start)
  const batchSize =
    input.pageCount > REBUILD_BATCH_THRESHOLD ? REBUILD_BATCH : Math.max(1, remaining)
  const plan: RebuildPlan = {
    allowed: true,
    batchSize,
    batches: remaining === 0 ? 0 : Math.ceil(remaining / batchSize),
    resumable: input.pageCount > REBUILD_BATCH_THRESHOLD,
    start,
    estimatedSeconds: Math.ceil(remaining / REBUILD_PAGES_PER_SECOND),
  }
  if (remaining === 0) return { ...plan, allowed: false, refusal: 'nothing-to-do' }
  if (input.role === 'viewer') return { ...plan, allowed: false, refusal: 'needs-edit-rights' }
  if (input.scope === 'workspace' && input.role !== 'admin') {
    return { ...plan, allowed: false, refusal: 'needs-admin' }
  }
  return plan
}

/** Rows above which a repair asks for a typed confirm (KNW-422 rule 5). */
export const REPAIR_TYPED_CONFIRM_ABOVE = 1000

/** How long a repair can be undone from its log (rule 6). */
export const REPAIR_UNDO_MS = 24 * 60 * 60 * 1000

export type RepairChoice = 'none' | 'missing' | 'stale' | 'both'

export interface RepairPlan {
  /** Rows to add to the index. */
  add: LinkFinding[]
  /** Rows to remove from the index. */
  remove: LinkFinding[]
  /** True when the person must type a confirmation before this runs (rule 5). */
  needsTypedConfirm: boolean
  /** Where a run of this size can be undone from, in epoch milliseconds. */
  undoUntil: number | null
  /** Nothing happens without a confirm (rule 2). */
  confirmed: boolean
}

/**
 * Plan a repair of the check's findings (KNW-422). The person chooses what to fix,
 * nothing is planned without a confirm, and a plan over 1000 rows is marked as
 * needing a typed confirmation. Repair writes index rows only: page text never
 * appears here, which is what makes rule 3 hold by construction.
 */
export function planRepair(
  report: IntegrityReport,
  choice: RepairChoice,
  options: { confirmed?: boolean; now?: number } = {},
): RepairPlan {
  const add = choice === 'missing' || choice === 'both' ? [...report.missing] : []
  const remove = choice === 'stale' || choice === 'both' ? [...report.stale] : []
  // Counts, not the fifty examples a report carries, decide the typed confirm.
  const rows =
    (choice === 'missing' || choice === 'both' ? report.counts.missing : 0) +
    (choice === 'stale' || choice === 'both' ? report.counts.stale : 0)
  const confirmed = options.confirmed === true
  return {
    add: confirmed ? add : [],
    remove: confirmed ? remove : [],
    needsTypedConfirm: rows > REPAIR_TYPED_CONFIRM_ABOVE,
    undoUntil: confirmed && rows > 0 ? (options.now ?? Date.now()) + REPAIR_UNDO_MS : null,
    confirmed,
  }
}

/**
 * One line describing a check, the way the panel shows it (KNW-420 rule 8): a
 * clean result names the time and the number of pages checked, and a result with
 * findings leads with the counts. The time is ISO so the panel formats it for the
 * reader's locale and digit setting.
 */
export function describeIntegrity(report: IntegrityReport): string {
  const at = new Date(report.checkedAt).toISOString()
  const { missing, stale, parseErrors } = report.counts
  if (missing === 0 && stale === 0 && parseErrors === 0) {
    return `clean: ${report.pagesChecked} pages checked at ${at}`
  }
  return `${missing} missing, ${stale} stale, ${parseErrors} parse errors across ${report.pagesChecked} pages checked at ${at}`
}
