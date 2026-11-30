/**
 * Learning path (spec 05 KNW-204 to KNW-206).
 *
 * GET /api/pages/learning-path?workspaceId=&targetId=
 *   With a target: the prerequisite path to it, computed by the core from the page links. A page
 *   that links to another page names it as a prerequisite, so a link to Base inside Mid reads as
 *   "Base first". Without a target: the pages that can be a target, so the picker has something to
 *   show. This build has no mastery records for pages, so every step is unmastered and the report
 *   says so instead of pretending progress.
 */
import { z } from 'zod'
import { listStoredPages, storedOutgoingLinks } from '@learning-hub/db'
import {
  computeLearningPath,
  type ConceptRecord,
  type PrereqEdge,
} from '@learning-hub/core/pages/learning-path'
import { readQuery, withRoute } from '@/lib/api'
import { pageScope } from '../_collab'

export interface PageGraphInput {
  concepts: ConceptRecord[]
  edges: PrereqEdge[]
}

/** Pages as concepts, resolved links as prerequisite edges (the linked page comes first). */
export function pageConcepts(workspaceId: string): PageGraphInput {
  const pages = listStoredPages(workspaceId)
  const ids = new Set(pages.map((p) => p.id))
  const concepts: ConceptRecord[] = pages.map((page) => ({
    id: page.id,
    title: page.title,
    mastery: null,
    effortMinutes: null,
  }))
  const edges: PrereqEdge[] = []
  for (const page of pages) {
    for (const link of storedOutgoingLinks(page.id, workspaceId)) {
      const to = link.targetPageId
      if (!to || !ids.has(to) || to === page.id) continue
      edges.push({ from: to, to: page.id })
    }
  }
  return { concepts, edges }
}

const querySchema = z
  .object({ workspaceId: z.string().optional(), targetId: z.string().optional() })
  .strict()

export const GET = withRoute(async (req: Request) => {
  const workspaceId = pageScope(req)
  const { targetId } = readQuery(req, querySchema)
  const { concepts, edges } = pageConcepts(workspaceId)
  const targets = concepts.map((concept) => ({ id: concept.id, title: concept.title }))
  if (!targetId) return Response.json({ targets, result: null, pages: concepts.length })
  const ids = new Set(concepts.map((concept) => concept.id))
  const result = computeLearningPath({
    targetId,
    concepts,
    prereqEdges: edges,
    // Every page in the workspace is readable by its owner in this build.
    viewerCanRead: (id) => ids.has(id),
  })
  return Response.json({ targets, result, pages: concepts.length })
})
