/**
 * /api/vault/files?workspaceId=... : attachments of a workspace.
 *
 * GET lists them. POST stores one (`{ name, dataBase64 }`), up to 12 MiB of bytes. The
 * stored content type comes from the file extension, never from the upload.
 */
import { z } from 'zod'
import { listWorkspaceFiles, storeWorkspaceFile, listFileUsage } from '@learning-hub/db/repos/vault'
import { MAX_ATTACHMENT_BYTES } from '@learning-hub/core/vault/index'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { decodeBase64 } from '../../notes/import/base64'
import { pageAction, pageScope } from '../../pages/route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.edit', 'content.read'],
} as const

/** 17 MiB of JSON: 12 MiB of bytes as base64 plus the envelope. */
const MAX_FILE_BODY_BYTES = 17 * 1024 * 1024

const schema = z
  .object({ name: z.string().min(1).max(300), dataBase64: z.string().min(1).max(17_000_000) })
  .strict()

/** `?usage=1` adds where each file is used, so the list can show and clean up orphans. */
export const GET = withRoute(async (req: Request) =>
  pageAction(() => {
    const workspaceId = pageScope(req, 'content.read')
    const withUsage = new URL(req.url).searchParams.get('usage') === '1'
    return Response.json({
      files: listWorkspaceFiles(workspaceId),
      ...(withUsage ? { usage: listFileUsage(workspaceId) } : {}),
    })
  }),
)

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const body = await readJson(req, schema, { maxBytes: MAX_FILE_BODY_BYTES })
  const bytes = decodeBase64(body.dataBase64)
  if (!bytes) throw new ApiError(400, 'The file is not valid base64')
  if (bytes.length > MAX_ATTACHMENT_BYTES)
    throw new ApiError(413, 'Attachments can be at most 12 MiB')
  return pageAction(() =>
    Response.json(
      { file: storeWorkspaceFile(pageScope(req, 'content.edit'), { name: body.name, bytes }) },
      { status: 201 },
    ),
  )
})
