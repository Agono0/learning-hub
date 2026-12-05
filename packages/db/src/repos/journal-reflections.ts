import { and, asc, eq } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { journalReflections, type JournalReflectionRow } from '../schema'

/**
 * Weekly journal reflections (JRA-602): the answer a learner writes under one of the
 * three prompts a week shows. Keyed by week start and prompt position, so a week has
 * at most one answer per prompt and the answer travels with the question it answered.
 *
 * A skipped prompt leaves no row; emptying an answer removes its row instead of
 * storing a blank one, so "answered" and "skipped" never look the same.
 */

// The row type lives on schema.ts, which `index.ts` already re-exports; exporting it
// again from this repo would make `export * from './schema'` and `export * from './repos'`
// ambiguous (TS2308).

export interface SaveReflectionInput {
  weekStart: string
  promptIndex: number
  promptText: string
  answer: string
}

/** Answers stored for one week, in prompt order. */
export function listJournalReflections(
  weekStart: string,
  opts: { db?: LearningHubDB } = {},
): JournalReflectionRow[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(journalReflections)
    .where(eq(journalReflections.weekStart, weekStart))
    .orderBy(asc(journalReflections.promptIndex))
    .all()
}

/** One answer, or null when that prompt was skipped. */
export function getJournalReflection(
  weekStart: string,
  promptIndex: number,
  opts: { db?: LearningHubDB } = {},
): JournalReflectionRow | null {
  const db = opts.db ?? getDb()
  const [row] = db
    .select()
    .from(journalReflections)
    .where(
      and(
        eq(journalReflections.weekStart, weekStart),
        eq(journalReflections.promptIndex, promptIndex),
      ),
    )
    .limit(1)
    .all()
  return row ?? null
}

/**
 * Write the answer for one prompt of one week. An answer that is empty after trimming
 * deletes the row and reports `removed: true`, so clearing a box is the same act as
 * skipping the prompt. The prompt text is refreshed on every write, so an answer keeps
 * the wording it was written under.
 */
export function saveJournalReflection(
  input: SaveReflectionInput,
  opts: { db?: LearningHubDB; now?: Date } = {},
): { row: JournalReflectionRow | null; removed: boolean } {
  const db = opts.db ?? getDb()
  const answer = input.answer.trim()
  if (answer === '') {
    return { row: null, removed: deleteJournalReflection(input.weekStart, input.promptIndex, opts) }
  }
  const now = (opts.now ?? new Date()).toISOString()
  const [row] = db
    .insert(journalReflections)
    .values({
      weekStart: input.weekStart,
      promptIndex: input.promptIndex,
      promptText: input.promptText.trim(),
      answer,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [journalReflections.weekStart, journalReflections.promptIndex],
      set: { promptText: input.promptText.trim(), answer, updatedAt: now },
    })
    .returning()
    .all()
  return { row: row ?? null, removed: false }
}

/** Remove one answer. True when a row was removed. */
export function deleteJournalReflection(
  weekStart: string,
  promptIndex: number,
  opts: { db?: LearningHubDB } = {},
): boolean {
  const db = opts.db ?? getDb()
  const gone = db
    .delete(journalReflections)
    .where(
      and(
        eq(journalReflections.weekStart, weekStart),
        eq(journalReflections.promptIndex, promptIndex),
      ),
    )
    .returning({ id: journalReflections.id })
    .all()
  return gone.length > 0
}
