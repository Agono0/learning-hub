/**
 * Cross domain synthesis suggestions (spec 05 KNW-207).
 *
 * GET  /api/pages/graph/syntheses?workspaceId=
 *   Pairs of pages in different clusters that share neighbours and do not link each other, each with
 *   the pages they share and the link types that reach those pages. Capped at ten with a true count,
 *   and a pair dismissed in the last 90 days is left out. The caveat that a suggestion is structural
 *   belongs to the surface, not to this payload.
 * POST /api/pages/graph/syntheses?workspaceId=
 *   { action: 'accept', from, to, context? } writes a related link from one page to the other and
 *   drops any dismissal of the pair. { action: 'dismiss', from, to } stores the dismissal date.
 */
import { z } from 'zod'
import { storedLinkGraph, storedOutgoingLinks } from '@learning-hub/db/repos/page-graph'
import { setLinkAnnotation } from '@learning-hub/db/repos/page-link-annotations'
import { getStoredPage, listStoredPages, updateStoredPage } from '@learning-hub/db/repos/pages'
import {
  clearSynthesisDismissal,
  dismissSynthesis,
  listSynthesisDismissals,
} from '@learning-hub/db/repos/synthesis-dismissals'
import { MAX_LINK_CONTEXT, detectClusters, synthesisPairs } from '@learning-hub/core/pages/index'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../_collab'
import { linkTypeMap, typeOfStep } from '../../_link-types'

/**
 * Access (PRM-080, deny by default): a workspace member of the workspace in the query, which
 * `pageScope` resolves and every read below is scoped to. No anonymous path, no public list entry.
 * Both verbs need the member to write a page, so they are declared the same way.
 */
export const access = { public: false, scope: 'workspace-member' } as const

const querySchema = z.object({ workspaceId: z.string().optional() }).strict()

const bodySchema = z.discriminatedUnion('action', [
  z
    .object({
      action: z.literal('accept'),
      from: z.string().min(1),
      to: z.string().min(1),
      context: z.string().max(MAX_LINK_CONTEXT).optional(),
    })
    .strict(),
  z
    .object({ action: z.literal('dismiss'), from: z.string().min(1), to: z.string().min(1) })
    .strict(),
])

/** The top level folder of each page, which is the second way a pair counts as cross domain. */
function topLevelFolders(workspaceId: string): Map<string, string> {
  const pages = listStoredPages(workspaceId)
  const parent = new Map(pages.map((page) => [page.id, page.parentId]))
  const out = new Map<string, string>()
  for (const page of pages) {
    let current = page.id
    let guard = 0
    for (;;) {
      const next = parent.get(current)
      if (next === null || next === undefined || guard++ > 100) break
      current = next
    }
    if (current !== page.id) out.set(page.id, current)
  }
  return out
}

/** The suggestions of one workspace, with the shared pages and their link types named. */
function synthesisView(workspaceId: string) {
  const graph = storedLinkGraph(workspaceId)
  const titles = new Map(graph.nodes.map((node) => [node.id, node.title]))
  const labels = detectClusters(graph)
  const types = linkTypeMap(graph.nodes.map((node) => node.id))
  const { rows, total } = synthesisPairs(graph, labels, {
    domains: topLevelFolders(workspaceId),
    dismissed: listSynthesisDismissals(workspaceId),
    now: Date.now(),
  })
  return {
    rows: rows.map((row) => ({
      from: { id: row.from, title: titles.get(row.from) ?? '' },
      to: { id: row.to, title: titles.get(row.to) ?? '' },
      shared: row.shared.map((id) => ({
        id,
        title: titles.get(id) ?? '',
        fromType: typeOfStep(types, row.from, id),
        toType: typeOfStep(types, row.to, id),
      })),
      sharedCount: row.sharedCount,
    })),
    total,
    cap: 10,
  }
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { allowMember: true })
  const workspaceId = pageScope(req, 'content.edit')
  readQuery(req, querySchema)
  return Response.json(synthesisView(workspaceId))
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { allowMember: true })
  const workspaceId = pageScope(req, 'content.edit')
  const body = await readJson(req, bodySchema)
  if (body.action === 'dismiss') {
    if (body.from === body.to) throw new ApiError(400, 'A pair needs two different pages')
    const dismissedAt = dismissSynthesis({ workspaceId, from: body.from, to: body.to })
    return Response.json({ dismissed: { from: body.from, to: body.to, dismissedAt } })
  }
  const view = synthesisView(workspaceId)
  const offered = view.rows.some(
    (row) =>
      (row.from.id === body.from && row.to.id === body.to) ||
      (row.from.id === body.to && row.to.id === body.from),
  )
  if (!offered) throw new ApiError(400, 'That pair is not a suggestion right now')
  const page = getStoredPage(body.from, workspaceId)
  const markdown = `${page.markdown.trimEnd()}\n\n[[${body.to}]]\n`
  updateStoredPage(body.from, workspaceId, { markdown })
  const link = storedOutgoingLinks(body.from, workspaceId)
    .filter((row) => row.targetPageId === body.to)
    .at(-1)
  const annotation = link
    ? setLinkAnnotation({
        workspaceId,
        pageId: body.from,
        sourceBlockId: link.sourceBlockId,
        occurrence: link.occurrence,
        targetPageId: body.to,
        type: 'related',
        context: body.context ?? null,
      })
    : null
  clearSynthesisDismissal({ workspaceId, from: body.from, to: body.to })
  return Response.json({
    accepted: { from: body.from, to: body.to },
    link: link ?? null,
    annotation,
  })
})
