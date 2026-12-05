/**
 * /api/search/library: one search over documents, highlights and their notes, recognized handwriting and the text
 * inside attached files (SRCH-1).
 *
 * GET ?q=…&state=all|new|kept|discarded&kind=document,highlight,annotation,ink,attachment[,ext:<id>]
 *       &limit=<per kind, 1-100>&workspaceId=<id>&site=<siteId>&trash=1&digits=1
 *   -> 200 { ok, state, stateKey, indexState, groups, shown, matched, truncated, pendingKinds, skippedKinds,
 *            inkUnrecognized, inkCountLineKey, actions, line, chips, errors, unapplied, privacy }
 *   -> 400 an unknown kind or state, a query over 400 characters
 *   -> 404 a workspace or site that is not there
 *
 * The route gathers evidence and hands it to `runLibrarySearch`; the matching, the ranking and the three answers
 * (nothing matched, too slow, index not built) are the core's. Attached-file text needs a workspace (it lives in that
 * workspace's page index); without one that kind is simply not asked. The query text is never logged: only a count
 * and a duration may be kept, as `privacy.ts` states, and this route keeps neither.
 */
import {
  inkSearchRepo,
  indexablePageIds,
  listAttachmentIndexRows,
  listPageWorkspaces,
  listSearchableDocuments,
  listSearchableHighlights,
  LOCAL_WORKSPACE_ID,
  principalLookup,
  rebuildProgressOf,
  rebuildRequired,
  sitesRepo,
} from '@learning-hub/db'
import {
  HIGHLIGHT_STATE_FILTERS,
  type HighlightStateFilter,
} from '@learning-hub/core/search/highlights'
import { resolveIndexState, runLibrarySearch } from '@learning-hub/core/search/library-run'
import { UNIFIED_KINDS, type UnifiedKind } from '@learning-hub/core/search/unified'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { sourcesWorkspace } from '../../reading/_workspace'
import { searchSources } from '@/server/search-sources'

const MAX_QUERY = 400

function parseKinds(params: URLSearchParams): UnifiedKind[] {
  const asked = params
    .getAll('kind')
    .flatMap((value) => value.split(','))
    .map((value) => value.trim())
    .filter((value) => value.length > 0)
  const known = new Set<string>([
    ...UNIFIED_KINDS,
    ...searchSources.providers().map((p) => `ext:${p.id}`),
  ])
  const unknown = asked.find((value) => !known.has(value))
  if (unknown !== undefined) throw new ApiError(400, 'Unknown kind')
  return asked as UnifiedKind[]
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const sourceWorkspace = sourcesWorkspace(principal)
  const url = new URL(req.url)
  const text = url.searchParams.get('q') ?? ''
  if (text.length > MAX_QUERY) throw new ApiError(400, 'The search is too long')
  const state = (url.searchParams.get('state') ?? 'all') as HighlightStateFilter
  if (!HIGHLIGHT_STATE_FILTERS.includes(state)) throw new ApiError(400, 'Unknown state')
  const kinds = parseKinds(url.searchParams)
  const limit = Number(url.searchParams.get('limit') ?? 25)

  const workspaceId = (url.searchParams.get('workspaceId') ?? '').trim()
  let siteId: string | undefined
  if (workspaceId !== '') {
    const workspace = listPageWorkspaces().find(
      (row) => row.id === workspaceId && row.deletedAt === null,
    )
    // A workspace the reader may not act in answers exactly like one that is not there. The
    // attachment half of this search reads that workspace's page index, so a foreign id here was
    // a cross-workspace read; a 403 would also confirm the id exists.
    const seated =
      (principal.via !== 'api_key' || principal.workspaceId === workspaceId) &&
      principalLookup().actorOwnsOrBelongs(principal.actorId, workspaceId)
    if (!workspace || !seated) throw new ApiError(404, 'Workspace not found')
    const siteParam = (url.searchParams.get('site') ?? '').trim()
    if (siteParam !== '') {
      const site = sitesRepo.getSite(siteParam)
      if (!site || site.workspaceId !== workspaceId) throw new ApiError(404, 'Site not found')
      siteId = site.id
    }
  }
  const includeTrash = url.searchParams.get('trash') === '1'

  const indexState = resolveIndexState(
    workspaceId === ''
      ? null
      : {
          pageCount: indexablePageIds(workspaceId).length,
          rebuildRequired: rebuildRequired(),
          indexedPages: rebuildProgressOf({ workspaceId }).done,
        },
  )

  // Handwriting has no workspace of its own: an ink row belongs to a note, source, document,
  // review or page, and only two of those reach a workspace (see #3413). Until that is scoped, ink
  // is the install's own, so it is searched only for a principal acting in the install workspace.
  // Anyone else is told the kind was not searched rather than handed the install's handwriting.
  const inkSearchable = sourceWorkspace === LOCAL_WORKSPACE_ID

  const result = runLibrarySearch(
    {
      text,
      highlightState: state,
      kinds,
      perKindLimit: limit,
      foldDigits: url.searchParams.get('digits') === '1',
      skippedKinds: inkSearchable ? [] : ['ink'],
    },
    {
      now: Date.now,
      indexState,
      documents: () => listSearchableDocuments({ workspaceId: sourceWorkspace }),
      highlights: () => listSearchableHighlights({ workspaceId: sourceWorkspace }),
      ink: () =>
        inkSearchRepo.listSearchableInk().map((page) => ({
          ...page,
          title: page.ownerId,
        })),
      inkPagesUnrecognized: () => inkSearchRepo.inkPagesUnrecognized(),
      attachments: () =>
        workspaceId === '' ? [] : listAttachmentIndexRows({ workspaceId, siteId, includeTrash }),
      extras: searchSources.providers(),
    },
  )
  return Response.json({ ok: true, ...result }, { headers: { 'cache-control': 'no-store' } })
})
