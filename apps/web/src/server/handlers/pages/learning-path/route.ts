/**
 * Learning path (spec 05 KNW-204 to KNW-206).
 *
 * GET /api/pages/learning-path?workspaceId=&targetId=
 *   With a target: the prerequisite path to it, computed by the core from the page links. A page
 *   that links to another page names it as a prerequisite, so a link to Base inside Mid reads as
 *   "Base first". Without a target: the pages that can be a target, so the picker has something to
 *   show.
 * POST /api/pages/learning-path?workspaceId=  { targetId, action }
 *   action 'accept' takes the stored plan for that target page, runs the core acceptPath over it,
 *   and writes the steps it does not already have. 'lock' and 'unlock' set the plan lock, and a
 *   locked plan refuses new steps with its reason. The plan lives in page_learning_plans.
 *
 * Mastery: this build has no mastery row per page, so a page takes its mastery from the skill with
 * the same name (trimmed, case-insensitive). A page with no matching skill stays unknown rather
 * than counting as mastered.
 */
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@learning-hub/db/client'
import { inCurriculumWorkspace } from '@learning-hub/db/repos/curriculum-scope'
import { storedOutgoingLinks } from '@learning-hub/db/repos/page-graph'
import {
  acceptLearningPath,
  readLearningPlan,
  setLearningPlanLock,
} from '@learning-hub/db/repos/page-learning-plans'
import { listStoredPages } from '@learning-hub/db/repos/pages'
import { mastery, skills } from '@learning-hub/db/schema/04-curriculum'
import {
  acceptPath,
  computeLearningPath,
  type ConceptRecord,
  type PrereqEdge,
} from '@learning-hub/core/pages/learning-path'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.edit', 'content.read'],
} as const

export interface PageGraphInput {
  concepts: ConceptRecord[]
  edges: PrereqEdge[]
  /** Pages whose mastery came from a skill row, so the screen can say how many are measured. */
  mastered: number
}

/** Skill mastery by normalised skill name, the lookup a page title is matched against. */
function skillMasteryByName(workspaceId: string): Map<string, number> {
  const rows = db
    .select({ name: skills.name, pKnown: mastery.pKnown })
    .from(skills)
    .innerJoin(mastery, eq(mastery.skillId, skills.id))
    .where(inCurriculumWorkspace(skills.workspaceId, workspaceId))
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
  const byName = skillMasteryByName(workspaceId)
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
  requirePrincipal(req, { allowMember: true })
  const workspaceId = pageScope(req, 'content.read')
  const { targetId } = readQuery(req, querySchema)
  const { concepts, edges, mastered } = pageConcepts(workspaceId)
  const targets = concepts.map((concept) => ({ id: concept.id, title: concept.title }))
  if (!targetId)
    return Response.json({ targets, result: null, plan: null, pages: concepts.length, mastered })
  const ids = new Set(concepts.map((concept) => concept.id))
  const result = computeLearningPath({
    targetId,
    concepts,
    prereqEdges: edges,
    // Every page in the workspace is readable by its owner in this build.
    viewerCanRead: (id) => ids.has(id),
  })
  return Response.json({
    targets,
    result,
    plan: readLearningPlan(workspaceId, targetId),
    pages: concepts.length,
    mastered,
  })
})

const bodySchema = z
  .object({
    targetId: z.string(),
    action: z.enum(['accept', 'lock', 'unlock']),
    lockReason: z.string().optional(),
  })
  .strict()

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { allowMember: true })
  const workspaceId = pageScope(req, 'content.edit')
  const { targetId, action, lockReason } = await readJson(req, bodySchema)
  const now = Date.now()
  if (action !== 'accept') {
    const plan = setLearningPlanLock({
      workspaceId,
      targetPageId: targetId,
      locked: action === 'lock',
      lockReason: action === 'lock' ? (lockReason ?? null) : null,
      now,
    })
    return Response.json({ plan, accepted: null })
  }
  const { concepts, edges } = pageConcepts(workspaceId)
  const ids = new Set(concepts.map((concept) => concept.id))
  const result = computeLearningPath({
    targetId,
    concepts,
    prereqEdges: edges,
    viewerCanRead: (id) => ids.has(id),
  })
  const plan = readLearningPlan(workspaceId, targetId)
  const accepted = acceptPath(result, plan)
  if (accepted.status !== 'created') return Response.json({ plan, accepted })
  const stored = acceptLearningPath({
    workspaceId,
    targetPageId: targetId,
    items: accepted.items,
    now,
  })
  return Response.json({ plan: stored, accepted })
})
