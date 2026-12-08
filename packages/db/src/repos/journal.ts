/**
 * Journal repository — daily reflection logging, mood tracking, small wins, and AI insights.
 *
 * Implements expressive writing and metacognitive reflection (Pennebaker 1997;
 * Emmons & McCullough 2003) with canonical XP awards (Rule 7).
 */
import { and, desc, eq, gte, lte } from 'drizzle-orm'
import { XP_REWARDS } from '@learning-hub/core/xp'
import { getDb, getRawDb, type LearningHubDB } from '../client'
import { journalEntries } from '../schema'
import { withTransaction } from '../transaction'
import { computeRecordNaturalKey } from '../sync'
import { listTombstones, recordDeletionTombstone } from './sync-meta'
import { awardXp } from './xp'

export type JournalEntryRow = typeof journalEntries.$inferSelect

export interface UpsertJournalInput {
  date: string
  mood?: number | null
  smallWins?: string | null
  gratitude?: string | null
  worryDump?: string | null
  /** Whose entry this is (#7736); omitted by the CLI and MCP, which means the install owner's. */
  userId?: string | null
}

/**
 * The id a journal row belongs to (#7736). `'default'` is the install owner's, which is what
 * `worldUserId(principal)` gives them in the app and what the CLI and MCP write as, since neither has a
 * principal. A row written before the column existed has NULL and belongs to nobody: it is not shown,
 * because nothing on it says who wrote it.
 */
const DEFAULT_JOURNAL_OWNER = 'default'
const ownerOf = (userId?: string | null): string => userId ?? DEFAULT_JOURNAL_OWNER

/**
 * List journal entries within a date range (inclusive), ordered newest first.
 */
export function listJournalEntries(opts: {
  from: string
  to: string
  userId?: string | null
  db?: LearningHubDB
}): JournalEntryRow[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(journalEntries)
    .where(
      and(
        gte(journalEntries.date, opts.from),
        lte(journalEntries.date, opts.to),
        eq(journalEntries.userId, ownerOf(opts.userId)),
      ),
    )
    .orderBy(desc(journalEntries.date))
    .all()
}

/**
 * Get a single journal entry by its calendar day key (YYYY-MM-DD).
 */
export function getJournalEntry(
  date: string,
  opts: { userId?: string | null; db?: LearningHubDB } = {},
): JournalEntryRow | null {
  const db = opts.db ?? getDb()
  const [row] = db
    .select()
    .from(journalEntries)
    .where(and(eq(journalEntries.date, date), eq(journalEntries.userId, ownerOf(opts.userId))))
    .limit(1)
    .all()
  return row ?? null
}

/**
 * List journal entries from `sinceDate` onwards in ascending order (useful for weekly summaries).
 */
export function listJournalEntriesSince(
  sinceDate: string,
  opts: { userId?: string | null; db?: LearningHubDB } = {},
): JournalEntryRow[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(journalEntries)
    .where(
      and(
        gte(journalEntries.date, sinceDate),
        eq(journalEntries.userId, ownerOf(opts.userId)),
      ),
    )
    .all()
    .sort((a, b) => (a.date < b.date ? -1 : 1))
}

/**
 * Search journal entries by text query across smallWins, gratitude, worryDump, and aiInsight.
 */
export function searchJournalEntries(
  query: string,
  opts: { from?: string; to?: string; userId?: string | null; db?: LearningHubDB } = {},
): JournalEntryRow[] {
  const db = opts.db ?? getDb()
  const q = query.toLowerCase()
  let sql = db.select().from(journalEntries).$dynamic()
  sql = sql.where(eq(journalEntries.userId, ownerOf(opts.userId)))
  if (opts.from) sql = sql.where(gte(journalEntries.date, opts.from))
  if (opts.to) sql = sql.where(lte(journalEntries.date, opts.to))
  const allRows = sql.orderBy(desc(journalEntries.date)).all()
  return allRows.filter((r) => {
    return (
      (r.smallWins && r.smallWins.toLowerCase().includes(q)) ||
      (r.gratitude && r.gratitude.toLowerCase().includes(q)) ||
      (r.worryDump && r.worryDump.toLowerCase().includes(q)) ||
      (r.aiInsight && r.aiInsight.toLowerCase().includes(q))
    )
  })
}

/**
 * Sync identity of a journal row: the day AND whose it is (#7775), because two people can journal on
 * the same day. The tombstone a delete leaves carries the same key, so the once-per-day award is once
 * per person per day, and one person's delete no longer suppresses another person's award.
 */
function journalTombstoneKey(date: string, userId: string): string {
  return (
    computeRecordNaturalKey('journal_entries', { date, user_id: userId }) ??
    `date:${date}:owner:${userId}:type:`
  )
}

/**
 * Upsert a daily journal entry, atomically. On first creation for a date, awards canonical XP,
 * unless that date was deleted before: its deletion tombstone is the memory that the day's XP
 * was already paid, so a rewritten day pays 0 and cannot be farmed by delete and rewrite.
 */
export function upsertJournalEntry(
  input: UpsertJournalInput,
  opts: { db?: LearningHubDB; suppressXp?: boolean } = {},
): { entry: JournalEntryRow; created: boolean; xpAwarded: number } {
  return withTransaction((tx) => {
    const owner = ownerOf(input.userId)
    const [existing] = tx
      .select()
      .from(journalEntries)
      .where(and(eq(journalEntries.date, input.date), eq(journalEntries.userId, owner)))
      .limit(1)
      .all()

    if (existing) {
      const [row] = tx
        .update(journalEntries)
        .set({
          mood: input.mood !== undefined ? input.mood : existing.mood,
          smallWins: input.smallWins !== undefined ? input.smallWins : existing.smallWins,
          gratitude: input.gratitude !== undefined ? input.gratitude : existing.gratitude,
          worryDump: input.worryDump !== undefined ? input.worryDump : existing.worryDump,
        })
        .where(eq(journalEntries.id, existing.id))
        .returning()
        .all()
      return { entry: row!, created: false, xpAwarded: 0 }
    }

    const [row] = tx
      .insert(journalEntries)
      .values({
        date: input.date,
        userId: owner,
        mood: input.mood ?? null,
        smallWins: input.smallWins ?? null,
        gratitude: input.gratitude ?? null,
        worryDump: input.worryDump ?? null,
      })
      .returning()
      .all()

    // Canonical XP award (Rule 7), once per calendar day ever: a deleted day keeps its tombstone.
    const key = journalTombstoneKey(input.date, owner)
    const database = opts.db?.$client ?? getRawDb()
    const paidBefore = listTombstones({ tableName: 'journal_entries', database }).some(
      (t) => t.recordKey === key,
    )
    // A back-dated entry (JRA-203) counts as a day but earns no XP: the award belongs
    // to writing on the day, so the caller suppresses it inside the window.
    if (paidBefore || opts.suppressXp) return { entry: row!, created: true, xpAwarded: 0 }
    awardXp(tx, { source: 'journal', meta: { date: input.date } })
    return { entry: row!, created: true, xpAwarded: XP_REWARDS.journal }
  }, opts.db)
}

/**
 * Delete the journal entry for a calendar day and record its sync tombstone in the same
 * transaction, so another device cannot bring the row back. Earned XP is kept, and the
 * tombstone is what makes a later rewrite of the same day pay 0 XP.
 */
export function deleteJournalEntry(
  date: string,
  opts: { userId?: string | null; db?: LearningHubDB } = {},
): { deleted: boolean } {
  return withTransaction((tx) => {
    const owner = ownerOf(opts.userId)
    const res = tx
      .delete(journalEntries)
      .where(and(eq(journalEntries.date, date), eq(journalEntries.userId, owner)))
      .returning()
      .all()
    if (res.length === 0) return { deleted: false }
    recordDeletionTombstone(
      'journal_entries',
      journalTombstoneKey(date, owner),
      opts.db?.$client ?? getRawDb(),
    )
    return { deleted: true }
  }, opts.db)
}

/**
 * Upsert an AI reflection insight for a specific date, creating an empty entry if none exists.
 */
export function setJournalAiInsight(
  date: string,
  insight: string,
  opts: { userId?: string | null; db?: LearningHubDB } = {},
): JournalEntryRow {
  return withTransaction((tx) => {
    const owner = ownerOf(opts.userId)
    const [existing] = tx
      .select()
      .from(journalEntries)
      .where(and(eq(journalEntries.date, date), eq(journalEntries.userId, owner)))
      .limit(1)
      .all()

    if (existing) {
      const [updated] = tx
        .update(journalEntries)
        .set({ aiInsight: insight })
        .where(eq(journalEntries.id, existing.id))
        .returning()
        .all()
      return updated!
    }

    const [created] = tx
      .insert(journalEntries)
      .values({ date, userId: owner, aiInsight: insight })
      .returning()
      .all()
    return created!
  }, opts.db)
}
