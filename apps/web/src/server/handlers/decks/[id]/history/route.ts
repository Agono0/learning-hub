/**
 * /api/decks/:id/history — what changed in this deck, in plain words (spec 10.52 CHS-001..003).
 *
 * Newest first, one page at a time through the shared cursor contract. The actor is named only
 * where the workspace has more than one member: a solo learner reading their own history back is
 * surveillance of an audience of one, so the column does not exist for them.
 *
 * Which roster that count comes from is the caller's, not the install's. A deck belongs to no
 * workspace, so this route used to count every active member row in the database and to resolve
 * names from the same set: a key minted for one workspace was answered with the display names of
 * people in another one, and a workspace of one member was shown names because some other
 * workspace had more than one. A key now counts and names only inside the workspace it is pinned
 * to. A session carries no pin, and the only session this route admits is the install owner's,
 * who holds a seat in every live workspace, so the owner's own answer is unchanged.
 *
 * Retention prunes on the stated schedule before the page is read, and the footer names the period,
 * because a history that silently truncates is a history that lies. Until the workspace retention
 * settings and their job exist (RET-001 is not built), the period is core's fixed default.
 *
 * Access: requirePrincipal is the first call. Read access follows the deck: whoever can open the
 * deck can read its history, and there is no separate permission to manage.
 */
import { and, eq, isNull } from 'drizzle-orm'
import {
  clampHistoryRetentionDays,
  DECK_HISTORY_PAGE_DEFAULT,
  formatChangeDate,
  retentionFooter,
  shouldShowActor,
} from '@learning-hub/core/decks/change-log'
import { db } from '@learning-hub/db/client'
import { listDeckChanges, pruneDeckChanges } from '@learning-hub/db/repos/deck-change-log'
import { decks } from '@learning-hub/db/schema/01-content'
import { workspaceMembers } from '@learning-hub/db/schema/26-workspace-tenancy-and-admin-bundle-9-slice-9'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireDeckInWorkspace } from '@/server/deck-scope'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

function parseId(id: string): number {
  const deckId = Number(id)
  if (!Number.isInteger(deckId) || deckId <= 0) throw new ApiError(400, 'invalid id')
  return deckId
}

/** What `requirePrincipal` returns, so this file can name the caller without importing the type. */
type Caller = ReturnType<typeof requirePrincipal>

/**
 * The people the log may name: active members only, never a removed row, and only inside the
 * workspace the caller acts in. A key is pinned to one workspace and reads that roster and no
 * other; a session has no pin, and the one session admitted here is the owner's, whose seat is
 * every live workspace.
 */
function memberNames(caller: Caller): { count: number; nameOf: Map<string, string> } {
  const pinnedTo = caller.via === 'api_key' ? caller.workspaceId : null
  const where = [isNull(workspaceMembers.removedAt)]
  if (pinnedTo !== null) where.push(eq(workspaceMembers.workspaceId, pinnedTo))
  const rows = db
    .select({ actorId: workspaceMembers.actorId, displayName: workspaceMembers.displayName })
    .from(workspaceMembers)
    .where(and(...where))
    .all()
  const nameOf = new Map<string, string>()
  for (const row of rows) if (row.actorId) nameOf.set(row.actorId, row.displayName)
  return { count: rows.length, nameOf }
}

export const GET = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const caller = requirePrincipal(req, { capability: 'content.read' })
  const { id } = await ctx.params
  const deckId = parseId(id)
  requireDeckInWorkspace(deckId, caller.workspaceId)

  const [deck] = await db.select({ id: decks.id }).from(decks).where(eq(decks.id, deckId)).limit(1)
  if (!deck) throw new ApiError(404, 'not found')

  const url = new URL(req.url)
  const locale = url.searchParams.get('locale') ?? 'en'
  const cursor = url.searchParams.get('cursor') ?? undefined
  const limitRaw = Number(url.searchParams.get('limit') ?? DECK_HISTORY_PAGE_DEFAULT)
  const limit = Number.isFinite(limitRaw) ? limitRaw : DECK_HISTORY_PAGE_DEFAULT

  const retentionDays = clampHistoryRetentionDays(null)
  pruneDeckChanges({ deckId, keepDays: retentionDays })

  const page = listDeckChanges({ deckId, cursor, limit })
  if ('error' in page) throw new ApiError(422, 'bad cursor')

  const { count: memberCount, nameOf } = memberNames(caller)
  const showActor = shouldShowActor(memberCount)
  const lines = page.items.map((row) => ({
    id: row.id,
    kind: row.kind,
    summary: row.summary,
    count: row.count,
    actor: showActor && row.actorId ? (nameOf.get(row.actorId) ?? null) : null,
    at: row.createdAt,
    date: formatChangeDate(row.createdAt, locale),
  }))

  return Response.json({
    ok: true,
    lines,
    nextCursor: page.next,
    showActor,
    retentionDays,
    footer: retentionFooter(retentionDays, locale),
  })
})
