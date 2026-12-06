/** /api/vault/canvases/:id?workspaceId=... : read, save or delete one canvas. */
import { z } from 'zod'
import {
  deleteWorkspaceCanvas,
  getWorkspaceCanvas,
  updateWorkspaceCanvas,
} from '@learning-hub/db/repos/vault'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { pageAction, pageScope } from '../../../pages/route'

const patchSchema = z
  .object({ title: z.string().max(200).optional(), doc: z.unknown().optional() })
  .strict()

export const GET = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params
  return pageAction(() => {
    const canvas = getWorkspaceCanvas(id, pageScope(req, 'content.read'))
    if (!canvas) throw new ApiError(404, 'Canvas not found')
    return Response.json({ canvas })
  })
})

export const PATCH = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params
  const body = await readJson(req, patchSchema)
  return pageAction(() =>
    Response.json({ canvas: updateWorkspaceCanvas(id, pageScope(req, 'content.edit'), body) }),
  )
})

export const DELETE = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params
  return pageAction(() => {
    if (!deleteWorkspaceCanvas(id, pageScope(req, 'content.delete')))
      throw new ApiError(404, 'Canvas not found')
    return Response.json({ deleted: true })
  })
})
