/**
 * Quotes repository — motivational quotes (seeded or user-added) with historical context,
 * daily deterministic selection (Ryan & Deci's SDT autonomy/motivation), and favorites.
 */
import { desc, eq, inArray, lt } from 'drizzle-orm'
import {
  dailyQuote,
  normaliseQuoteSource,
  normaliseQuoteTags,
  quoteDuplicateKey,
  type QuoteLike,
} from '@learning-hub/core/quotes'
import { dayKey } from '@learning-hub/core/streaks'
import { pendingKeyChangeTombstone, pendingTombstone } from '../sync'
import { getDb, type LearningHubDB } from '../client'
import { goals, goalsQuotes, quoteOfDay, quotes } from '../schema'
import { withTransaction } from '../transaction'

export type QuoteRow = typeof quotes.$inferSelect
export type { QuoteLike }

export interface CreateQuoteInput {
  /**
   * The workspace this quote belongs to (#8327). `null` is the install's own library, which is what a
   * single-device install holds and what every row written before this column was filled holds; the
   * caller that has no workspace to name passes nothing and gets the same answer. The scope is the
   * caller's, never the body's.
   */
  workspaceId?: string | null
  text: string
  author: string
  context?: string | null
  tags?: string[]
  isUserAdded?: boolean
  favorite?: boolean
  language?: string
  /** Where it came from (QTS-603): trimmed, capped at QUOTE_SOURCE_MAX, null when empty. */
  source?: string | null
  /** daily | weekly | manual (QTS-603); the column defaults to 'daily'. */
  rotation?: string
  hidden?: boolean
  createdAt?: string
}

export interface PatchQuoteInput {
  favorite?: boolean
  text?: string
  author?: string
  context?: string | null
  tags?: string[]
  hidden?: boolean
  language?: string
  source?: string | null
  rotation?: string
}

/**
 * List quotes with optional tag and text search filtering.
 */
export function listQuotes(
  opts: {
    tag?: string | null
    search?: string | null
    limit?: number
    /** Only quotes in this language (QTS-603). */
    language?: string | null
    /** Hidden quotes are listed by default so the library can unhide them; picks pass false. */
    includeHidden?: boolean
    db?: LearningHubDB
  } = {},
): { quotes: QuoteRow[]; total: number } {
  const db = opts.db ?? getDb()
  const rows = db.select().from(quotes).orderBy(desc(quotes.createdAt)).all()

  const tag = opts.tag?.trim()
  const q = opts.search?.toLowerCase().trim()

  const language = opts.language?.trim().toLowerCase()
  const includeHidden = opts.includeHidden ?? true

  const filtered = rows.filter((r) => {
    if (!includeHidden && r.hidden) return false
    if (language && r.language !== language) return false
    if (tag && !(r.tags ?? []).includes(tag)) return false
    if (q && !`${r.text} ${r.author}`.toLowerCase().includes(q)) return false
    return true
  })

  if (opts.limit && opts.limit > 0) {
    return { quotes: filtered.slice(0, opts.limit), total: rows.length }
  }

  return { quotes: filtered, total: rows.length }
}

/**
 * Get a single quote by id.
 */
export function getQuote(id: number, opts: { db?: LearningHubDB } = {}): QuoteRow | null {
  const db = opts.db ?? getDb()
  const [row] = db.select().from(quotes).where(eq(quotes.id, id)).limit(1).all()
  return row ?? null
}

/**
 * Select a deterministic daily quote based on the client date. `filtered` is true only when a
 * tag or search was requested and matched something; with no match the pick falls back to the
 * whole library and `filtered` is false.
 */
export function getDailyQuote(
  opts: {
    date?: string
    tag?: string | null
    search?: string | null
    language?: string | null
    db?: LearningHubDB
  } = {},
): { quote: QuoteRow | null; date: string; filtered: boolean } {
  const db = opts.db ?? getDb()
  const date = opts.date ?? dayKey(new Date())
  const requested = Boolean(opts.tag?.trim() || opts.search?.trim())
  // The plain daily pick is stored per day key (QTS-505), so adding, deleting or syncing a quote
  // mid-day cannot change it. A filtered or language-scoped request is a different question and
  // is never stored. A stored quote that was deleted or hidden since is replaced.
  const plain = !requested && !opts.language?.trim()
  if (plain) {
    const [stored] = db.select().from(quoteOfDay).where(eq(quoteOfDay.dayKey, date)).limit(1).all()
    if (stored) {
      const kept = getQuote(stored.quoteId, { db })
      if (kept && !kept.hidden) return { quote: kept, date, filtered: false }
    }
  }
  // Hidden quotes never enter the daily pool (QTS-603). A language that matches nothing falls
  // back to the whole visible library, the same way a tag or search with no match does.
  const { quotes: filtered } = listQuotes({
    tag: opts.tag,
    search: opts.search,
    language: opts.language,
    includeHidden: false,
    db,
  })

  const matched = (requested || Boolean(opts.language?.trim())) && filtered.length > 0
  const pool = filtered.length > 0 ? filtered : listQuotes({ includeHidden: false, db }).quotes
  if (pool.length === 0) return { quote: null, date, filtered: false }

  try {
    const selected = dailyQuote(pool, date) as QuoteRow | undefined
    if (plain && selected) {
      const now = Date.now()
      db.insert(quoteOfDay)
        .values({ dayKey: date, quoteId: selected.id, createdAt: now })
        .onConflictDoUpdate({
          target: quoteOfDay.dayKey,
          set: { quoteId: selected.id, createdAt: now },
        })
        .run()
      // A month of picks is plenty for a back-dated lookup; older rows are dropped on write.
      db.delete(quoteOfDay)
        .where(lt(quoteOfDay.createdAt, now - 30 * 24 * 60 * 60 * 1000))
        .run()
    }
    return { quote: selected ?? null, date, filtered: matched }
  } catch {
    return { quote: null, date, filtered: false }
  }
}

/**
 * Select a random quote from the library.
 */
export function getRandomQuote(
  opts: {
    tag?: string | null
    search?: string | null
    language?: string | null
    db?: LearningHubDB
  } = {},
): QuoteRow | null {
  const { quotes: filtered } = listQuotes({ ...opts, includeHidden: false })
  if (filtered.length === 0) return null
  return filtered[Math.floor(Math.random() * filtered.length)] ?? null
}

/**
 * The stored quote with the same text and author, ignoring case, spacing at the edges and runs
 * of white space (QTS-302). `exceptId` skips the row being edited.
 */
export function findDuplicateQuote(
  text: string,
  author: string,
  opts: { exceptId?: number; db?: LearningHubDB } = {},
): QuoteRow | null {
  const db = opts.db ?? getDb()
  const key = quoteDuplicateKey(text, author)
  const rows = db.select().from(quotes).all()
  return (
    rows.find((r) => r.id !== opts.exceptId && quoteDuplicateKey(r.text, r.author) === key) ?? null
  )
}

/**
 * Create a new quote.
 */
export function createQuote(input: CreateQuoteInput, opts: { db?: LearningHubDB } = {}): QuoteRow {
  const db = opts.db ?? getDb()
  const [created] = db
    .insert(quotes)
    .values({
      workspaceId: input.workspaceId ?? null,
      text: input.text.trim(),
      author: input.author.trim(),
      context: input.context?.trim() || null,
      tags: normaliseQuoteTags(input.tags),
      isUserAdded: input.isUserAdded ?? true,
      favorite: input.favorite ?? false,
      ...(input.language !== undefined ? { language: input.language } : {}),
      ...(input.source !== undefined ? { source: normaliseQuoteSource(input.source) } : {}),
      ...(input.rotation !== undefined ? { rotation: input.rotation } : {}),
      language: input.language?.trim().toLowerCase() || 'en',
      hidden: input.hidden ?? false,
      createdAt: input.createdAt ?? new Date().toISOString(),
    })
    .returning()
    .all()

  return created!
}

/**
 * Update an existing quote (toggle favorite, edit text/tags).
 */
export function updateQuote(
  id: number,
  patch: PatchQuoteInput,
  opts: { db?: LearningHubDB } = {},
): QuoteRow | null {
  const db = opts.db ?? getDb()
  const values: Partial<typeof quotes.$inferInsert> = {}

  if (patch.favorite !== undefined) values.favorite = patch.favorite
  if (patch.language !== undefined) values.language = patch.language
  if (patch.source !== undefined) values.source = normaliseQuoteSource(patch.source)
  if (patch.rotation !== undefined) values.rotation = patch.rotation
  if (patch.text !== undefined) values.text = patch.text.trim()
  if (patch.author !== undefined) values.author = patch.author.trim()
  if (patch.context !== undefined) values.context = patch.context?.trim() || null
  if (patch.tags !== undefined) values.tags = normaliseQuoteTags(patch.tags)
  if (patch.hidden !== undefined) values.hidden = patch.hidden
  if (patch.language !== undefined) values.language = patch.language.trim().toLowerCase() || 'en'

  // An edit that changes the text or the author changes the row's natural key: tombstone the old
  // key so the other devices follow the edit instead of keeping the stale row (LSYN-006/LSYN-020).
  const commitKeyChange = pendingKeyChangeTombstone('quotes', id, db.$client)
  const [updated] = db.update(quotes).set(values).where(eq(quotes.id, id)).returning().all()
  if (updated) commitKeyChange(updated as unknown as Record<string, unknown>)
  return updated ?? null
}

/**
 * Delete a quote by id. In the same transaction it removes the quote's goal pins and clears
 * `goals.quote_id` on any goal that featured it, so no goal points at a missing quote.
 */
export function deleteQuote(id: number, opts: { db?: LearningHubDB } = {}): boolean {
  const commit = pendingTombstone('quotes', id, opts.db)
  const ok = withTransaction((tx) => {
    tx.delete(goalsQuotes).where(eq(goalsQuotes.quoteId, id)).run()
    tx.update(goals).set({ quoteId: null }).where(eq(goals.quoteId, id)).run()
    const res = tx.delete(quotes).where(eq(quotes.id, id)).run()
    return (res.changes ?? 0) > 0
  }, opts.db)
  if (ok) commit()
  return ok
}

/**
 * The quotes pinned to a goal (QTS-401), newest pin last. Pins whose quote no longer exists are
 * left out, so a caller never sees a missing row. The featured `goals.quote_id` is not included;
 * the goal screen decides precedence (pins first, then the featured quote, then the daily quote).
 */
export function listQuotesForGoal(goalId: number, opts: { db?: LearningHubDB } = {}): QuoteRow[] {
  const db = opts.db ?? getDb()
  const pins = db
    .select({ quoteId: goalsQuotes.quoteId })
    .from(goalsQuotes)
    .where(eq(goalsQuotes.goalId, goalId))
    .all()
  if (pins.length === 0) return []
  const ids = pins.map((p) => p.quoteId)
  const rows = db.select().from(quotes).where(inArray(quotes.id, ids)).all()
  const byId = new Map(rows.map((r) => [r.id, r]))
  return ids.map((id) => byId.get(id)).filter((r): r is QuoteRow => r !== undefined)
}
