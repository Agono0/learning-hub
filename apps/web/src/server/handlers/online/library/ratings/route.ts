/**
 * /api/online/library/ratings — one rating per device key per item, and the score the library shows.
 *
 * MKT-203: install first, one to five, never your own item or a remix of it, a second rating
 * replaces the first, and the score is a Bayesian average so two five-star ratings cannot outrank
 * an item with two hundred. A burst from brand-new keys is flagged for review, never dropped.
 */
import { z } from 'zod'
import {
  applyRating,
  bayesScore,
  burstReport,
  countedRatings,
  distribution,
  ratingProblem,
  type Rating,
  type RatingRefusal,
} from '@learning-hub/core/online/ratings'
import { getOnlineIdentity } from '@learning-hub/db/repos/online'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const rateSchema = z.object({
  itemId: z.string().min(1).max(120),
  value: z.number().int().min(1).max(5),
  /** The client says it installed the item; the worker re-checks the install on its side. */
  installed: z.boolean(),
  /** The key that published the item, so its author cannot rate it. */
  authorKey: z.string().max(200).default(''),
  /** The key of the item this one was remixed from, when it is a remix. */
  originAuthorKey: z.string().max(200).optional(),
})

/** Plain words per refusal, so the rating control can say what is wrong. */
const RATING_REFUSAL: Readonly<Record<RatingRefusal, string>> = {
  bad_value: 'A rating is a whole number from 1 to 5.',
  not_installed: 'Install the item before rating it.',
  own_item: 'You cannot rate your own item.',
  own_remix: 'You cannot rate a remix of your own item.',
}

/**
 * Ratings by item. Process-local on purpose for now: the online worker keeps the durable ledger,
 * and this store answers the page's own reads. It is cleared on restart, so nothing here is the
 * record of truth.
 */
const ratingsByItem = new Map<string, Rating[]>()
const keyFirstSeen = new Map<string, number>()

/** The key this install rates as: its device key, or a local stand-in when it has none. */
export function currentRaterKey(): string {
  const identity = getOnlineIdentity()
  return identity.pubKey || 'local:anonymous'
}

function rater(): { keyId: string; keyCreatedAt: number } {
  const keyId = currentRaterKey()
  const firstSeen = keyFirstSeen.get(keyId) ?? Date.now()
  keyFirstSeen.set(keyId, firstSeen)
  return { keyId, keyCreatedAt: firstSeen }
}

function score(itemId: string, now: number) {
  const rows = ratingsByItem.get(itemId) ?? []
  const counted = countedRatings(rows, now)
  const average = bayesScore(rows, now)
  const burst = burstReport(rows, now)
  return {
    ok: true,
    itemId,
    score: Math.round(average * 100) / 100,
    count: counted.length,
    distribution: distribution(counted),
    flagged: burst.flagged,
  }
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const itemId = new URL(req.url).searchParams.get('itemId')
  if (!itemId) {
    return Response.json({ ok: false, error: 'An itemId is required.' }, { status: 400 })
  }
  return Response.json(score(itemId, Date.now()))
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, rateSchema)
  const now = Date.now()
  const { keyId, keyCreatedAt } = rater()

  const problem = ratingProblem({
    itemId: body.itemId,
    raterKey: keyId,
    authorKey: body.authorKey,
    originAuthorKey: body.originAuthorKey,
    installed: body.installed,
    value: body.value,
  })
  if (problem) {
    return Response.json(
      { ok: false, code: problem, error: RATING_REFUSAL[problem] },
      { status: 422 },
    )
  }

  const existing = ratingsByItem.get(body.itemId) ?? []
  const next = applyRating(
    existing,
    { itemId: body.itemId, keyId, value: body.value, keyCreatedAt },
    now,
  )
  ratingsByItem.set(body.itemId, next)

  return Response.json(score(body.itemId, now))
})
