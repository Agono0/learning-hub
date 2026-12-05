/**
 * A deck's weekly pattern of normal, lighter and rest days (spec 10.84 LWD-001 to LWD-003).
 *
 * The pattern is one JSON column on the deck. Reading validates what is stored, so a hand-edited or
 * older row falls back to the default week rather than breaking the queue. Writing stores only a
 * pattern that passed the core rules; no card row is ever changed here.
 */
import { eq } from 'drizzle-orm'
import {
  defaultWeeklyPattern,
  parseWeeklyPattern,
  type WeeklyPattern,
} from '@learning-hub/core/decks/weekly-pattern'
import { getDb, type LearningHubDB } from '../client'
import { decks } from '../schema'

export interface DeckWeeklyPatternRow {
  deckId: number
  /** The deck's daily review limit, or null when the deck has none. */
  cap: number | null
  pattern: WeeklyPattern
  /** True when the deck has never set a pattern, so the default week applies. */
  isDefault: boolean
}

function parseStored(raw: string | null): WeeklyPattern | null {
  if (raw === null) return null
  try {
    const result = parseWeeklyPattern(JSON.parse(raw))
    return result.ok ? result.pattern : null
  } catch {
    return null
  }
}

/** The deck's pattern and limit, or null when there is no such deck. */
export function readDeckWeeklyPattern(
  deckId: number,
  options: { database?: LearningHubDB } = {},
): DeckWeeklyPatternRow | null {
  const db = options.database ?? getDb()
  const [row] = db
    .select({ cap: decks.maxReviewsPerDay, raw: decks.weeklyPattern })
    .from(decks)
    .where(eq(decks.id, deckId))
    .limit(1)
    .all()
  if (!row) return null
  const stored = parseStored(row.raw ?? null)
  return {
    deckId,
    cap: row.cap ?? null,
    pattern: stored ?? defaultWeeklyPattern(),
    isDefault: stored === null,
  }
}

/**
 * Store a pattern, or clear it with null. Returns null when there is no such deck. A pattern that is
 * all normal is stored as null, so "the default week" has one representation.
 */
export function setDeckWeeklyPattern(
  deckId: number,
  pattern: WeeklyPattern | null,
  options: { database?: LearningHubDB } = {},
): DeckWeeklyPatternRow | null {
  const db = options.database ?? getDb()
  const isDefault = pattern === null || pattern.every((mark) => mark === 'normal')
  const stored = isDefault ? null : JSON.stringify(pattern)
  const updated = db
    .update(decks)
    .set({ weeklyPattern: stored })
    .where(eq(decks.id, deckId))
    .returning({ id: decks.id })
    .all()[0]
  if (!updated) return null
  return readDeckWeeklyPattern(deckId, options)
}
