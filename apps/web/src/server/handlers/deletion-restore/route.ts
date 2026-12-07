/**
 * /api/deletion-restore — getting back your own pages after deleting them (#3811, REL-1906).
 *
 * GET  ?workspaceId= -> what a restore would do right now, and the sentence that says what it
 *                       cannot do. No writes.
 * POST { workspaceId?, ids? } -> restore what the policy allows and name everything that stayed.
 *
 * The policy is not decided here: `planContentRestore` in packages/core holds the 30-day window, the
 * anonymised-row refusal and the reasons, and this route only supplies the rows and the clock. Only
 * the workspace owner may ask. A member's own deletions are their business, but a restore re-attaches
 * rows to a workspace and that is the owner's decision, so the gate is the owner and not a seat.
 *
 * The response always carries `notCovered` and `statement`: decks, cards and notes have no deletion
 * record, so a response that listed only pages would read as "you deleted nothing else".
 */
import { z } from 'zod'
import { planPageRestore, restoreDeletedPages } from '@learning-hub/db/repos/content-restore'
import {
  contentRestoreStatement,
  CONTENT_RESTORE_WINDOW_DAYS,
  NOT_COVERED_KINDS,
} from '@learning-hub/core/deletion/restore-window'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const bodySchema = z.object({
  workspaceId: z.string().min(1).optional(),
  /** Omit to consider every deleted page in the workspace. */
  ids: z.array(z.string().min(1)).max(500).optional(),
})

const notCovered = NOT_COVERED_KINDS.map((kind) => ({
  kind,
  reason:
    'No deletion record: this table keeps no column for when a row was deleted, so nothing can be measured against the window.',
}))

function refusal(message: string, code: string): Response {
  return Response.json({ ok: false, error: message, code }, { status: 403 })
}

export const GET = withRoute(async (request: Request) => {
  const principal = requirePrincipal(request, { capability: 'content.read' })
  if (!principal.isOwner)
    return refusal('Only the workspace owner can restore deleted content.', 'owner_only')
  const url = new URL(request.url)
  const workspaceId = url.searchParams.get('workspaceId') ?? principal.workspaceId
  if (!workspaceId)
    return Response.json(
      { ok: false, error: 'A workspaceId is required.', code: 'workspace_required' },
      { status: 400 },
    )
  const plan = planPageRestore(workspaceId)
  return Response.json({
    ok: true,
    windowDays: CONTENT_RESTORE_WINDOW_DAYS,
    statement: contentRestoreStatement(),
    restore: plan.restore.map((row) => ({ id: row.id, title: row.title, deletedAt: row.deletedAt })),
    notRestored: plan.notRestored,
    notCovered,
  })
})

export const POST = withRoute(async (request: Request) => {
  const principal = requirePrincipal(request, { capability: 'content.edit' })
  if (!principal.isOwner)
    return refusal('Only the workspace owner can restore deleted content.', 'owner_only')
  const body = await readJson(request, bodySchema)
  const workspaceId = body.workspaceId ?? principal.workspaceId
  if (!workspaceId)
    return Response.json(
      { ok: false, error: 'A workspaceId is required.', code: 'workspace_required' },
      { status: 400 },
    )
  const outcome = restoreDeletedPages(workspaceId, { ids: body.ids })
  return Response.json({
    ok: true,
    windowDays: CONTENT_RESTORE_WINDOW_DAYS,
    statement: contentRestoreStatement(),
    restored: outcome.restored.map((row) => ({ id: row.id, title: row.title })),
    notRestored: outcome.notRestored,
    notCovered,
  })
})
