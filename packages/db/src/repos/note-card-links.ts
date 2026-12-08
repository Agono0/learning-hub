/**
 * Note ↔ card links that outlived the row on the other side (spec 22.9 REL-1001).
 *
 * `cards.note_id`, `cards.bullet_id` and `note_bullets.card_id` are the three columns the note and
 * card features use to point at each other. None is a foreign key, so SQLite never refuses a
 * delete that leaves one behind, and neither delete path clears the other side: `deleteNote`
 * removes the note and its bullets, the card routes remove cards. The read here is bounded and
 * reports whether it stopped at the limit; the repair clears the dead pointer and keeps the row,
 * because the row is the person's data.
 *
 * Nothing here runs on a read path the person is waiting on: the check is two indexed lookups and
 * the repair is one transaction, and both are only reached from the diagnostics screen or a job.
 */
import { and, eq, inArray, isNotNull, isNull } from 'drizzle-orm'
import type { ContentScope } from './content-scope'
import { inCurriculumWorkspace } from './curriculum-scope'
import {
  NOTE_CARD_LINK_LIMIT,
  planNoteCardLinkRepair,
  summarizeNoteCardLinks,
  type NoteCardLinkFindings,
  type NoteCardLinkRepairPlan,
  type NoteCardLinkSummary,
} from '@learning-hub/core/integrity'
import { getDb, type LearningHubDB } from '../client'
import { cards, noteBullets, notes } from '../schema'
import { withTransaction, type Transaction } from '../transaction'

/** Ids only, capped at `limit`, plus whether a read hit the cap. */
export function findDanglingNoteCardLinks(
  database: LearningHubDB = getDb(),
  limit: number = NOTE_CARD_LINK_LIMIT,
  scope?: ContentScope,
): NoteCardLinkFindings {
  const cap = Math.max(0, Math.floor(limit))
  const read = cap + 1
  const cardsWithoutNote = database
    .select({ id: cards.id })
    .from(cards)
    .leftJoin(notes, eq(cards.noteId, notes.id))
    .where(
      and(
        isNotNull(cards.noteId),
        isNull(notes.id),
        scope ? inCurriculumWorkspace(cards.workspaceId, scope.workspaceId) : undefined,
      ),
    )
    .limit(read)
    .all()
    .map((row) => row.id)
  const cardsWithoutBullet = database
    .select({ id: cards.id })
    .from(cards)
    .leftJoin(noteBullets, eq(cards.bulletId, noteBullets.id))
    .where(
      and(
        isNotNull(cards.bulletId),
        isNull(noteBullets.id),
        scope ? inCurriculumWorkspace(cards.workspaceId, scope.workspaceId) : undefined,
      ),
    )
    .limit(read)
    .all()
    .map((row) => row.id)
  const bulletsWithoutCard = database
    .select({ id: noteBullets.id })
    .from(noteBullets)
    .leftJoin(cards, eq(noteBullets.cardId, cards.id))
    .where(and(isNotNull(noteBullets.cardId), isNull(cards.id)))
    .limit(read)
    .all()
    .map((row) => row.id)
  const capped = (ids: number[]) => ids.slice(0, cap)
  return {
    cardsWithoutNote: capped(cardsWithoutNote),
    cardsWithoutBullet: capped(cardsWithoutBullet),
    bulletsWithoutCard: capped(bulletsWithoutCard),
    reachedLimit:
      cardsWithoutNote.length > cap ||
      cardsWithoutBullet.length > cap ||
      bulletsWithoutCard.length > cap,
  }
}

export function countDanglingNoteCardLinks(
  database: LearningHubDB = getDb(),
  limit: number = NOTE_CARD_LINK_LIMIT,
): NoteCardLinkSummary {
  return summarizeNoteCardLinks(findDanglingNoteCardLinks(database, limit))
}

/**
 * The three writers use these inside their own transaction, so a delete and the clear it implies
 * cannot land apart. Each returns the number of rows it changed.
 */

/** A note is going: its cards stop naming it and stop naming its bullets. */
export function clearCardNoteLinksForNote(tx: Transaction, noteId: number): number {
  const byNote = tx
    .update(cards)
    .set({ noteId: null })
    .where(eq(cards.noteId, noteId))
    .run().changes
  const byBullet = tx
    .update(cards)
    .set({ bulletId: null })
    .where(
      inArray(
        cards.bulletId,
        tx.select({ id: noteBullets.id }).from(noteBullets).where(eq(noteBullets.noteId, noteId)),
      ),
    )
    .run().changes
  return byNote + byBullet
}

/** Cards are going one by one: the bullets that became them stop naming them. */
export function clearNoteBulletCardLinksForCards(
  tx: Transaction,
  cardIds: readonly number[],
  now: string = new Date().toISOString(),
): number {
  if (cardIds.length === 0) return 0
  return tx
    .update(noteBullets)
    .set({ cardId: null, updatedAt: now })
    .where(inArray(noteBullets.cardId, [...cardIds]))
    .run().changes
}

/** A deck is going with all its cards: the bullets that became one of them stop naming it. */
export function clearNoteBulletCardLinksForDeck(
  tx: Transaction,
  deckId: number,
  now: string = new Date().toISOString(),
): number {
  return tx
    .update(noteBullets)
    .set({ cardId: null, updatedAt: now })
    .where(
      inArray(
        noteBullets.cardId,
        tx.select({ id: cards.id }).from(cards).where(eq(cards.deckId, deckId)),
      ),
    )
    .run().changes
}

export interface NoteCardLinkRepairResult {
  readonly before: NoteCardLinkFindings
  readonly after: NoteCardLinkFindings
  readonly plan: NoteCardLinkRepairPlan
  /** Rows the database actually changed, which a cap can leave below the plan's length. */
  readonly clearedCards: number
  readonly clearedBullets: number
}

/**
 * Apply the plan in one transaction and re-run the check afterwards, so the caller reports the
 * count it measured rather than the count it hoped for (REL-1004 rule 4). The scope reaches both
 * reads, so the set it planned over and the set it reports after are the same question asked twice.
 */
export function repairDanglingNoteCardLinks(
  database: LearningHubDB = getDb(),
  limit: number = NOTE_CARD_LINK_LIMIT,
  /**
   * Whose rows to repair (#7089). Omitted means the whole install, which is what a maintenance run
   * and a test ask for; the diagnostics route passes the caller's scope so the screen and the
   * button on it cannot disagree. It reaches the card half of the findings only: `note_bullets`
   * carries no workspace column, so `bulletsWithoutCard` is the install's whatever scope is passed,
   * and a bullet naming a card that is gone is cleared either way.
   */
  scope?: ContentScope,
): NoteCardLinkRepairResult {
  const before = findDanglingNoteCardLinks(database, limit, scope)
  const plan = planNoteCardLinkRepair(before, limit)
  let clearedCards = 0
  let clearedBullets = 0
  if (plan.cardIds.length > 0 || plan.bulletIds.length > 0) {
    const now = new Date().toISOString()
    withTransaction((tx) => {
      if (plan.cardIds.length > 0) {
        clearedCards = tx
          .update(cards)
          .set({ noteId: null, bulletId: null })
          .where(inArray(cards.id, [...plan.cardIds]))
          .run().changes
      }
      if (plan.bulletIds.length > 0) {
        clearedBullets = tx
          .update(noteBullets)
          .set({ cardId: null, updatedAt: now })
          .where(inArray(noteBullets.id, [...plan.bulletIds]))
          .run().changes
      }
    }, database)
  }
  return {
    before,
    after: findDanglingNoteCardLinks(database, limit, scope),
    plan,
    clearedCards,
    clearedBullets,
  }
}
