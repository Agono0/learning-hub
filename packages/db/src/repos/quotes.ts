/**
 * Quotes repository — motivational quotes (seeded or user-added) with historical context,
 * daily deterministic selection (Ryan & Deci's SDT autonomy/motivation), and favorites.
 */
import { desc, eq } from 'drizzle-orm'
import { dailyQuote, dayKey, type QuoteLike } from '@learning-hub/core'
import { pendingTombstone } from '../sync'
import { getDb, type LearningHubDB } from '../index'
import { goals, goalsQuotes, quotes } from '../schema'
import { withTransaction } from '../transaction'

export type QuoteRow = typeof quotes.$inferSelect
export type { QuoteLike }

export interface CreateQuoteInput {
  text: string
  author: string
  context?: string | null
  tags?: string[]
  isUserAdded?: boolean
  favorite?: boolean
  createdAt?: string
}

export interface PatchQuoteInput {
  favorite?: boolean
  text?: string
  author?: string
  context?: string | null
  tags?: string[]
}

/**
 * List quotes with optional tag and text search filtering.
 */
export function listQuotes(
  opts: {
    tag?: string | null
    search?: string | null
    limit?: number
    db?: LearningHubDB
  } = {},
): { quotes: QuoteRow[]; total: number } {
  const db = opts.db ?? getDb()
  const rows = db.select().from(quotes).orderBy(desc(quotes.createdAt)).all()

  const tag = opts.tag?.trim()
  const q = opts.search?.toLowerCase().trim()

  const filtered = rows.filter((r) => {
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
    db?: LearningHubDB
  } = {},
): { quote: QuoteRow | null; date: string; filtered: boolean } {
  const db = opts.db ?? getDb()
  const date = opts.date ?? dayKey(new Date())
  const requested = Boolean(opts.tag?.trim() || opts.search?.trim())
  const { quotes: filtered, total } = listQuotes({
    tag: opts.tag,
    search: opts.search,
    db,
  })

  if (total === 0) return { quote: null, date, filtered: false }
  const matched = requested && filtered.length > 0
  const pool = filtered.length > 0 ? filtered : listQuotes({ db }).quotes
  if (pool.length === 0) return { quote: null, date, filtered: false }

  try {
    const selected = dailyQuote(pool, date)
    return { quote: (selected as QuoteRow) ?? null, date, filtered: matched }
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
    db?: LearningHubDB
  } = {},
): QuoteRow | null {
  const { quotes: filtered } = listQuotes(opts)
  if (filtered.length === 0) return null
  return filtered[Math.floor(Math.random() * filtered.length)] ?? null
}

/**
 * Create a new quote.
 */
export function createQuote(input: CreateQuoteInput, opts: { db?: LearningHubDB } = {}): QuoteRow {
  const db = opts.db ?? getDb()
  const [created] = db
    .insert(quotes)
    .values({
      text: input.text.trim(),
      author: input.author.trim(),
      context: input.context?.trim() || null,
      tags: input.tags ?? [],
      isUserAdded: input.isUserAdded ?? true,
      favorite: input.favorite ?? false,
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
  if (patch.text !== undefined) values.text = patch.text.trim()
  if (patch.author !== undefined) values.author = patch.author.trim()
  if (patch.context !== undefined) values.context = patch.context?.trim() || null
  if (patch.tags !== undefined) values.tags = patch.tags

  const [updated] = db.update(quotes).set(values).where(eq(quotes.id, id)).returning().all()
  return updated ?? null
}

/**
 * Delete a quote by id. In the same transaction it removes the quote's goal pins and clears
 * `goals.quote_id` on any goal that featured it, so no goal points at a missing quote.
 */
export function deleteQuote(id: number, opts: { db?: LearningHubDB } = {}): boolean {
  const commit = pendingTombstone('quotes', id, Boolean(opts.db))
  const ok = withTransaction((tx) => {
    tx.delete(goalsQuotes).where(eq(goalsQuotes.quoteId, id)).run()
    tx.update(goals).set({ quoteId: null }).where(eq(goals.quoteId, id)).run()
    const res = tx.delete(quotes).where(eq(quotes.id, id)).run()
    return (res.changes ?? 0) > 0
  }, opts.db)
  if (ok) commit()
  return ok
}
