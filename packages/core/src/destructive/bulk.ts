/**
 * @file bulk.ts
 * @description Bulk delete and move, made checkable before it runs (spec 16.55 CNF-003).
 *
 * A bulk action is the one place where a slip is expensive: one tap on a wrong selection is not one
 * item gone, it is two hundred. The reader needs to see how many, recognise a few of them, and have a
 * short window to take it back, before anything is gone for good.
 *
 * This module is pure: the summary a confirmation shows, the limit per action, the undo window, and
 * the progress line while it runs. The wording comes from the catalog lane
 * `packages/core/src/i18n/catalogs/lanes/a16-destructive.ts`.
 */

import type { Translator } from '../i18n'

/** The most items one bulk action may touch (rule 4). Past it the reader narrows the selection. */
export const BULK_LIMIT = 500

/** How long undo stays available after a bulk action (rule 3). */
export const BULK_UNDO_MS = 30_000

/** How many names the confirmation shows before it summarises the rest (rule 2). */
export const BULK_SAMPLE_SIZE = 5

/** What the confirmation shows before a bulk action runs. */
export interface BulkSummary {
  /** How many items the action would touch (rule 1). */
  count: number
  /** The first few names, so the reader can recognise what they selected (rule 2). */
  sample: string[]
  /** How many are not named, which is zero when the whole selection fits in the sample. */
  unnamed: number
  /** True when the action is too large to run as it stands (rule 4). */
  overLimit: boolean
  /** The line the confirmation shows. */
  text: string
}

/**
 * The summary a bulk action shows before it runs (rules 1, 2 and 4).
 *
 * The count is always there, even when the sample names every item, because the number is what the
 * reader is agreeing to.
 */
export function bulkSummary(
  names: readonly string[],
  t: Translator,
  limit: number = BULK_LIMIT,
): BulkSummary {
  const count = names.length
  const sample = names.slice(0, BULK_SAMPLE_SIZE)
  const unnamed = Math.max(0, count - sample.length)
  const overLimit = count > limit
  // The numbers go into the message as numbers: the translator formats an argument it receives as a
  // number with the reader's numerals and grouping, and leaves a pre-formatted string alone.
  const text = overLimit
    ? t.t('destructive.bulk.overLimit', { count, limit })
    : t.t('destructive.bulk.summary', { count })
  return { count, sample, unnamed, overLimit, text }
}

/** True when the action may run: something is selected and it is not past the limit (rule 4). */
export function bulkAllowed(count: number, limit: number = BULK_LIMIT): boolean {
  return count > 0 && count <= limit
}

/** Whether undo is still available, given when the action ran (rule 3). */
export function canUndo(
  startedAtMs: number,
  nowMs: number,
  windowMs: number = BULK_UNDO_MS,
): boolean {
  const elapsed = nowMs - startedAtMs
  return elapsed >= 0 && elapsed < windowMs
}

/** The progress line while a bulk action runs (rule 5), as a count rather than a spinner. */
export function bulkProgress(done: number, total: number, t: Translator): string {
  const safeTotal = Math.max(0, total)
  const safeDone = Math.min(Math.max(0, done), safeTotal)
  return t.t('destructive.bulk.progress', { done: safeDone, total: safeTotal })
}
