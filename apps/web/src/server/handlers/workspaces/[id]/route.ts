/**
 * /api/workspaces/[id] (spec 04 PGS-007 rules 4 and 5), page workspaces.
 *
 * PATCH  { name?, icon? }     rename or re-icon (icon null clears it)
 * DELETE { confirm }          soft delete; `confirm` must equal the workspace name. The pages stay
 *                             for 30 days and `recoverUntil` says until when.
 * POST   { action: 'restore' } bring a deleted workspace back inside the 30 days
 * All three need the settings.workspace capability on that workspace.
 */
import { z } from 'zod'
import { deletePageWorkspace, restorePageWorkspace, updatePageWorkspace } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction } from '../../pages/route'

type Context = { params: Promise<{ id: string }> }

const patch = z
  .object({ name: z.string().max(400).optional(), icon: z.string().max(64).nullable().optional() })
  .strict()
  .refine((b) => b.name !== undefined || b.icon !== undefined, { message: 'nothing to update' })
const del = z.object({ confirm: z.string().max(400) }).strict()
const post = z.object({ action: z.literal('restore') }).strict()

export const PATCH = withRoute(async (req: Request, ctx: Context) => {
  const { id } = await ctx.params
  requirePrincipal(req, { capability: 'settings.workspace', workspaceId: id })
  const body = await readJson(req, patch)
  return pageAction(() => Response.json({ workspace: updatePageWorkspace(id, body) }))
})

export const DELETE = withRoute(async (req: Request, ctx: Context) => {
  const { id } = await ctx.params
  requirePrincipal(req, { capability: 'settings.workspace', workspaceId: id })
  const body = await readJson(req, del)
  return pageAction(() => Response.json({ ok: true, ...deletePageWorkspace(id, body.confirm) }))
})

export const POST = withRoute(async (req: Request, ctx: Context) => {
  const { id } = await ctx.params
  requirePrincipal(req, { capability: 'settings.workspace', workspaceId: id })
  await readJson(req, post)
  return pageAction(() => Response.json({ workspace: restorePageWorkspace(id) }))
})
