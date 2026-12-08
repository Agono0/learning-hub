import { z } from 'zod'
import { listPropertyDefs } from '@learning-hub/db/repos/note-system'
import { getStoredPage, updateStoredPage } from '@learning-hub/db/repos/pages'
import {
  PROPERTY_TYPES,
  describeProperties,
  effectiveType,
  removeProperty,
  renameProperty,
  setProperty,
  type Checked,
} from '@learning-hub/core/note-system/index'
import { PageError } from '@learning-hub/core/pages/index'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope } from '../../pages/route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.delete', 'content.edit'],
} as const

/**
 * /api/note-properties/:pageId (workspace scoped): the typed properties panel of one note.
 * GET                               rows with name, type, value, declared, system, mismatch
 * PUT { name, value, type? }        set one value; the type is the declared or built in one
 *                                   unless `type` is given. A value that does not fit is refused
 *                                   (400) and the note is left untouched.
 * PATCH { from, to }                rename a property, keeping its value
 * DELETE ?name=                     remove one property (system properties stay)
 */
const put = z
  .object({
    name: z.string().max(200),
    value: z.unknown(),
    type: z.enum(PROPERTY_TYPES).optional(),
  })
  .strict()
const rename = z.object({ from: z.string().max(200), to: z.string().max(200) }).strict()
type Context = { params: Promise<{ id: string }> }

function unwrap<T>(r: Checked<T>): T {
  if (!r.ok) throw new PageError('invalid_property', `Property refused: ${r.problem}`)
  return r.value
}
function rows(id: string, scope: string) {
  const { page } = getStoredPage(id, scope)
  return { page, rows: describeProperties(page.properties, listPropertyDefs(scope)) }
}
export const GET = withRoute(async (req: Request, ctx: Context) => {
  requirePrincipal(req, { allowMember: true })
  const { id } = await ctx.params
  return pageAction(() => Response.json(rows(id, pageScope(req, 'content.edit'))))
})
export const PUT = withRoute(async (req: Request, ctx: Context) => {
  requirePrincipal(req, { allowMember: true })
  const { id } = await ctx.params
  const body = await readJson(req, put)
  return pageAction(() => {
    const scope = pageScope(req, 'content.edit')
    const { page } = getStoredPage(id, scope)
    const type =
      body.type ?? effectiveType(body.name, page.properties[body.name], listPropertyDefs(scope))
    const next = unwrap(setProperty(page.properties, body.name, type, body.value))
    updateStoredPage(id, scope, { properties: next })
    return Response.json(rows(id, scope))
  })
})
export const PATCH = withRoute(async (req: Request, ctx: Context) => {
  requirePrincipal(req, { allowMember: true })
  const { id } = await ctx.params
  const body = await readJson(req, rename)
  return pageAction(() => {
    const scope = pageScope(req, 'content.edit')
    const { page } = getStoredPage(id, scope)
    updateStoredPage(id, scope, {
      properties: unwrap(renameProperty(page.properties, body.from, body.to)),
    })
    return Response.json(rows(id, scope))
  })
})
export const DELETE = withRoute(async (req: Request, ctx: Context) => {
  requirePrincipal(req, { allowMember: true })
  const { id } = await ctx.params
  return pageAction(() => {
    const scope = pageScope(req, 'content.delete')
    const name = new URL(req.url).searchParams.get('name') ?? ''
    const { page } = getStoredPage(id, scope)
    updateStoredPage(id, scope, { properties: removeProperty(page.properties, name) })
    return Response.json(rows(id, scope))
  })
})
