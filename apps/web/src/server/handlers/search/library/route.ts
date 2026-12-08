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
  listAttachmentIndexRows,
  listSearchableDocuments,
  listSearchableHighlights,
} from '@learning-hub/db/repos/library-search'
import {
  indexablePageIds,
  rebuildProgressOf,
  rebuildRequired,
} from '@learning-hub/db/repos/search-index'
// `search-index` does not export this; the one constant the install workspace is named by lives in
// `plans-usage`, which is where `sourcesWorkspace` reads it too.
import { LOCAL_WORKSPACE_ID } from '@learning-hub/db/repos/plans-usage'
import { listPageWorkspaces } from '@learning-hub/db/repos/workspaces'
import * as inkSearchRepo from '@learning-hub/db/repos/ink-search'
import * as sitesRepo from '@learning-hub/db/repos/sites'
import {
  HIGHLIGHT_STATE_FILTERS,
  type HighlightStateFilter,
} from '@learning-hub/core/search/highlights'
import { resolveIndexState, runLibrarySearch } from '@learning-hub/core/search/library-run'
import { UNIFIED_KINDS, type UnifiedKind } from '@learning-hub/core/search/unified'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal, requireWorkspaceMember } from '@/lib/auth'
import { sourcesWorkspace } from '../../reading/_workspace'
import { searchSources } from '@/server/search-sources'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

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
    if (!workspace) throw new ApiError(404, 'Workspace not found')
    // The id came from the query, so it is the caller's claim. Existence is not a seat: a key
    // pinned to one workspace would otherwise search another one's pages.
    requireWorkspaceMember(principal, workspaceId)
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
      // Scoped, not install-wide (#3413): the install workspace asks for its own ink, and a search
      // in any other workspace is told ink was not searched rather than handed this one's.
      ink: () =>
        inkSearchable
          ? inkSearchRepo.listSearchableInk({ workspaceId: sourceWorkspace }).map((page) => ({
              ...page,
              title: page.ownerId,
            }))
          : [],
      inkPagesUnrecognized: () =>
        inkSearchable ? inkSearchRepo.inkPagesUnrecognized({ workspaceId: sourceWorkspace }) : 0,
      attachments: () =>
        workspaceId === '' ? [] : listAttachmentIndexRows({ workspaceId, siteId, includeTrash }),
      extras: searchSources.providers(),
    },
  )
  return Response.json({ ok: true, ...result }, { headers: { 'cache-control': 'no-store' } })
})
