/**
 * /api/hud/capture — Quick capture thoughts, notes, and external URLs from global HUD.
 */
import { queryId, queryLimit } from '@/lib/query-params'
import { z } from 'zod'
import {
  captureRulesRepo,
  createQuickCaptureOnce,
  deleteQuickCapture,
  listQuickCaptures,
  markQuickCaptureProcessed,
} from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const captureSchema = z.object({
  text: z.string().min(1),
  sourceUrl: z.string().url().optional().or(z.literal('')),
  sourceTitle: z.string().optional(),
  tags: z.array(z.string()).optional(),
  /** Idempotency key from the offline outbox; a repeat returns the stored capture. */
  clientId: z.string().min(1).max(80).optional(),
})

const updateCaptureSchema = z.object({
  id: z.number().int().positive(),
  processed: z.boolean(),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const url = new URL(req.url)
  const limit = queryLimit(url.searchParams, 50, 100)
  const includeProcessed = url.searchParams.get('includeProcessed') === 'true'

  const captures = listQuickCaptures(limit, includeProcessed)
  return Response.json({
    ok: true,
    captures,
  })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const body = await readJson(req, captureSchema)
  const clientId = body.clientId ?? req.headers.get('x-client-id')?.slice(0, 80) ?? null
  const { capture, duplicate } = createQuickCaptureOnce({
    text: body.text,
    sourceUrl: body.sourceUrl || null,
    sourceTitle: body.sourceTitle || null,
    tags: body.tags || [],
    clientId,
  })
  if (duplicate) return Response.json({ ok: true, capture, duplicate: true })

  // Inbox rules (RLS-001): file the new capture before anyone sees it. A rule failure must not
  // lose the capture, so a throw here is logged and the capture stays unfilled.
  try {
    captureRulesRepo.applyRulesToCapture(capture.id)
  } catch (e) {
    console.error('[api] inbox rules failed for a new capture:', e)
  }

  return Response.json({
    ok: true,
    capture,
  })
})

export const PATCH = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const body = await readJson(req, updateCaptureSchema)
  const success = markQuickCaptureProcessed(body.id, body.processed)

  return Response.json({
    ok: success,
  })
})

export const DELETE = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const url = new URL(req.url)
  const id = queryId(url.searchParams, 'id')
  if (id === null) {
    return Response.json({ ok: false, error: 'Valid id required' }, { status: 400 })
  }
  const deleted = deleteQuickCapture(id)
  return Response.json({ ok: deleted })
})
