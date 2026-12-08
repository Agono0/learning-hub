/**
 * /api/nearby/preview (spec 26 LSYN-006, LSYN-033).
 *
 * GET   what this device would send if a sync started now: tables and row counts. This is the
 *       answer to "how much is waiting", which until now a person could only learn by running it.
 * POST  { incoming } predicts one merge against the peer's change set: inserts, updates, and the
 *       prose conflicts the merge would surface. Nothing is written and nothing is sent.
 */
import { previewMerge, summarizeChangeSet } from '@learning-hub/core/local-sync/merge-preview'
import { backupAll } from '@learning-hub/db/backup'
import { readJson, withRoute } from '@/lib/api'
import { z } from 'zod'
import { requireOwnerPrincipal } from '../access'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const previewSchema = z.object({ incoming: z.unknown() })

export const GET = withRoute(async (req: Request) => {
  requireOwnerPrincipal(req, { capability: 'content.read' })
  return Response.json({ ok: true, local: summarizeChangeSet(backupAll()) })
})

export const POST = withRoute(async (req: Request) => {
  requireOwnerPrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, previewSchema)
  const preview = previewMerge(backupAll(), body.incoming)
  return Response.json({ ok: true, preview })
})
