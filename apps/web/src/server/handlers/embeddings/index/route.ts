/**
 * /api/embeddings/index — status, pending texts, store and related-content for
 * the omniverse embeddings table (migration 019).
 *
 * The client computes vectors on-device (MiniLM via transformers.js) and posts
 * them here; the server never runs a model.
 */
import { z } from 'zod'
import {
  EMBEDDING_KINDS,
  embeddingRefVisible,
  findRelatedEmbeddings,
  getEmbeddingStatus,
  getPendingEmbeddingTexts,
  upsertEmbeddings,
  type EmbeddingKind,
} from '@learning-hub/db/repos/power-tools'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'

export const access = { public: false, scope: 'actor', capability: 'embeddings.manage' } as const

/**
 * The workspace this request acts in (#8462). Every action below passes it down, because a `refId`
 * in a body is a number until it is looked up: a vector for another workspace's row was stored and
 * answered like any other, and nothing on the row could say whose it was.
 */
function requestScope(req: Request): string | null {
  return writeScope(requirePrincipal(req, { capability: 'embeddings.manage' })).workspaceId
}

/** GET /api/embeddings/index — per-kind coverage + model info. */
export const GET = withRoute(async (req: Request) => {
  const workspaceId = requestScope(req)
  return Response.json({ ok: true, ...getEmbeddingStatus(undefined, workspaceId) })
})

const actionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('pending'),
    kinds: z
      .array(z.enum(EMBEDDING_KINDS as unknown as [EmbeddingKind, ...EmbeddingKind[]]))
      .optional(),
    limit: z.number().int().min(1).max(400).optional().default(120),
  }),
  z.object({
    action: z.literal('store'),
    items: z
      .array(
        z.object({
          kind: z.enum(EMBEDDING_KINDS as unknown as [EmbeddingKind, ...EmbeddingKind[]]),
          refId: z.number().int().positive(),
          vector: z.array(z.number()).min(16).max(4096),
        }),
      )
      .min(1)
      .max(200),
  }),
  z.object({
    action: z.literal('related'),
    kind: z.enum(EMBEDDING_KINDS as unknown as [EmbeddingKind, ...EmbeddingKind[]]),
    refId: z.number().int().positive(),
    topK: z.number().int().min(1).max(20).optional().default(6),
  }),
])

/** POST /api/embeddings/index — { action: 'pending' | 'store' | 'related', … } */
export const POST = withRoute(async (req: Request) => {
  const workspaceId = requestScope(req)
  const body = await readJson(req, actionSchema)

  if (body.action === 'pending') {
    const texts = getPendingEmbeddingTexts(
      body.kinds ?? [...EMBEDDING_KINDS],
      body.limit,
      undefined,
      workspaceId,
    )
    return Response.json({ ok: true, items: texts })
  }

  if (body.action === 'store') {
    // A vector for a row in another workspace is not the caller's to write: it would overwrite that
    // row's vector and come back counted as success (#8462). Skipped rather than refused, the way an
    // unknown kind is, so one stale ref in a batch does not drop the rest of it.
    const items = body.items.filter((item) =>
      embeddingRefVisible(item.kind, item.refId, workspaceId),
    )
    const written = upsertEmbeddings(items)
    return Response.json({ ok: true, written })
  }

  const related = findRelatedEmbeddings(body.kind, body.refId, body.topK, undefined, workspaceId)
  return Response.json({ ok: true, ...related })
})
