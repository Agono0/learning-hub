/**
 * What two pages share (spec 05 KNW-203).
 *
 * GET  /api/pages/graph/common?workspaceId=&from=&to=
 *   The pages that link to both, each with its link type to each side and a strong bridge mark when
 *   both types agree; the tags both pages carry; and up to three pages that would bridge the pair.
 *   The core decides the lists, this route reads the graph, the annotations and the tag index.
 * POST /api/pages/graph/common?workspaceId=
 *   { from, to, bridge, context? } accepts one suggestion: it writes the missing link in the bridge
 *   page and records the words of the suggestion as the link's context line. Only a candidate the
 *   read side actually offers is accepted, so the endpoint cannot be used to write arbitrary links.
 */
import { z } from 'zod'
import { listPageTags } from '@learning-hub/db/repos/note-tag-index'
import { storedLinkGraph, storedOutgoingLinks } from '@learning-hub/db/repos/page-graph'
import { setLinkAnnotation } from '@learning-hub/db/repos/page-link-annotations'
import { getStoredPage, updateStoredPage } from '@learning-hub/db/repos/pages'
import {
  MAX_LINK_CONTEXT,
  commonNeighbours,
  detectClusters,
  sharedTags,
  suggestBridges,
} from '@learning-hub/core/pages/index'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../_collab'
import { linkTypeMap, typeOfStep } from '../../_link-types'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.edit', 'content.read'],
} as const

const querySchema = z
  .object({
    workspaceId: z.string().optional(),
    from: z.string().min(1),
    to: z.string().min(1),
  })
  .strict()

const acceptSchema = z
  .object({
    from: z.string().min(1),
    to: z.string().min(1),
    bridge: z.string().min(1),
    context: z.string().max(MAX_LINK_CONTEXT).optional(),
  })
  .strict()

/** The three lists for one pair, over the stored graph. */
function pairView(workspaceId: string, from: string, to: string) {
  const graph = storedLinkGraph(workspaceId)
  const titles = new Map(graph.nodes.map((node) => [node.id, node.title]))
  if (!titles.has(from) || !titles.has(to)) {
    throw new ApiError(404, 'One of those pages is not in this workspace')
  }
  const types = linkTypeMap(graph.nodes.map((node) => node.id))
  const neighbours = commonNeighbours(
    graph,
    from,
    to,
    (page, neighbour) => typeOfStep(types, page, neighbour) ?? undefined,
  )
  const labels = detectClusters(graph)
  const bridges = suggestBridges(graph, from, to, labels).map((row) => ({
    ...row,
    title: titles.get(row.id) ?? '',
  }))
  const tags = sharedTags(
    listPageTags(from).map((tag) => tag.label),
    listPageTags(to).map((tag) => tag.label),
  )
  return {
    from: { id: from, title: titles.get(from) ?? '' },
    to: { id: to, title: titles.get(to) ?? '' },
    neighbours: {
      rows: neighbours.rows.map((row) => ({
        id: row.id,
        title: titles.get(row.id) ?? '',
        fromType: typeOfStep(types, from, row.id),
        toType: typeOfStep(types, to, row.id),
        strongBridge: row.strongBridge,
      })),
      total: neighbours.total,
    },
    tags,
    bridges,
  }
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { allowMember: true })
  const workspaceId = pageScope(req, 'content.read')
  const query = readQuery(req, querySchema)
  return Response.json(pairView(workspaceId, query.from, query.to))
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { allowMember: true })
  const workspaceId = pageScope(req, 'content.edit')
  const body = await readJson(req, acceptSchema)
  const view = pairView(workspaceId, body.from, body.to)
  const suggestion = view.bridges.find((row) => row.id === body.bridge)
  if (!suggestion) throw new ApiError(400, 'That page is not a bridge suggestion for this pair')
  const target = suggestion.linksTo === 'from' ? body.to : body.from
  const page = getStoredPage(suggestion.id, workspaceId)
  const markdown = `${page.markdown.trimEnd()}\n\n[[${target}]]\n`
  updateStoredPage(suggestion.id, workspaceId, { markdown })
  const link = storedOutgoingLinks(suggestion.id, workspaceId)
    .filter((row) => row.targetPageId === target)
    .at(-1)
  const annotation = link
    ? setLinkAnnotation({
        workspaceId,
        pageId: suggestion.id,
        sourceBlockId: link.sourceBlockId,
        occurrence: link.occurrence,
        targetPageId: target,
        context: body.context ?? null,
      })
    : null
  return Response.json({
    page: { id: suggestion.id, title: suggestion.title },
    target: { id: target },
    link: link ?? null,
    annotation,
  })
})
