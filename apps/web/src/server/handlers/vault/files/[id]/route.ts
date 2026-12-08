/**
 * /api/vault/files/:id?workspaceId=... : one attachment.
 *
 * GET sends the bytes. Only types a browser can show without running anything (raster
 * images, audio, video, PDF) are sent inline; every other type, SVG included, is forced
 * to download. `nosniff` and a sandboxing CSP keep a renamed file from running as a page.
 */
import { z } from 'zod'
import {
  deleteWorkspaceFile,
  readWorkspaceFile,
  renameWorkspaceFile,
} from '@learning-hub/db/repos/vault'
import { contentDisposition } from '@learning-hub/core/export'
import { isInlineSafe } from '@learning-hub/core/vault/index'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope } from '../../../pages/route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.edit', 'content.read'],
} as const

export const GET = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params
  return pageAction(() => {
    const file = readWorkspaceFile(id, pageScope(req, 'content.read'))
    if (!file) throw new ApiError(404, 'File not found')
    const inline = isInlineSafe(file.mime)
    // JSON form for hosts whose request tunnel carries JSON only (worker and native). The type is
    // the same safe one the raw route would send, so the page decides how to show it.
    if (new URL(req.url).searchParams.get('encoding') === 'base64')
      return Response.json({
        id: file.id,
        name: file.name,
        mime: inline ? file.mime : 'application/octet-stream',
        inline,
        dataBase64: Buffer.from(file.data).toString('base64'),
      })
    return new Response(file.data as BodyInit, {
      headers: {
        'content-type': inline ? file.mime : 'application/octet-stream',
        'content-length': String(file.data.length),
        'content-disposition': contentDisposition(file.name, inline ? 'inline' : 'attachment'),
        'x-content-type-options': 'nosniff',
        'content-security-policy': "sandbox; default-src 'none'; style-src 'unsafe-inline'",
        // Content addressed ids never change meaning, so the browser may keep the bytes.
        'cache-control': 'private, max-age=3600',
      },
    })
  })
})

export const DELETE = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params
  return pageAction(() => {
    if (!deleteWorkspaceFile(id, pageScope(req, 'content.edit')))
      throw new ApiError(404, 'File not found')
    return Response.json({ deleted: true })
  })
})

const renameSchema = z.object({ name: z.string().min(1).max(300) }).strict()

/** PATCH { name }: rename a file. Pages and canvases point at the id, so nothing breaks. */
export const PATCH = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  requirePrincipal(req)
  const { id } = await ctx.params
  const body = await readJson(req, renameSchema)
  return pageAction(() =>
    Response.json({ file: renameWorkspaceFile(id, pageScope(req, 'content.edit'), body.name) }),
  )
})
