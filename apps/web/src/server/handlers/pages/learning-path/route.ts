/**
 * Learning path (spec 05 KNW-204 to KNW-206).
 *
 * GET /api/pages/learning-path?workspaceId=&targetId=
 *   With a target: the prerequisite path to it, computed by the core from the page links. A page
 *   that links to another page names it as a prerequisite, so a link to Base inside Mid reads as
 *   "Base first". Without a target: the pages that can be a target, so the picker has something to
 *   show.
 * POST /api/pages/learning-path?workspaceId=  { targetId, plan }
 *   Accepts the path into the caller's plan through the core acceptPath, which adds only the steps
 *   the plan does not already have and refuses a locked plan. The caller keeps the plan; this build
 *   has no page plan table, so the accepted plan lives on the device.
 *
 * Mastery: this build has no mastery row per page, so a page takes its mastery from the skill with
 * the same name (trimmed, case-insensitive). A page with no matching skill stays unknown rather
 * than counting as mastered.
 */
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { db, listStoredPages, mastery, skills, storedOutgoingLinks } from '@learning-hub/db'
import {
  acceptPath,
  computeLearningPath,
  type ConceptRecord,
  type PlanState,
  type PrereqEdge,
} from '@learning-hub/core/pages/learning-path'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { pageScope } from '../_collab'

export interface PageGraphInput {
  concepts: ConceptRecord[]
  edges: PrereqEdge[]
  /** Pages whose mastery came from a skill row, so the screen can say how many are measured. */
  mastered: number
}

/** Skill mastery by normalised skill name, the lookup a page title is matched against. */
function skillMasteryByName(): Map<string, number> {
  const rows = db
    .select({ name: skills.name, pKnown: mastery.pKnown })
    .from(skills)
    .innerJoin(mastery, eq(mastery.skillId, skills.id))
    .all()
  const byName = new Map<string, number>()
  for (const row of rows) {
    const key = row.name.trim().toLocaleLowerCase()
    if (!key) continue
    // A skill named twice keeps its strongest record rather than the last one read.
    const existing = byName.get(key)
    byName.set(key, existing === undefined ? row.pKnown : Math.max(existing, row.pKnown))
  }
  return byName
}

/** Pages as concepts, resolved links as prerequisite edges (the linked page comes first). */
export function pageConcepts(workspaceId: string): PageGraphInput {
  const pages = listStoredPages(workspaceId)
  const ids = new Set(pages.map((p) => p.id))
  const byName = skillMasteryByName()
  let mastered = 0
  const concepts: ConceptRecord[] = pages.map((page) => {
    const pKnown = byName.get(page.title.trim().toLocaleLowerCase())
    if (pKnown !== undefined) mastered++
    return {
      id: page.id,
      title: page.title,
      mastery: pKnown === undefined ? null : pKnown,
      effortMinutes: null,
    }
  })
  const edges: PrereqEdge[] = []
  for (const page of pages) {
    for (const link of storedOutgoingLinks(page.id, workspaceId)) {
      const to = link.targetPageId
      if (!to || !ids.has(to) || to === page.id) continue
      edges.push({ from: to, to: page.id })
    }
  }
  return { concepts, edges, mastered }
}

const querySchema = z
  .object({ workspaceId: z.string().optional(), targetId: z.string().optional() })
  .strict()

export const GET = withRoute(async (req: Request) => {
  const workspaceId = pageScope(req)
  const { targetId } = readQuery(req, querySchema)
  const { concepts, edges, mastered } = pageConcepts(workspaceId)
  const targets = concepts.map((concept) => ({ id: concept.id, title: concept.title }))
  if (!targetId) return Response.json({ targets, result: null, pages: concepts.length, mastered })
  const ids = new Set(concepts.map((concept) => concept.id))
  const result = computeLearningPath({
    targetId,
    concepts,
    prereqEdges: edges,
    // Every page in the workspace is readable by its owner in this build.
    viewerCanRead: (id) => ids.has(id),
  })
  return Response.json({ targets, result, pages: concepts.length, mastered })
})

const planSchema = z
  .object({
    targetId: z.string(),
    plan: z
      .object({
        items: z.array(z.object({ conceptId: z.string(), position: z.number().int() })),
        locked: z.boolean(),
        lockReason: z.string().optional(),
      })
      .strict(),
  })
  .strict()

export const POST = withRoute(async (req: Request) => {
  const workspaceId = pageScope(req)
  const { targetId, plan } = await readJson(req, planSchema)
  const { concepts, edges } = pageConcepts(workspaceId)
  const ids = new Set(concepts.map((concept) => concept.id))
  const result = computeLearningPath({
    targetId,
    concepts,
    prereqEdges: edges,
    viewerCanRead: (id) => ids.has(id),
  })
  const accepted = acceptPath(result, plan as PlanState)
  return Response.json({ result, accepted })
})
