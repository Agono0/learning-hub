/**
 * Leaving a shared deck, persisted (spec 10.70 USB-001..003).
 *
 * The pure decisions live in `@learning-hub/core`'s `share-channels/unsubscribe`; this module does
 * the three things a decision cannot: it counts what the confirm must say, it records the end
 * instead of erasing the row, and it moves the removed cards aside for the undo window.
 *
 * Three properties this file is responsible for keeping true:
 *
 * 1. `revlog` rows are never touched. Not on keep, not on remove, not on undo. The learner's study
 *    record belongs to them; the deck they borrowed it from never owned it.
 * 2. Removal is bounded by `sourceKey` (`channel:<channelId>/…`), never by deck. A deck the learner
 *    extended with their own cards is partly theirs, and "remove the deck" is how someone loses
 *    their own work.
 * 3. The end is recorded with a timestamp and the chosen outcome. The row stays; a hard delete
 *    would make "did I ever follow that deck, and what did I choose" unanswerable.
 */
import { eq, inArray, like, sql } from 'drizzle-orm'
import {
  UNSUBSCRIBE_UNDO_SECONDS,
  cardsToRemove,
  channelSourcePrefix,
  endSubscription,
  isSubscriptionEnded,
  undoWindowOpen,
  type UnsubscribeOutcome,
} from '@learning-hub/core/share-channels/unsubscribe'
import { getDb, type LearningHubDB } from '../client'
import { cards, decks, revlog, shareChannelSubscriptions } from '../schema'

type Db = LearningHubDB

/** Everything the confirm must state before the learner acts (USB-001 rule 1). */
export interface UnsubscribeFactsRow {
  channelId: string
  deckName: string
  /** Cards this subscription imported: what "remove" would take. */
  cardCount: number
  /** The learner's reviews of those cards. Shown because it is what they fear losing. */
  reviewCount: number
  endedAt: string | null
  endOutcome: UnsubscribeOutcome | null
  /** True while a "remove" can still be undone. */
  undoOpen: boolean
}

interface SubscriptionStateRow {
  channelId: string
  title: string | null
  endedAt: string | null
  endOutcome: string | null
  removedCards: string | null
}

function subscriptionState(channelId: string, db: Db): SubscriptionStateRow | null {
  const row = db
    .select({
      channelId: shareChannelSubscriptions.channelId,
      title: shareChannelSubscriptions.title,
      endedAt: shareChannelSubscriptions.endedAt,
      endOutcome: shareChannelSubscriptions.endOutcome,
      removedCards: shareChannelSubscriptions.removedCards,
    })
    .from(shareChannelSubscriptions)
    .where(eq(shareChannelSubscriptions.channelId, channelId))
    .limit(1)
    .all()[0]
  return row ?? null
}

/** The cards this channel imported, by the one boundary removal is allowed to cross. */
function channelCardRows(channelId: string, db: Db): { id: number; sourceKey: string | null }[] {
  return db
    .select({ id: cards.id, sourceKey: cards.sourceKey })
    .from(cards)
    .where(like(cards.sourceKey, `${channelSourcePrefix(channelId)}%`))
    .all()
}

function reviewCountOf(cardIds: readonly number[], db: Db): number {
  if (cardIds.length === 0) return 0
  const row = db
    .select({ n: sql<number>`count(*)` })
    .from(revlog)
    .where(inArray(revlog.cardId, [...cardIds]))
    .all()[0]
  return Number(row?.n ?? 0)
}

/** What the confirm says, and whether a previous removal can still be undone. */
export function unsubscribeFacts(
  channelId: string,
  opts: { now?: string } = {},
  db: Db = getDb(),
): UnsubscribeFactsRow | null {
  const row = subscriptionState(channelId, db)
  if (!row) return null
  const cardIds = channelCardRows(channelId, db).map((c) => c.id)
  const outcome = row.endOutcome === 'keep' || row.endOutcome === 'remove' ? row.endOutcome : null
  return {
    channelId,
    deckName: row.title || channelId,
    cardCount: cardIds.length,
    reviewCount: reviewCountOf(cardIds, db),
    endedAt: row.endedAt,
    endOutcome: outcome,
    undoOpen:
      outcome === 'remove' &&
      row.removedCards !== null &&
      undoWindowOpen(row.endedAt, opts.now ?? new Date().toISOString()),
  }
}

export interface EndSubscriptionResult {
  ok: true
  endedAt: string
  endOutcome: UnsubscribeOutcome
  /** The cards "remove" took. Empty on keep. */
  removedCardIds: number[]
  /** Reviews of those cards. Counted and reported; never deleted. */
  keptReviewRows: number
  /** The window in which the removal can be undone, in seconds. */
  undoSeconds: number
}

/**
 * End the subscription and apply the chosen card outcome in one step.
 *
 * Idempotent through `endSubscription`: a retried request keeps the original time and outcome, so a
 * retry cannot rewrite when the learner acted or what they chose.
 */
export function endChannelSubscription(
  input: { channelId: string; outcome: UnsubscribeOutcome; at?: string },
  db: Db = getDb(),
): EndSubscriptionResult | { ok: false; error: string } {
  const row = subscriptionState(input.channelId, db)
  if (!row) return { ok: false, error: 'no local subscription for this channel' }

  const at = input.at ?? new Date().toISOString()
  const end = endSubscription(
    {
      channelId: row.channelId,
      endedAt: row.endedAt,
      endOutcome: row.endOutcome as UnsubscribeOutcome | null,
    },
    input.outcome,
    at,
  )
  const endedAt = end.endedAt ?? at
  const endOutcome = (end.endOutcome ?? input.outcome) as UnsubscribeOutcome

  // A second end (retry, or an outcome change inside the window) must not double-remove: the
  // cards that were taken are already recorded, and the count is reported from that record.
  if (isSubscriptionEnded({ channelId: row.channelId, endedAt: row.endedAt })) {
    const already = row.removedCards ? (JSON.parse(row.removedCards) as { id: number }[]) : []
    return {
      ok: true,
      endedAt,
      endOutcome,
      removedCardIds: already.map((c) => c.id),
      keptReviewRows: reviewCountOf(
        already.map((c) => c.id),
        db,
      ),
      undoSeconds: UNSUBSCRIBE_UNDO_SECONDS,
    }
  }

  const targets = channelCardRows(input.channelId, db)
  const removedCardIds = endOutcome === 'remove' ? cardsToRemove(targets, input.channelId) : []
  let snapshot: string | null = null
  let keptReviewRows = 0

  if (removedCardIds.length > 0) {
    const rows = db.select().from(cards).where(inArray(cards.id, removedCardIds)).all()
    snapshot = JSON.stringify(rows)
    // Counted before the delete so the number reported is the number of reviews that outlive it.
    keptReviewRows = reviewCountOf(removedCardIds, db)
    // The cards go; their revlog rows stay (USB-001 rule 2). revlog has no cascade on cards, which
    // is deliberate: history is append-only and outlives the card it describes.
    db.delete(cards).where(inArray(cards.id, removedCardIds)).run()
  }

  db.update(shareChannelSubscriptions)
    .set({ endedAt, endOutcome, removedCards: snapshot })
    .where(eq(shareChannelSubscriptions.channelId, input.channelId))
    .run()

  return {
    ok: true,
    endedAt,
    endOutcome,
    removedCardIds,
    keptReviewRows,
    undoSeconds: UNSUBSCRIBE_UNDO_SECONDS,
  }
}

/**
 * Undo a removal inside its window: put the cards back exactly as they were, scheduling state and
 * all, and leave the subscription ended (the learner still left; only the deletion is reversed).
 */
export function restoreRemovedCards(
  channelId: string,
  opts: { now?: string } = {},
  db: Db = getDb(),
): { ok: true; restored: number } | { ok: false; error: string } {
  const row = subscriptionState(channelId, db)
  if (!row) return { ok: false, error: 'no local subscription for this channel' }
  if (!row.removedCards) return { ok: false, error: 'nothing to undo' }
  if (!undoWindowOpen(row.endedAt, opts.now ?? new Date().toISOString())) {
    // The window is over: forget the snapshot, so a late undo cannot resurrect cards the learner
    // was told were gone.
    db.update(shareChannelSubscriptions)
      .set({ removedCards: null })
      .where(eq(shareChannelSubscriptions.channelId, channelId))
      .run()
    return { ok: false, error: 'the undo window has closed' }
  }
  const rows = JSON.parse(row.removedCards) as (typeof cards.$inferInsert)[]
  if (rows.length > 0) {
    // The snapshot was taken before cards carried a workspace, so the restored rows inherit their
    // deck's rather than whatever the snapshot happened to hold.
    const deckWorkspaces = new Map(
      db
        .select({ id: decks.id, workspaceId: decks.workspaceId })
        .from(decks)
        .all()
        .map((d) => [d.id, d.workspaceId]),
    )
    db.insert(cards)
      .values(
        rows.map((r) => ({ ...r, workspaceId: deckWorkspaces.get(r.deckId as number) ?? null })),
      )
      .run()
  }
  db.update(shareChannelSubscriptions)
    .set({ removedCards: null, endOutcome: 'keep' })
    .where(eq(shareChannelSubscriptions.channelId, channelId))
    .run()
  return { ok: true, restored: rows.length }
}

/**
 * Follow again (USB-003): a new subscription is a fresh start, so the recorded end is cleared and
 * the row is reused. Kept cards re-link by `sourceKey` on the next import instead of duplicating,
 * and cards the learner removed come back fresh because their rows are simply gone.
 */
export function clearSubscriptionEnd(channelId: string, db: Db = getDb()): boolean {
  const row = subscriptionState(channelId, db)
  if (!row || !isSubscriptionEnded({ channelId, endedAt: row.endedAt })) return false
  db.update(shareChannelSubscriptions)
    .set({ endedAt: null, endOutcome: null, removedCards: null })
    .where(eq(shareChannelSubscriptions.channelId, channelId))
    .run()
  return true
}
