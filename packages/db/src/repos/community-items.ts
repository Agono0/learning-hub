/**
 * Community library items (spec SOC-701, SOC-702). Rules live in `@learning-hub/core/community`;
 * this file reads and writes `community_items` and `community_reviews`. Sharing is opt in and
 * reversible, the item keeps a snapshot of the cards, only a listed item appears in search, and a
 * review is recorded with the automated results and a reason. There is no price anywhere.
 */
import { and, asc, desc, eq } from 'drizzle-orm'
import {
  canReview,
  checkCards,
  isListed,
  needsHumanReview,
  nextState,
  snapshotCards,
  validKind,
  type ItemCard,
  type ItemError,
  type ItemKind,
  type ItemState,
} from '@learning-hub/core/community'
import { getDb, type LearningHubDB } from '../client'
import { communityItems, communityReviews } from '../schema'
import { hiddenByReports } from './community-reports'

export type CommunityError = ItemError | { code: 'not_found' } | { code: 'not_author' }

export interface ItemView {
  id: string
  /** What the person publishing called it; the fallback below when a row predates migration 538. */
  title: string
  /** The item's own version when it was shared; 1 for a row that predates migration 538. */
  version: number
  kind: ItemKind
  author: string
  language: string
  licenceLine: string | null
  cards: ItemCard[]
  copyCount: number
  state: ItemState
  createdAt: number
  updatedAt: number
}

/**
 * The title a listing shows. A row written before migration 538 has none, so it gets a plain
 * description of what it is rather than a blank heading or a crash: the item is real, it was shared
 * before anyone could name it, and the governance screen still has to show it.
 */
export function itemTitle(row: { title: string | null; kind: string; language: string }): string {
  const published = row.title?.trim()
  if (published) return published
  const kind = row.kind.replace(/_/g, ' ')
  return `${kind} in ${row.language}`
}

/** A row written before migration 538 was shared once, so it reads as version 1, not 0 or null. */
export function itemVersion(row: { version: number | null }): number {
  return row.version ?? 1
}

function toView(row: typeof communityItems.$inferSelect): ItemView {
  return {
    id: row.id,
    title: itemTitle(row),
    version: itemVersion(row),
    kind: row.kind,
    author: row.author,
    language: row.language,
    licenceLine: row.licenceLine,
    cards: JSON.parse(row.snapshot) as ItemCard[],
    copyCount: row.copyCount,
    state: row.state,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

function newReviewId(): string {
  const b = new Uint8Array(6)
  globalThis.crypto.getRandomValues(b)
  return `cr_${Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')}`
}

/** Shares a snapshot of the cards. Off by default, needs the rights line, and runs the card checks. */
export function shareItem(
  input: {
    id: string
    author: string
    kind: string
    language: string
    licenceLine?: string | null
    /** What the person publishing called it. Stored as written, trimmed; null when they gave none. */
    title?: string | null
    /** The item's own version at share time, passed in by the caller rather than invented here. */
    version?: number | null
    rightsConfirmed: boolean
    cards: ItemCard[]
    authorIsNew?: boolean
  },
  now: number,
  database?: LearningHubDB,
): { ok: true; item: ItemView } | { ok: false; error: CommunityError } {
  const db = database ?? getDb()
  if (!validKind(input.kind)) return { ok: false, error: { code: 'bad_kind' } }
  if (!input.rightsConfirmed) return { ok: false, error: { code: 'rights_required' } }
  if (!input.language.trim()) return { ok: false, error: { code: 'no_cards' } }
  const checked = checkCards(input.cards)
  if (!checked.ok) return checked
  const path = needsHumanReview(true, input.authorIsNew ?? false)
  const row: typeof communityItems.$inferInsert = {
    id: input.id,
    kind: input.kind,
    author: input.author,
    language: input.language.trim(),
    licenceLine: input.licenceLine?.trim() || null,
    title: input.title?.trim() || null,
    version: input.version ?? 1,
    snapshot: JSON.stringify(snapshotCards(input.cards)),
    state: 'pending',
    createdAt: now,
    updatedAt: now,
  }
  db.insert(communityItems).values(row).run()
  db.insert(communityReviews)
    .values({
      id: newReviewId(),
      itemId: input.id,
      automatedResults: JSON.stringify({ ok: true, cards: input.cards.length }),
      path,
      createdAt: now,
    })
    .run()
  return { ok: true, item: toView(row as typeof communityItems.$inferSelect) }
}

/** Pushing an update replaces the snapshot and sends the item back to review. */
export function pushUpdate(
  input: {
    id: string
    author: string
    cards: ItemCard[]
    title?: string | null
    version?: number | null
  },
  now: number,
  database?: LearningHubDB,
): { ok: true; item: ItemView } | { ok: false; error: CommunityError } {
  const db = database ?? getDb()
  const row = db.select().from(communityItems).where(eq(communityItems.id, input.id)).get()
  if (!row) return { ok: false, error: { code: 'not_found' } }
  if (row.author !== input.author) return { ok: false, error: { code: 'not_author' } }
  const checked = checkCards(input.cards)
  if (!checked.ok) return checked
  db.update(communityItems)
    .set({
      snapshot: JSON.stringify(snapshotCards(input.cards)),
      // An update carries the item's own new title and version when the caller has them; leaving them
      // out keeps what the item was shared with rather than resetting it.
      ...(input.title === undefined ? {} : { title: input.title?.trim() || null }),
      ...(input.version === undefined ? {} : { version: input.version }),
      state: 'pending',
      updatedAt: now,
    })
    .where(eq(communityItems.id, input.id))
    .run()
  const after = db.select().from(communityItems).where(eq(communityItems.id, input.id)).get()!
  return { ok: true, item: toView(after) }
}

/** Unsharing removes the item from the library for new users and leaves existing copies alone. */
export function unshareItem(
  input: { id: string; author: string },
  now: number,
  database?: LearningHubDB,
): { ok: true; item: ItemView } | { ok: false; error: CommunityError } {
  const db = database ?? getDb()
  const row = db.select().from(communityItems).where(eq(communityItems.id, input.id)).get()
  if (!row) return { ok: false, error: { code: 'not_found' } }
  if (row.author !== input.author) return { ok: false, error: { code: 'not_author' } }
  db.update(communityItems)
    .set({ state: 'unshared', updatedAt: now })
    .where(eq(communityItems.id, input.id))
    .run()
  const after = db.select().from(communityItems).where(eq(communityItems.id, input.id)).get()!
  return { ok: true, item: toView(after) }
}

/** Search shows listed items only. */
export function listedItems(language: string | null, database?: LearningHubDB): ItemView[] {
  const db = database ?? getDb()
  const rows = db
    .select()
    .from(communityItems)
    .orderBy(desc(communityItems.updatedAt))
    .all()
    .filter((r) => isListed(r.state as ItemState))
    .filter((r) => (language ? r.language === language : true))
    .filter((r) => !hiddenByReports(r.id, db))
  return rows.map(toView)
}

export function itemFor(id: string, database?: LearningHubDB): ItemView | null {
  const db = database ?? getDb()
  const row = db.select().from(communityItems).where(eq(communityItems.id, id)).get()
  return row ? toView(row) : null
}

/** The review queue: items waiting for a person, oldest first. */
export function reviewQueue(database?: LearningHubDB): ItemView[] {
  const db = database ?? getDb()
  return db
    .select()
    .from(communityItems)
    .where(eq(communityItems.state, 'pending'))
    .orderBy(asc(communityItems.createdAt))
    .all()
    .map(toView)
}

/** A decision is recorded with its automated results, its path and a reason from the fixed list. */
export function reviewItem(
  input: {
    id: string
    reviewer: string
    decision: 'list' | 'changes' | 'reject'
    reason: string
    note?: string
  },
  now: number,
  database?: LearningHubDB,
): { ok: true; item: ItemView } | { ok: false; error: CommunityError } {
  const db = database ?? getDb()
  const row = db.select().from(communityItems).where(eq(communityItems.id, input.id)).get()
  if (!row) return { ok: false, error: { code: 'not_found' } }
  const allowed = canReview({
    reviewerId: input.reviewer,
    authorId: row.author,
    state: row.state,
    reason: input.reason,
  })
  if (!allowed.ok) return allowed
  const state = nextState(input.decision)
  db.update(communityItems)
    .set({ state, updatedAt: now })
    .where(eq(communityItems.id, input.id))
    .run()
  db.insert(communityReviews)
    .values({
      id: newReviewId(),
      itemId: input.id,
      automatedResults: JSON.stringify({ ok: true }),
      path: 'human',
      decision: input.decision,
      reasonCode: input.reason,
      note: input.note?.trim() || null,
      reviewer: input.reviewer,
      createdAt: now,
    })
    .run()
  const after = db.select().from(communityItems).where(eq(communityItems.id, input.id)).get()!
  return { ok: true, item: toView(after) }
}

/** Every decision recorded for an item, kept for the life of the item. */
export function reviewsOf(itemId: string, database?: LearningHubDB) {
  const db = database ?? getDb()
  return db
    .select()
    .from(communityReviews)
    .where(and(eq(communityReviews.itemId, itemId)))
    .orderBy(asc(communityReviews.createdAt))
    .all()
}

/** Every item one author shared, in any state, newest first - the workspace admin list (MKT-502). */
export function itemsByAuthor(author: string, database?: LearningHubDB): ItemView[] {
  const db = database ?? getDb()
  return db
    .select()
    .from(communityItems)
    .where(eq(communityItems.author, author))
    .orderBy(desc(communityItems.updatedAt))
    .all()
    .map(toView)
}

/**
 * Puts an unshared item back for review (MKT-502 rule 6).
 *
 * A restore is not a republish: the item returns to the review queue rather than straight into
 * discovery, so an admin can bring back what was taken down without bypassing the check that
 * applies to everything else. The id, the versions and the usage count are untouched.
 */
export function restoreCommunityItem(
  input: { id: string; author: string },
  now: number,
  database?: LearningHubDB,
): { ok: true; item: ItemView } | { ok: false; error: CommunityError } {
  const db = database ?? getDb()
  const row = db.select().from(communityItems).where(eq(communityItems.id, input.id)).get()
  if (!row) return { ok: false, error: { code: 'not_found' } }
  if (row.author !== input.author) return { ok: false, error: { code: 'not_author' } }
  db.update(communityItems)
    .set({ state: 'pending', updatedAt: now })
    .where(eq(communityItems.id, input.id))
    .run()
  const after = db.select().from(communityItems).where(eq(communityItems.id, input.id)).get()!
  return { ok: true, item: toView(after) }
}
