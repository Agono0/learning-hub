/**
 * /api/deletion-restore — getting back your own pages after deleting them (#3811, REL-1906).
 *
 * GET  ?workspaceId= -> what a restore would do right now, and the sentence that says what it
 *                       cannot do. No writes.
 * POST { workspaceId?, ids? } -> restore what the policy allows and name everything that stayed.
 *
 * The policy is not decided here: `planContentRestore` in packages/core holds the 30-day window, the
 * anonymised-row refusal, the "not yours" refusal and the reasons, and this route only supplies the
 * rows, the requester and the clock. Only the workspace owner may ask, and only for pages the owner
 * wrote: the store scopes both reads to `principal.actorId`, so the list is the owner's own trash and
 * a member's page cannot come back through it.
 *
 * The response always carries `notCovered` and `statement`: decks, cards and notes have no deletion
 * record, so a response that listed only pages would read as "you deleted nothing else".
 */
import { z } from 'zod'
import { planPageRestore, restoreDeletedPages } from '@learning-hub/db/repos/content-restore'
import {
  CONTENT_RESTORE_STATEMENT_KEY,
  contentRestoreStatement,
  CONTENT_RESTORE_WINDOW_DAYS,
  NOT_COVERED_KINDS,
} from '@learning-hub/core/deletion/restore-window'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const bodySchema = z.object({
  workspaceId: z.string().min(1).optional(),
  /** Omit to consider every deleted page in the workspace. */
  ids: z.array(z.string().min(1)).max(500).optional(),
})

/**
 * What the policy does not cover, by kind. The sentence that explains it is `statementKey` above:
 * the screen renders that key in the reader's language, so the payload carries the kinds and not a
 * second copy of the English sentence (#5781).
 */
const notCovered = NOT_COVERED_KINDS.map((kind) => ({ kind }))

/**
 * A refusal carries its code, not a sentence: the trash view shows catalog copy for each code, so a
 * literal here would be a second, untranslated copy of the same message (#5110's source-literals rule).
 */
function refusal(code: string): Response {
  return Response.json({ ok: false, code }, { status: 403 })
}

export const GET = withRoute(async (request: Request) => {
  const principal = requirePrincipal(request, { capability: 'content.read' })
  if (!principal.isOwner)
    return refusal('owner_only')
  const url = new URL(request.url)
  const workspaceId = url.searchParams.get('workspaceId') ?? principal.workspaceId
  if (!workspaceId)
    return Response.json(
      { ok: false, code: 'workspace_required' },
      { status: 400 },
    )
  const plan = planPageRestore(workspaceId, principal.actorId)
  return Response.json({
    ok: true,
    windowDays: CONTENT_RESTORE_WINDOW_DAYS,
    statement: contentRestoreStatement(),
    statementKey: CONTENT_RESTORE_STATEMENT_KEY,
    restore: plan.restore.map((row) => ({ id: row.id, title: row.title, deletedAt: row.deletedAt })),
    notRestored: plan.notRestored,
    notCovered,
  })
})

export const POST = withRoute(async (request: Request) => {
  const principal = requirePrincipal(request, { capability: 'content.edit' })
  if (!principal.isOwner)
    return refusal('owner_only')
  const body = await readJson(request, bodySchema)
  const workspaceId = body.workspaceId ?? principal.workspaceId
  if (!workspaceId)
    return Response.json(
      { ok: false, code: 'workspace_required' },
      { status: 400 },
    )
  const outcome = restoreDeletedPages(workspaceId, principal.actorId, { ids: body.ids })
  return Response.json({
    ok: true,
    windowDays: CONTENT_RESTORE_WINDOW_DAYS,
    statement: contentRestoreStatement(),
    statementKey: CONTENT_RESTORE_STATEMENT_KEY,
    restored: outcome.restored.map((row) => ({ id: row.id, title: row.title })),
    notRestored: outcome.notRestored,
    notCovered,
  })
})
