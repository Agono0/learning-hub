/**
 * /api/curriculum/graph/dependencies — Manages concept prerequisite edges in the DAG.
 */
import { safeMessage } from '../../../errors'
import { queryId } from '@/lib/query-params'
import { z } from 'zod'
import {
  ConceptCycleError,
  addConceptDependency,
  listConceptDependencies,
  removeConceptDependency,
} from '@learning-hub/db/repos/knowledge-graph'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireInstallContentWrite } from '../_install-content'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.delete', 'content.edit', 'content.read'],
} as const

const addEdgeSchema = z.object({
  sourceConcept: z.string().trim().min(1).max(200),
  targetConcept: z.string().trim().min(1).max(200),
  strength: z.number().min(0).max(1).default(1.0),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const url = new URL(req.url)
  const concept = url.searchParams.get('concept') || undefined
  const dependencies = listConceptDependencies(concept)

  return Response.json({
    ok: true,
    dependencies,
  })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  // `content.edit` says the caller may change content somewhere; this graph is the install's own and
  // every workspace reads it, so the door names the content (#8296).
  requireInstallContentWrite(principal)
  const body = await readJson(req, addEdgeSchema)

  // The repo checks for cycles in the same transaction as the insert.
  let created
  try {
    created = addConceptDependency(body)
  } catch (err) {
    if (err instanceof ConceptCycleError) {
      return Response.json({ ok: false, error: safeMessage(err) }, { status: 400 })
    }
    throw err
  }
  return Response.json({
    ok: true,
    dependency: created,
  })
})

export const DELETE = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.delete' })
  // The id is any edge's: an edge written by another workspace's member is not this caller's to
  // remove, and the graph has no workspace column to compare against (#8296).
  requireInstallContentWrite(principal)
  const url = new URL(req.url)
  const id = queryId(url.searchParams, 'id')
  if (id === null) {
    return Response.json({ ok: false, error: 'Valid id required' }, { status: 400 })
  }
  const deleted = removeConceptDependency(id)
  return Response.json({ ok: deleted })
})
