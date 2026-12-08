/**
 * /api/skill-graph — the subject skill graph editor (spec 05.26 KNW-351).
 *
 * GET  /api/skill-graph
 *      the person's subjects.
 * GET  /api/skill-graph?subjectId=
 *      one subject with its nodes and edges. Each edge says whether it is redundant, meaning a longer
 *      path already joins the same two nodes. A redundant edge is flagged, never removed for them.
 * POST /api/skill-graph { action }
 *      subject.create   a name, unique by its normalized form
 *      subject.delete   the subject, its nodes and edges
 *      node.add         a title (up to 120) and a description (up to 1000), 2000 nodes at most
 *      node.edit        the same checks, with the node's own title not counting as a clash
 *      node.delete      asks what to do with its edges when it has any: choice 'reconnect' joins its
 *                       parents to its children, 'remove' drops its edges. Without a choice the
 *                       answer is 409 `choice-needed` and nothing changes.
 *      edge.add         no self edge, no duplicate, no loop, 8000 edges at most
 *      edge.remove      one edge
 *
 * Every rule is `@learning-hub/core/knowledge-space/skill-graph`; this file reads the graph, asks
 * the rules and stores what they returned. It writes the authoring tables only. The live
 * `skills` / `skill_edges` tables, which drive mastery and unlocking, are not touched.
 */
import { z } from 'zod'
import {
  EDGE_LIMIT,
  NODE_DESCRIPTION_LIMIT,
  NODE_LIMIT,
  NODE_TITLE_LIMIT,
  addEdge,
  checkNode,
  deleteNode,
  redundantEdges,
  wouldCycle,
} from '@learning-hub/core/knowledge-space/skill-graph'
import { normalizePageTarget } from '@learning-hub/core/pages/links'
import {
  addSkillGraphEdge,
  addSkillGraphNode,
  createSkillSubject,
  deleteSkillGraphNode,
  deleteSkillSubject,
  getSkillGraph,
  isSkillGraphClash,
  listSkillSubjects,
  removeSkillGraphEdge,
  updateSkillGraphNode,
} from '@learning-hub/db/repos/skill-graph'
import { readJson, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'
import { errorJson } from '@/server/handlers/errors'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const SUBJECT_LIMIT = 200

const idSchema = z.string().min(1).max(80)
const bodySchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('subject.create'), name: z.string().max(400) }).strict(),
  z.object({ action: z.literal('subject.delete'), subjectId: idSchema }).strict(),
  z
    .object({
      action: z.literal('node.add'),
      subjectId: idSchema,
      title: z.string().max(2000),
      description: z.string().max(10_000).optional(),
    })
    .strict(),
  z
    .object({
      action: z.literal('node.edit'),
      subjectId: idSchema,
      nodeId: idSchema,
      title: z.string().max(2000),
      description: z.string().max(10_000).optional(),
    })
    .strict(),
  z
    .object({
      action: z.literal('node.delete'),
      subjectId: idSchema,
      nodeId: idSchema,
      choice: z.enum(['reconnect', 'remove']).optional(),
    })
    .strict(),
  z
    .object({ action: z.literal('edge.add'), subjectId: idSchema, from: idSchema, to: idSchema })
    .strict(),
  z
    .object({ action: z.literal('edge.remove'), subjectId: idSchema, from: idSchema, to: idSchema })
    .strict(),
])

const refuse = (code: string, status = 400) => errorJson({ error: code, code }, status)

/** The graph as the screen reads it, with the redundant flag on each edge. */
function graphView(userId: string, subjectId: string) {
  const graph = getSkillGraph(userId, subjectId)
  if (!graph) return null
  const redundant = new Set(redundantEdges(graph.edges).map((e) => `${e.from}\u0000${e.to}`))
  return {
    subject: graph.subject,
    nodes: graph.nodes,
    edges: graph.edges.map((e) => ({
      from: e.from,
      to: e.to,
      redundant: redundant.has(`${e.from}\u0000${e.to}`),
    })),
    limits: {
      title: NODE_TITLE_LIMIT,
      description: NODE_DESCRIPTION_LIMIT,
      nodes: NODE_LIMIT,
      edges: EDGE_LIMIT,
    },
  }
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read', allowMember: true })
  requireKeyHolds(principal, 'content.read')
  const { actorId } = principal
  const subjectId = new URL(req.url).searchParams.get('subjectId')
  if (!subjectId) return Response.json({ subjects: listSkillSubjects(actorId) })
  const view = graphView(actorId, subjectId)
  if (!view) return refuse('subject-not-found', 404)
  return Response.json(view)
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit', allowMember: true })
  requireKeyHolds(principal, 'content.edit')
  const { actorId } = principal
  const body = await readJson(req, bodySchema)

  if (body.action === 'subject.create') {
    const name = body.name.trim()
    if (name === '') return refuse('empty-name')
    if ([...name].length > NODE_TITLE_LIMIT) return refuse('name-too-long')
    const existing = listSkillSubjects(actorId)
    if (existing.length >= SUBJECT_LIMIT) return refuse('too-many-subjects')
    const normalizedName = normalizePageTarget(name)
    if (existing.some((s) => normalizePageTarget(s.name) === normalizedName))
      return refuse('name-clash', 409)
    try {
      return Response.json({
        subject: createSkillSubject({ userId: actorId, name, normalizedName }),
      })
    } catch (error) {
      if (isSkillGraphClash(error)) return refuse('name-clash', 409)
      throw error
    }
  }

  if (body.action === 'subject.delete') {
    if (!deleteSkillSubject(actorId, body.subjectId)) return refuse('subject-not-found', 404)
    return Response.json({ deleted: true })
  }

  const graph = getSkillGraph(actorId, body.subjectId)
  if (!graph) return refuse('subject-not-found', 404)
  const { subjectId } = body

  if (body.action === 'node.add' || body.action === 'node.edit') {
    const selfId = body.action === 'node.edit' ? body.nodeId : undefined
    if (selfId && !graph.nodes.some((n) => n.id === selfId)) return refuse('node-not-found', 404)
    const checked = checkNode({
      title: body.title,
      description: body.description,
      subjectId,
      existing: graph.nodes,
      selfId,
    })
    if (!checked.ok) return refuse(checked.refused, checked.refused === 'title-clash' ? 409 : 400)
    try {
      if (selfId) {
        updateSkillGraphNode({
          subjectId,
          nodeId: selfId,
          title: checked.title,
          normalizedTitle: checked.normalized,
          description: body.description,
        })
      } else {
        addSkillGraphNode({
          subjectId,
          title: checked.title,
          normalizedTitle: checked.normalized,
          description: body.description,
        })
      }
    } catch (error) {
      if (isSkillGraphClash(error)) return refuse('title-clash', 409)
      throw error
    }
    return Response.json(graphView(actorId, subjectId))
  }

  if (body.action === 'node.delete') {
    if (!graph.nodes.some((n) => n.id === body.nodeId)) return refuse('node-not-found', 404)
    const touching = graph.edges.filter((e) => e.from === body.nodeId || e.to === body.nodeId)
    if (touching.length > 0 && !body.choice) {
      return errorJson(
        {
          error: 'choice-needed',
          code: 'choice-needed',
          detail: {
            parents: touching.filter((e) => e.to === body.nodeId).length,
            children: touching.filter((e) => e.from === body.nodeId).length,
          },
        },
        409,
      )
    }
    const plan = deleteNode({
      nodeId: body.nodeId,
      subjectId,
      edges: graph.edges,
      choice: body.choice ?? 'remove',
    })
    deleteSkillGraphNode({ subjectId, nodeId: body.nodeId, keep: plan.edges })
    return Response.json(graphView(actorId, subjectId))
  }

  // edge.add and edge.remove
  const known = new Set(graph.nodes.map((n) => n.id))
  if (!known.has(body.from) || !known.has(body.to)) return refuse('missing-node', 404)
  if (body.action === 'edge.remove') {
    if (!removeSkillGraphEdge({ subjectId, from: body.from, to: body.to }))
      return refuse('edge-not-found', 404)
    return Response.json(graphView(actorId, subjectId))
  }
  const checked = addEdge({
    from: body.from,
    to: body.to,
    subjectId,
    nodes: graph.nodes,
    edges: graph.edges,
  })
  if (!checked.ok) return refuse(checked.refused, checked.refused === 'duplicate' ? 409 : 400)
  if (wouldCycle(graph.edges, body.from, body.to)) return refuse('cycle', 409)
  try {
    addSkillGraphEdge({ subjectId, from: body.from, to: body.to })
  } catch (error) {
    if (isSkillGraphClash(error)) return refuse('duplicate', 409)
    throw error
  }
  return Response.json(graphView(actorId, subjectId))
})
