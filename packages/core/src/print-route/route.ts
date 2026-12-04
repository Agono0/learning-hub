/**
 * Which sheet a print URL asks for (spec 10.104 PRK-001, spec 06.95 DSG-9500).
 *
 * A deck prints as a sheet of card faces, front and back, packed into pages of paper. A page prints
 * as one column of its own blocks with its name at the top of the first sheet and its address at the
 * foot of every sheet. They are two different documents with two different sets of rules, and
 * `PRINT-1` brings them to one address: `/print`.
 *
 * `?deckId=` - or no parameter at all - asks for the deck sheet. `?pageId=`, or `?sheet=page` for a
 * page nobody has chosen yet, asks for the page sheet.
 *
 * The decision lives here rather than in the route for one reason: the route, the switch beside the
 * sheet and the specs that prove both sheets print have to read the same answer, and a rule written
 * three times is a rule that disagrees with itself on the day one copy changes. The href builders are
 * here for the same reason: a link assembled by hand is a second parser, and it drifts from the
 * first one silently.
 */

/** The two documents `/print` can draw. */
export type PrintSheetKind = 'deck' | 'page'

/**
 * The page sheet's own name, as a URL writes it. Exported so a caller building an address and a test
 * asserting one name the sheet the same way, instead of each spelling the string out.
 */
export const PRINT_SHEET_PAGE: PrintSheetKind = 'page'

/** The deck sheet's own name, for the same reason. */
export const PRINT_SHEET_DECK: PrintSheetKind = 'deck'

/** Every kind, in the order the switch beside the sheet offers them. */
export const PRINT_SHEET_KINDS: readonly PrintSheetKind[] = ['deck', 'page']

/** The one route that prints both sheets. */
export const PRINT_ROUTE = '/print'

/**
 * The parameter that names a sheet directly, for a link that has no document to name yet - the page
 * sheet before a page is chosen. A deck needs no such parameter: a deckless deck sheet is the whole
 * library, which is the selection the card browser starts from.
 */
export const PRINT_SHEET_PARAM = 'sheet'

/** A print URL, read once: which sheet it asks for and the parameters that sheet needs. */
export interface PrintRouteRequest {
  /** Which sheet this URL asks for. */
  kind: PrintSheetKind
  /** The deck whose cards print; null prints the current selection. */
  deckId: string | null
  /** The card tags the selection was filtered by, as the card browser wrote them. */
  tags: string | null
  /** The review state the selection was filtered by. */
  state: string | null
  /** The layout the sheet was opened with; validated where the layout is used, not here. */
  layout: string | null
  /** The page whose sheet prints; null for a deck. */
  pageId: string | null
  /** The workspace the page lives in: a page request carries its scope on every read. */
  workspaceId: string | null
  /** Whether the page's sub-pages join the stack, as `subpages=1`. */
  subpages: boolean
}

/**
 * One parameter, trimmed, with an empty value read as absent. A URL that says `?pageId=` asks for
 * nothing in particular, so it must not switch the sheet: an empty string is not a page id, and
 * treating it as one would send a reader to an empty page sheet instead of the deck they opened.
 */
function readParam(params: URLSearchParams, name: string): string | null {
  const value = params.get(name)
  if (value === null) return null
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

/**
 * The query a print URL carries, as parameters. A bare `?` and an empty string both read as none, and
 * a whole address (`/print?pageId=…`) reads the same as its query alone, so a caller that holds
 * `location.href` and one that holds `location.search` cannot get different answers.
 */
function toParams(search: string | URLSearchParams | null | undefined): URLSearchParams {
  if (search instanceof URLSearchParams) return search
  if (search === null || search === undefined) return new URLSearchParams()
  const at = search.indexOf('?')
  return new URLSearchParams(at >= 0 ? search.slice(at + 1) : search)
}

/**
 * Read a print URL into the request the route draws.
 *
 * `sheet` wins when it names a kind, because a link that names its sheet is a link somebody wrote on
 * purpose. With no `sheet`, a page id asks for the page sheet and everything else asks for the deck
 * sheet, which keeps every print link written before this existed working unchanged.
 */
export function printRouteRequest(
  search: string | URLSearchParams | null | undefined,
): PrintRouteRequest {
  const params = toParams(search)
  const sheet = readParam(params, PRINT_SHEET_PARAM)
  const pageId = readParam(params, 'pageId')
  const kind: PrintSheetKind =
    sheet === 'page' ? 'page' : sheet === 'deck' ? 'deck' : pageId !== null ? 'page' : 'deck'
  return {
    kind,
    deckId: readParam(params, 'deckId'),
    tags: readParam(params, 'tags'),
    state: readParam(params, 'state'),
    layout: readParam(params, 'layout'),
    pageId,
    workspaceId: readParam(params, 'workspaceId'),
    subpages: params.get('subpages') === '1',
  }
}

/**
 * The href that asks for one sheet, carrying that sheet's own parameters and nothing of the other's.
 *
 * The page sheet always names itself with `sheet=page`, so a reader who follows the switch arrives
 * at the page sheet's own picker even when no page is chosen yet. The deck sheet leaves the
 * parameter out: `/print` is what a deck link has always been, and it stays that.
 */
export function printSheetHref(kind: PrintSheetKind, request: PrintRouteRequest): string {
  const params = new URLSearchParams()
  if (kind === 'page') {
    params.set(PRINT_SHEET_PARAM, 'page')
    if (request.pageId !== null) params.set('pageId', request.pageId)
    if (request.workspaceId !== null) params.set('workspaceId', request.workspaceId)
    if (request.subpages && request.pageId !== null) params.set('subpages', '1')
  } else {
    if (request.deckId !== null) params.set('deckId', request.deckId)
    if (request.tags !== null) params.set('tags', request.tags)
    if (request.state !== null) params.set('state', request.state)
    if (request.layout !== null) params.set('layout', request.layout)
  }
  const query = params.toString()
  return query.length > 0 ? `${PRINT_ROUTE}?${query}` : PRINT_ROUTE
}
