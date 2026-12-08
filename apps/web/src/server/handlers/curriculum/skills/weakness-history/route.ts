/**
 * /api/curriculum/skills/weakness-history (spec 46.06 MTC-605): the weakness page's history.
 *
 * GET              the owner's daily snapshots, newest first (`?limit=` 1..90, default 30), with the
 *                  trend between the two newest
 * POST {}          record today's counts for the owner, replacing an earlier snapshot of the same day
 *
 * The counts are gathered here from the same sources the weakness page reads: unsuspended cards,
 * those at or over `LEECH_LAPSE_THRESHOLD`, and cards missed with high confidence in the last four
 * weeks (undone reviews excluded). Access: `requirePrincipal` is the first call in each handler, so no
 * credential is 401 and a refused principal never reaches the body. The owner is the verified
 * principal's actor id; the strict POST schema refuses any body field, so none can name an owner.
 *
 * #8234: each count carries a scope, and the row records it. `totalCards` and `leechCount` are the
 * caller's workspace's cards - "how many leeches are in my library" - and `overconfidentCards` is the
 * caller's own reviews, `revlog.actorId` - "how weak is my study". They were all the install's before
 * this, so a member's snapshot recorded every workspace's cards and every seat's reviews as their own
 * weakness. On a shared workspace two members now get the same card counts and different
 * overconfidence counts, which is the point: the library is shared and the reviewing is not. The scope
 * each count was taken over is written on the row (`workspace_id`, and the owner id for the reviews)
 * and returned beside the counts, so a number read back never has to be guessed at.
 */
import { and, eq, gte, sql } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@learning-hub/db/client'
import { cards, revlog } from '@learning-hub/db/schema/01-content'
import * as weaknessSnapshotsRepo from '@learning-hub/db/repos/weakness-snapshots'
import { notUndoneReview } from '@learning-hub/db/repos/cards'
import { LEECH_LAPSE_THRESHOLD } from '@learning-hub/core/doctor'
import { weaknessTrend } from '@learning-hub/core/weakness'
import { inCurriculumWorkspace } from '@learning-hub/db/repos/curriculum-scope'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.read', 'study.state'],
} as const

const noStore = { 'cache-control': 'no-store' }
const WEEK_MS = 7 * 86_400_000

const getQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(weaknessSnapshotsRepo.MAX_LIST).default(30),
})
const postSchema = z.object({}).strict()

function view(row: ReturnType<typeof weaknessSnapshotsRepo.recordSnapshot>) {
  return {
    day: row.day,
    takenAt: row.takenAt,
    totalCards: row.totalCards,
    leechCount: row.leechCount,
    overconfidentCards: row.overconfidentCards,
    leechThreshold: row.leechThreshold,
    // #8234: the scope each count was taken over travels with the count. `workspaceId` is the
    // workspace the card counts measured (null is the install's own), and the overconfidence count is
    // always the row's own owner's reviews.
    workspaceId: row.workspaceId,
    scope: {
      totalCards: row.workspaceId === null ? 'install' : 'workspace',
      leechCount: row.workspaceId === null ? 'install' : 'workspace',
      overconfidentCards: 'self',
    },
  }
}

export const GET = withRoute(async (req: Request) => {
  // `allowMember` is the member door (#5163): without it a member session is refused as an
  // owner-only route before `content.read` is read. There is no course in this request to scope to -
  // the rows are the caller's own by `principal.actorId` - so the door is the whole change.
  const principal = requirePrincipal(req, { capability: 'content.read', allowMember: true })
  const { limit } = readQuery(req, getQuerySchema)
  const rows = weaknessSnapshotsRepo.listSnapshots(principal.actorId, limit)
  return Response.json(
    { ok: true, snapshots: rows.map(view), trend: weaknessTrend(rows) },
    { headers: noStore },
  )
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'study.state' })
  await readJson(req, postSchema)
  // The workspace the card counts are taken over: the session's pin, else the one workspace the
  // install has, else null for the install's own curriculum (#8234).
  const { workspaceId } = writeScope(principal)

  const [total] = await db
    .select({ n: sql<number>`count(*)` })
    .from(cards)
    .where(and(eq(cards.suspended, false), inCurriculumWorkspace(cards.workspaceId, workspaceId)))
  const [leeches] = await db
    .select({ n: sql<number>`count(*)` })
    .from(cards)
    .where(
      and(
        eq(cards.suspended, false),
        gte(cards.lapses, LEECH_LAPSE_THRESHOLD),
        inCurriculumWorkspace(cards.workspaceId, workspaceId),
      ),
    )
  const [overconfident] = await db
    .select({ n: sql<number>`count(distinct ${revlog.cardId})` })
    .from(revlog)
    .where(
      and(
        eq(revlog.confidence, 1),
        eq(revlog.rating, 1),
        // The seat, not the install: a snapshot is this caller's study, so another seat's confident
        // misses are not this row's (#8234). A row written before migration 774 carries a null
        // `actor_id` and belongs to no seat, so it cannot be claimed as this caller's own.
        eq(revlog.actorId, principal.actorId),
        inCurriculumWorkspace(revlog.workspaceId, workspaceId),
        gte(revlog.reviewedAt, new Date(Date.now() - 4 * WEEK_MS).toISOString()),
        notUndoneReview(revlog.id),
      ),
    )

  const row = weaknessSnapshotsRepo.recordSnapshot(principal.actorId, {
    totalCards: Number(total?.n ?? 0),
    leechCount: Number(leeches?.n ?? 0),
    overconfidentCards: Number(overconfident?.n ?? 0),
    leechThreshold: LEECH_LAPSE_THRESHOLD,
    workspaceId,
  })
  return Response.json({ ok: true, snapshot: view(row) }, { status: 201, headers: noStore })
})
