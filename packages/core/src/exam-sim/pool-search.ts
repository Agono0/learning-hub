/**
 * Exam simulator: searching the question bank in Arabic (spec 24, ARE-067).
 *
 * The learner types a word the way they type it, and finds the question that
 * wrote it another way: alef variants, teh marbuta, harakat and tatweel all
 * fold, through the same folds the grader uses. Search never changes what is
 * stored; it returns the original text plus the range to highlight.
 */

import { findArabic } from '../i18n/arabic-text'

export interface PoolQuestion {
  id: string
  stem: string
  /** Optional answer options, searched after the stem. */
  options?: readonly string[]
  tags?: readonly string[]
  /** Free-form difficulty band the bank already stores. */
  difficulty?: string | null
}

export interface PoolSearchFilters {
  tags?: readonly string[]
  difficulty?: string | null
}

export type PoolMatchField = 'stem' | 'option' | 'tag'

export interface PoolSearchHit {
  id: string
  field: PoolMatchField
  /** Index into the question's options when the match is an option. */
  optionIndex: number | null
  /** The original text the query was found in, unfolded. */
  text: string
  /** The range to highlight in `text`, in original offsets. */
  range: { start: number; end: number }
  /** 2 for a stem or tag match, 1 for an option match. */
  rank: number
}

function matchesFilters(question: PoolQuestion, filters: PoolSearchFilters): boolean {
  if (filters.difficulty && (question.difficulty ?? '') !== filters.difficulty) return false
  if (filters.tags && filters.tags.length > 0) {
    const own = new Set((question.tags ?? []).map((tag) => tag.trim().toLowerCase()))
    if (!filters.tags.every((tag) => own.has(tag.trim().toLowerCase()))) return false
  }
  return true
}

/**
 * Searches the pool. An empty query lists every question that passes the
 * filters, in the order given, with no hit attached. Otherwise one hit per
 * question: the stem wins over a tag, and a tag over an option, so the list is
 * ordered by how directly the question answers the query.
 */
export function searchPool(
  questions: readonly PoolQuestion[],
  query: string,
  filters: PoolSearchFilters = {},
): PoolSearchHit[] {
  const trimmed = query.trim()
  const hits: PoolSearchHit[] = []
  for (const question of questions) {
    if (!matchesFilters(question, filters)) continue
    if (trimmed === '') {
      hits.push({
        id: question.id,
        field: 'stem',
        optionIndex: null,
        text: question.stem,
        range: { start: 0, end: 0 },
        rank: 0,
      })
      continue
    }
    const stemRange = findArabic(question.stem, trimmed)
    if (stemRange) {
      hits.push({
        id: question.id,
        field: 'stem',
        optionIndex: null,
        text: question.stem,
        range: stemRange,
        rank: 2,
      })
      continue
    }
    const tag = (question.tags ?? []).find((candidate) => findArabic(candidate, trimmed) !== null)
    if (tag !== undefined) {
      hits.push({
        id: question.id,
        field: 'tag',
        optionIndex: null,
        text: tag,
        range: findArabic(tag, trimmed)!,
        rank: 2,
      })
      continue
    }
    const options = question.options ?? []
    let optionHit: PoolSearchHit | null = null
    for (let index = 0; index < options.length; index += 1) {
      const option = options[index]!
      const range = findArabic(option, trimmed)
      if (range) {
        optionHit = {
          id: question.id,
          field: 'option',
          optionIndex: index,
          text: option,
          range,
          rank: 1,
        }
        break
      }
    }
    if (optionHit) hits.push(optionHit)
  }
  return hits
}

/** Convenience: the ids of the questions a search finds, in ranked order. */
export function searchPoolIds(
  questions: readonly PoolQuestion[],
  query: string,
  filters: PoolSearchFilters = {},
): string[] {
  return searchPool(questions, query, filters).map((hit) => hit.id)
}
