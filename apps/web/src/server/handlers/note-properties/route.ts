import { z } from 'zod'
import {
  deletePropertyDef,
  listPropertyDefs,
  listPropertyUsage,
  setPropertyDef,
} from '@learning-hub/db/repos/note-system'
import { PROPERTY_TYPES } from '@learning-hub/core/note-system/index'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope } from '../pages/route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.delete', 'content.edit', 'content.read'],
} as const

/**
 * /api/note-properties (workspace scoped)
 * GET                      the declared property types and how the live notes use each name
 * PUT { name, type }       declare or change the type of a property name
 * DELETE ?name=            remove a declaration (values on notes are untouched)
 */
export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { allowMember: true })
  return pageAction(() => {
    const scope = pageScope(req, 'content.read')
    return Response.json({
      defs: listPropertyDefs(scope),
      usage: listPropertyUsage(scope),
      types: PROPERTY_TYPES,
    })
  })
})
export const PUT = withRoute(async (req: Request) => {
  requirePrincipal(req, { allowMember: true })
  const body = await readJson(
    req,
    z.object({ name: z.string().max(200), type: z.enum(PROPERTY_TYPES) }).strict(),
  )
  return pageAction(() =>
    Response.json({ def: setPropertyDef(pageScope(req, 'content.edit'), body.name, body.type) }),
  )
})
export const DELETE = withRoute(async (req: Request) => {
  requirePrincipal(req, { allowMember: true })
  return pageAction(() => {
    const name = new URL(req.url).searchParams.get('name') ?? ''
    return Response.json({ deleted: deletePropertyDef(pageScope(req, 'content.delete'), name) })
  })
})
