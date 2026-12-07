/**
 * Shared decks in guilds (spec SOC-1201 to 1205). Rules come from `@learning-hub/core/shared-decks`.
 * A share is a snapshot of basic cards. Studying creates the member's own deck, so answers and
 * schedule never leave their record. The group sees counts only: copies and reviews, never who.
 * Only basic cards are shared in this release, and the count of skipped cards is returned.
 */
import { and, eq, inArray, isNull } from 'drizzle-orm'
import {
  MAX_SHARED_DECKS,
  aggregate,
  mayRemoveShare,
  pushUpdate,
  shareDeck,
  type ShareContext,
  type SourceDeck,
} from '@learning-hub/core/shared-decks'
import { filterContentSafety } from '@learning-hub/core/online'
import { getDb, type LearningHubDB } from '../client'
import {
  cards,
  decks,
  guildMembers,
  revlog,
  sharedDeckCopies,
  sharedDeckLog,
  sharedDecks,
} from '../schema'
import { withTransaction } from '../transaction'

function ctxFor(guildId: number, alias: string, db: LearningHubDB): ShareContext | null {
  const m = db
    .select()
    .from(guildMembers)
    .where(and(eq(guildMembers.guildId, guildId), eq(guildMembers.alias, alias)))
    .get()
  return m ? { kind: 'guild', role: m.role } : null
}

function sourceDeck(
  deckId: number,
  owner: string,
  db: LearningHubDB,
): { deck: SourceDeck; skipped: number; name: string } | null {
  const d = db.select().from(decks).where(eq(decks.id, deckId)).get()
  if (!d) return null
  const rows = db.select().from(cards).where(eq(cards.deckId, deckId)).all()
  const basic = rows.filter((c) => c.type === 'basic' && c.content.basic)
  return {
    name: d.name,
    skipped: rows.length - basic.length,
    deck: {
      id: String(deckId),
      ownerId: owner,
      cards: basic.map((c) => ({
        id: String(c.id),
        front: c.content.basic!.front,
        back: c.content.basic!.back,
      })),
    },
  }
}

export function shareDeckToGuild(
  input: { id: string; guildId: number; deckId: number; actor: string; now: number },
  database?: LearningHubDB,
) {
  const db = database ?? getDb()
  const ctx = ctxFor(input.guildId, input.actor, db)
  if (!ctx) return { ok: false as const, error: { code: 'forbidden' as const } }
  const src = sourceDeck(input.deckId, input.actor, db)
  if (!src) return { ok: false as const, error: { code: 'no_deck' as const } }
  const live = db
    .select()
    .from(sharedDecks)
    .where(and(eq(sharedDecks.guildId, input.guildId), isNull(sharedDecks.removedAt)))
    .all()
  const res = shareDeck(
    src.deck,
    input.actor,
    String(input.guildId),
    ctx,
    live.length,
    filterContentSafety,
    input.now,
  )
  if (!res.ok) return res
  db.insert(sharedDecks)
    .values({
      id: input.id,
      guildId: input.guildId,
      sourceDeckId: input.deckId,
      ownerAlias: input.actor,
      title: src.name,
      version: 1,
      snapshot: res.snapshot.cards,
      sharedAt: input.now,
    })
    .run()
  db.insert(sharedDeckLog)
    .values({
      shareId: input.id,
      guildId: input.guildId,
      actor: input.actor,
      action: 'share',
      at: input.now,
    })
    .run()
  return { ok: true as const, skipped: src.skipped, cap: MAX_SHARED_DECKS }
}

export function removeShare(
  shareId: string,
  actor: string,
  now: number,
  database?: LearningHubDB,
): boolean {
  const db = database ?? getDb()
  const s = db.select().from(sharedDecks).where(eq(sharedDecks.id, shareId)).get()
  if (!s || s.removedAt !== null) return false
  const ctx = ctxFor(s.guildId, actor, db)
  if (!ctx || !mayRemoveShare(ctx, s.ownerAlias === actor)) return false
  // Copies already downloaded stay. Only new members lose access.
  db.update(sharedDecks).set({ removedAt: now }).where(eq(sharedDecks.id, shareId)).run()
  db.insert(sharedDeckLog)
    .values({ shareId, guildId: s.guildId, actor, action: 'unshare', at: now })
    .run()
  return true
}

/** Studying a group deck creates the member's own deck with a credit line. */
export function studySharedDeck(
  scope: { readonly workspaceId: string | null },
  shareId: string,
  alias: string,
  now: number,
  database?: LearningHubDB,
) {
  const db = database ?? getDb()
  if (scope === undefined || scope === null)
    throw new Error(
      "studySharedDeck: a write needs a scope and the caller passed none (MIG-002, #2421). Pass { workspaceId } - null means the install's own content.",
    )
  const workspaceId = scope.workspaceId ?? null
  const s = db.select().from(sharedDecks).where(eq(sharedDecks.id, shareId)).get()
  if (!s || s.removedAt !== null || !ctxFor(s.guildId, alias, db)) return null
  const have = db
    .select()
    .from(sharedDeckCopies)
    .where(and(eq(sharedDeckCopies.shareId, shareId), eq(sharedDeckCopies.alias, alias)))
    .get()
  if (have) return { deckId: have.copyDeckId, created: false }
  return withTransaction((tx) => {
    const [deck] = tx
      .insert(decks)
      .values({
        workspaceId,
        name: `${s.title} (from ${s.ownerAlias})`,
        description: `Shared by ${s.ownerAlias}`,
      })
      .returning()
      .all()
    const due = new Date(now).toISOString()
    for (const c of s.snapshot) {
      tx.insert(cards)
        .values({
          workspaceId,
          deckId: deck!.id,
          type: 'basic',
          content: { basic: { front: c.front, back: c.back } },
          due,
          source: `shared:${shareId}`,
        })
        .run()
    }
    tx.insert(sharedDeckCopies)
      .values({ shareId, alias, copyDeckId: deck!.id, version: s.version, copiedAt: now })
      .run()
    return { deckId: deck!.id, created: true }
  }, db)
}

/** Pushes the owner's current deck as a new version, with counts and no card text in the log. */
export function pushShareUpdate(
  shareId: string,
  actor: string,
  confirmLargeRemoval: boolean,
  now: number,
  database?: LearningHubDB,
) {
  const db = database ?? getDb()
  const s = db.select().from(sharedDecks).where(eq(sharedDecks.id, shareId)).get()
  if (!s || s.removedAt !== null)
    return { ok: false as const, error: { code: 'not_found' as const } }
  const src = s.sourceDeckId === null ? null : sourceDeck(s.sourceDeckId, actor, db)
  if (!src) return { ok: false as const, error: { code: 'not_owner' as const } }
  const res = pushUpdate(
    {
      deckId: String(s.sourceDeckId),
      groupId: String(s.guildId),
      version: s.version,
      cards: s.snapshot,
      takenAt: s.sharedAt,
    },
    { ...src.deck, ownerId: s.ownerAlias },
    actor,
    filterContentSafety,
    confirmLargeRemoval,
    now,
  )
  if (!res.ok) return res
  db.update(sharedDecks)
    .set({ version: res.snapshot.version, snapshot: res.snapshot.cards })
    .where(eq(sharedDecks.id, shareId))
    .run()
  db.insert(sharedDeckLog)
    .values({
      shareId,
      guildId: s.guildId,
      actor,
      action: 'update',
      added: res.counts.added,
      changed: res.counts.changed,
      removed: res.counts.removed,
      at: now,
    })
    .run()
  return res
}

/** The group page list: title, version, and a count of copies and reviews, never per member. */
export function listGuildSharedDecks(guildId: number, alias: string, database?: LearningHubDB) {
  const db = database ?? getDb()
  if (!ctxFor(guildId, alias, db)) return null
  const shares = db
    .select()
    .from(sharedDecks)
    .where(and(eq(sharedDecks.guildId, guildId), isNull(sharedDecks.removedAt)))
    .all()
  return shares.map((s) => {
    const copies = db
      .select()
      .from(sharedDeckCopies)
      .where(eq(sharedDeckCopies.shareId, s.id))
      .all()
    const deckIds = copies.map((c) => c.copyDeckId)
    const perCopy = deckIds.map((deckId) => {
      const ids = db
        .select({ id: cards.id })
        .from(cards)
        .where(eq(cards.deckId, deckId))
        .all()
        .map((c) => c.id)
      const reviews = ids.length
        ? db.select({ id: revlog.id }).from(revlog).where(inArray(revlog.cardId, ids)).all().length
        : 0
      return { reviews }
    })
    return {
      id: s.id,
      title: s.title,
      owner: s.ownerAlias,
      version: s.version,
      cardCount: s.snapshot.length,
      mine: s.ownerAlias === alias,
      studied: copies.some((c) => c.alias === alias),
      ...aggregate(perCopy),
    }
  })
}
