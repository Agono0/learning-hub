/**
 * POST /api/vault/canvases/import?workspaceId=... : read a `.canvas` file into a new canvas.
 *
 * File cards are matched to this workspace's pages and attachments by their path in the
 * export layout. Cards that match nothing are kept as unresolved cards, so nothing in the
 * file is dropped, and the reader's skipped items come back in `issues`.
 */
import { z } from 'zod'
import { importStoredCanvas } from '@learning-hub/db/repos/vault'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope } from '../../../pages/route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.create',
} as const

/** 9 MiB of JSON text: JSON Canvas files are capped at 8 MiB by the reader. */
const MAX_CANVAS_BODY_BYTES = 9 * 1024 * 1024

const schema = z
  .object({ text: z.string().min(1).max(9_000_000), title: z.string().max(200).optional() })
  .strict()

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const body = await readJson(req, schema, { maxBytes: MAX_CANVAS_BODY_BYTES })
  return pageAction(() =>
    Response.json(importStoredCanvas(pageScope(req, 'content.create'), body), { status: 201 }),
  )
})
