/**
 * Copying text out of a search result, and out of the page it opens (spec 09 COL-431).
 *
 * Two different copies, two different rules, and the difference is the whole point of the entry:
 *
 *   snippet  the fragment the search already showed the reader. It travels with the page title and
 *            the author name (rule 1), because a copied fragment with no attribution is a quote
 *            nobody can check. It is allowed even on a no-copy page (rule 4): the reader has already
 *            seen it, so blocking the copy protects nothing.
 *   page     the whole current text, allowed to anyone who may read the page (rule 2). Only the
 *            CURRENT version: a copy that silently came from an older version is a document that
 *            disagrees with the page it names, so an older version is refused rather than served.
 *
 * Two people copy differently. A member copies plainly. A guest with view-only access copies with a
 * line naming the workspace (rule 3), because that text is about to leave the workspace inside
 * somebody else's document and the reader of that document should know where it came from.
 *
 * A page deleted in the last day copies nothing and says the page is gone (rule 5). That window is
 * the one where a person can still be holding a link to it, so "gone" is a better answer than a
 * silent empty clipboard.
 *
 * Pure: every fact comes in as evidence, so each rule has a test that does not need a database.
 */
export type CopyScope = 'snippet' | 'page'

export interface CopyEvidence {
  /** The copier may read the page right now. */
  canRead: boolean
  /** A guest with view-only access: the copy carries the workspace line (rule 3). */
  viewOnly: boolean
  /** An owner marked the page no-copy (rule 4). */
  noCopy: boolean
  pageExists: boolean
  /** Deleted within the last 24 hours (rule 5). */
  deletedWithinADay: boolean
  /** The page's current version, which is the only one that may be copied (rule 2). */
  currentVersion: number
}

export interface CopyRequest {
  scope: CopyScope
  title: string
  author: string
  workspaceName: string
  /** The fragment, for a snippet copy. */
  snippet?: string
  /** The page's current text, for a page copy. */
  pageText?: string
  /** The version the caller believes it is copying. Omitted means "the current one". */
  version?: number
}

export type CopyOutcome =
  | { ok: false; reason: 'gone'; messageKey: string }
  | { ok: false; reason: 'no-copy'; messageKey: string }
  | { ok: false; reason: 'not-readable'; messageKey: string }
  | { ok: false; reason: 'not-current'; messageKey: string }
  | {
      ok: true
      /** What goes on the clipboard, attribution included. */
      text: string
      /** The workspace line, or null for a member copying. */
      attribution: string | null
      messageKey: string
    }

/** The byline every copy carries: a fragment or a page with no author is a quote nobody can check. */
function byline(request: CopyRequest): string {
  const author = request.author.trim()
  return author ? `${request.title} — ${author}` : request.title
}

export function copySearchResult(request: CopyRequest, evidence: CopyEvidence): CopyOutcome {
  if (!evidence.pageExists || evidence.deletedWithinADay) {
    return { ok: false, reason: 'gone', messageKey: 'collab.search.copy.gone' }
  }
  if (!evidence.canRead) {
    return { ok: false, reason: 'not-readable', messageKey: 'collab.search.copy.not-readable' }
  }

  const attribution = evidence.viewOnly ? `${request.workspaceName}`.trim() || null : null
  const attributionLine = attribution ? `\n\n— ${attribution}` : ''

  if (request.scope === 'snippet') {
    const body = (request.snippet ?? '').trim()
    if (!body) return { ok: false, reason: 'gone', messageKey: 'collab.search.copy.gone' }
    return {
      ok: true,
      text: `${byline(request)}\n\n${body}${attributionLine}`,
      attribution,
      messageKey: 'collab.search.copy.snippet',
    }
  }

  // Whole page: an owner's no-copy mark wins over the copier's read access (rule 4).
  if (evidence.noCopy) {
    return { ok: false, reason: 'no-copy', messageKey: 'collab.search.copy.no-copy' }
  }
  if (request.version !== undefined && request.version !== evidence.currentVersion) {
    return { ok: false, reason: 'not-current', messageKey: 'collab.search.copy.not-current' }
  }
  const body = (request.pageText ?? '').trim()
  if (!body) return { ok: false, reason: 'gone', messageKey: 'collab.search.copy.gone' }
  return {
    ok: true,
    text: `${byline(request)}\n\n${body}${attributionLine}`,
    attribution,
    messageKey: 'collab.search.copy.page',
  }
}
