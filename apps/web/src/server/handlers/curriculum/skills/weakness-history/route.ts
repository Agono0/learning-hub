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
 */
import { and, eq, gte, sql } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@learning-hub/db/client'
import { cards, revlog } from '@learning-hub/db/schema/01-content'
import * as weaknessSnapshotsRepo from '@learning-hub/db/repos/weakness-snapshots'
import { notUndoneReview } from '@learning-hub/db/repos/cards'
import { LEECH_LAPSE_THRESHOLD } from '@learning-hub/core/doctor'
import { weaknessTrend } from '@learning-hub/core/weakness'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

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

  const [total] = await db
    .select({ n: sql<number>`count(*)` })
    .from(cards)
    .where(eq(cards.suspended, false))
  const [leeches] = await db
    .select({ n: sql<number>`count(*)` })
    .from(cards)
    .where(and(eq(cards.suspended, false), gte(cards.lapses, LEECH_LAPSE_THRESHOLD)))
  const [overconfident] = await db
    .select({ n: sql<number>`count(distinct ${revlog.cardId})` })
    .from(revlog)
    .where(
      and(
        eq(revlog.confidence, 1),
        eq(revlog.rating, 1),
        gte(revlog.reviewedAt, new Date(Date.now() - 4 * WEEK_MS).toISOString()),
        notUndoneReview(revlog.id),
      ),
    )

  const row = weaknessSnapshotsRepo.recordSnapshot(principal.actorId, {
    totalCards: Number(total?.n ?? 0),
    leechCount: Number(leeches?.n ?? 0),
    overconfidentCards: Number(overconfident?.n ?? 0),
    leechThreshold: LEECH_LAPSE_THRESHOLD,
  })
  return Response.json({ ok: true, snapshot: view(row) }, { status: 201, headers: noStore })
})
