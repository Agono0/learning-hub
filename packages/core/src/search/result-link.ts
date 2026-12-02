/**
 * Result links for shared search (spec 09 COL-125 rules 2-5, 7 and 8).
 *
 * A result someone sends to another learner is a link to a QUERY plus the object it pointed at,
 * never to a stored result row. Opening it runs the query again and re-checks access against the
 * opener's own permissions, so a link can never hand out a title the opener may not read (rule 7).
 *
 * Four answers, and only one of them names anything:
 *   open-block  the match is still there; open the page at the block
 *   open-page   the block moved or was removed; open the page where it now survives (COL-123 rule 8)
 *   gone        the object is gone, or the opener never had access: same message either way, so a
 *               link cannot be used to test whether a page exists (rule 5)
 *   revoked     the opener could read it before and cannot now: the permission message may name the
 *               title, because the title was already known to them (rule 4)
 *
 * The module is pure: the caller supplies the evidence (`pageExists`, `blockExists`, `canReadNow`,
 * `previouslyRead`, `workspaceAllowsRequest`), so the rule is testable without a database and the
 * route cannot decide a title is safe on its own.
 */

/** What a result link points at. Comment and attachment results arrive with the index rows (COL-120). */
export const RESULT_LINK_KINDS = ['page', 'block'] as const
export type ResultLinkKind = (typeof RESULT_LINK_KINDS)[number]

export interface ResultLink {
  /** The query that produced the result, so the search box can be refilled with it. */
  query: string
  kind: ResultLinkKind
  /** The object id as it appears in the link: a page id, or `pageId#blockId` for a block. */
  id: string
  pageId: string
  blockId: string | null
}

export type ResultLinkState = 'open-block' | 'open-page' | 'gone' | 'revoked'

export interface ResultLinkEvidence {
  pageExists: boolean
  blockExists: boolean
  /** Whether the opener may read the page now. */
  canReadNow: boolean
  /** Whether the opener read it before access changed. Without a history record this is false. */
  previouslyRead: boolean
  /** Whether this workspace lets a reader ask for access (rule 8: an invite request, not an override). */
  workspaceAllowsRequest: boolean
}

export interface ResultLinkOutcome {
  state: ResultLinkState
  /** Catalog key for the message the client shows. Never English prose from here. */
  messageKey: string
  /** Where to send the reader, or null when there is nothing to open. */
  openPath: string | null
  /** True only for a previous reader whose access was revoked. */
  showTitle: boolean
  requestAccess: boolean
  /** The query, for the prefilled search action and for the search box. */
  prefilledQuery: string
  /** One log record: a state, never a query, a page name or a title. */
  logLine: string
}

const MAX_QUERY = 400
const MAX_ID = 400

/** `/search/result?q=…&kind=…&id=…`, the shape the client shares. */
export function buildResultLink(input: {
  query: string
  kind: ResultLinkKind
  id: string
}): string {
  const params = new URLSearchParams()
  params.set('q', input.query)
  params.set('kind', input.kind)
  params.set('id', input.id)
  return `/search/result?${params.toString()}`
}

/**
 * Read a link's parameters. Returns null when the link is unusable (no query, an unknown kind, no
 * id, or a block link without a page), so the route answers 400 instead of opening something else.
 */
export function parseResultLink(params: { get(name: string): string | null }): ResultLink | null {
  const query = (params.get('q') ?? '').slice(0, MAX_QUERY)
  const kind = params.get('kind') ?? ''
  const id = (params.get('id') ?? '').slice(0, MAX_ID)
  if (!query.trim() || !id.trim()) return null
  if (!(RESULT_LINK_KINDS as readonly string[]).includes(kind)) return null
  if (kind === 'block') {
    const [pageId, blockId, ...rest] = id.split('#')
    if (!pageId || !blockId || rest.length > 0) return null
    return { query, kind: 'block', id, pageId, blockId }
  }
  if (id.includes('#')) return null
  return { query, kind: 'page', id, pageId: id, blockId: null }
}

/** The one place a title may be shown: a reader who had access, and no longer does. */
export function resolveResultLink(
  link: ResultLink,
  evidence: ResultLinkEvidence,
): ResultLinkOutcome {
  const base = { prefilledQuery: link.query, requestAccess: false, openPath: null as string | null }

  if (!evidence.canReadNow) {
    if (evidence.previouslyRead) {
      return {
        ...base,
        state: 'revoked',
        messageKey: 'collab.search.link.revoked',
        showTitle: true,
        requestAccess: evidence.workspaceAllowsRequest,
        logLine: 'result-link state=revoked',
      }
    }
    // Never had access, or it is gone: the same answer, so a link cannot be used to probe a page.
    return {
      ...base,
      state: 'gone',
      messageKey: 'collab.search.link.gone',
      showTitle: false,
      logLine: 'result-link state=gone',
    }
  }

  if (!evidence.pageExists) {
    return {
      ...base,
      state: 'gone',
      messageKey: 'collab.search.link.gone',
      showTitle: false,
      logLine: 'result-link state=gone',
    }
  }

  if (link.kind === 'block' && link.blockId !== null) {
    if (!evidence.blockExists) {
      return {
        ...base,
        state: 'open-page',
        messageKey: 'collab.search.link.block-gone',
        showTitle: false,
        openPath: `/pages/${link.pageId}`,
        logLine: 'result-link state=open-page',
      }
    }
    return {
      ...base,
      state: 'open-block',
      messageKey: 'collab.search.link.block',
      showTitle: false,
      openPath: `/pages/${link.pageId}#${link.blockId}`,
      logLine: 'result-link state=open-block',
    }
  }

  return {
    ...base,
    state: 'open-page',
    messageKey: 'collab.search.link.page',
    showTitle: false,
    openPath: `/pages/${link.pageId}`,
    logLine: 'result-link state=open-page',
  }
}
