/**
 * Duplicate row detection (DBS-468).
 *
 * A sweep, run when the user asks for one, never a background scan (rule 1). Two match keys: an
 * exact match on a chosen property, and a fuzzy match on the title, comparing normalized tokens
 * with a similarity threshold the caller can tune (rule 2). Every group carries the reason it was
 * grouped, so the result is never an unexplained pair list (rule 3).
 *
 * Permissions (rule 5): the caller passes the rows it may read, so a sweep can never compare
 * against a row the requester cannot see. This module does no reading of its own.
 */
import { normalizeText } from './operators'
import type { CellValue, DatabaseProperty, DatabaseRow, DatabaseState } from './types'

export const DUPLICATE_LIMITS = {
  /** Token-overlap similarity at which two titles count as the same thing (rule 2). */
  threshold: 0.8,
  /** Tokens longer than this are ignored: a sentence is not a title. */
  maxTokenChars: 40,
  /** A group larger than this is almost certainly a bad key, so it is reported but not offered. */
  maxGroupRows: 100,
} as const

export type DuplicateReason = 'same_value' | 'similar_title'

export interface DuplicateGroup {
  reason: DuplicateReason
  /** The matched value, or the title of the first row for a fuzzy group. */
  key: string
  rowIds: string[]
  /** Token overlap for a fuzzy group, 0 to 1. Absent for an exact match. */
  similarity?: number
}

export interface DuplicateOptions {
  /** Property to match exactly. Null or absent means title-only detection. */
  propertyId?: string | null
  /** Token-overlap threshold for the fuzzy pass (rule 2, tunable per sweep). */
  threshold?: number
}

/** The comparable form of a cell for an exact match, or null when there is nothing to compare. */
export function duplicateKey(property: DatabaseProperty, value: CellValue): string | null {
  if (value === null || value === undefined) return null
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : null
  if (typeof value !== 'string') return null
  // Arabic diacritics are noise in a comparison, and case is noise in any script (rule 3, BLK-431).
  const text = normalizeText(value, { arabicLoose: true })
  return text.length === 0 ? null : text
}

/** Normalized title tokens, with the noise a title comparison should ignore removed. */
export function titleTokens(title: string): string[] {
  return normalizeText(title, { arabicLoose: true })
    .split(/[^\p{L}\p{N}]+/u)
    .filter((token) => token.length > 0 && token.length <= DUPLICATE_LIMITS.maxTokenChars)
}

/** Jaccard overlap of two token sets: shared tokens over all tokens, 0 when either is empty. */
export function tokenOverlap(a: readonly string[], b: readonly string[]): number {
  if (a.length === 0 || b.length === 0) return 0
  const left = new Set(a)
  const right = new Set(b)
  let shared = 0
  for (const token of left) if (right.has(token)) shared += 1
  return shared / (left.size + right.size - shared)
}

/**
 * Groups of rows that probably describe the same thing. Exact matches on the chosen property come
 * first, then fuzzy title matches among rows the exact pass did not already group together.
 */
export function findDuplicates(
  state: DatabaseState,
  options: DuplicateOptions = {},
): DuplicateGroup[] {
  const threshold = options.threshold ?? DUPLICATE_LIMITS.threshold
  const rows = state.rows.filter((row) => row.deletedAt === null)
  const groups: DuplicateGroup[] = []
  const grouped = new Set<string>()

  const property = options.propertyId
    ? state.properties.find((p) => p.id === options.propertyId && p.deletedAt === null)
    : undefined
  if (property) {
    const byKey = new Map<string, string[]>()
    for (const row of rows) {
      const key = duplicateKey(property, row.values[property.id] ?? null)
      if (key === null) continue
      const ids = byKey.get(key)
      if (ids) ids.push(row.id)
      else byKey.set(key, [row.id])
    }
    for (const [key, rowIds] of byKey) {
      if (rowIds.length < 2) continue
      groups.push({ reason: 'same_value', key, rowIds })
      for (const id of rowIds) grouped.add(id)
    }
  }

  // A row can be in an exact group and also resemble a different row's title, so the fuzzy pass
  // considers every row; it only skips a pair that the exact pass already reported together.
  const sameGroup = new Map<string, Set<string>>()
  for (const group of groups)
    for (const id of group.rowIds) {
      const set = sameGroup.get(id) ?? new Set<string>()
      for (const other of group.rowIds) if (other !== id) set.add(other)
      sameGroup.set(id, set)
    }
  const tokens = new Map<string, string[]>()
  for (const row of rows) tokens.set(row.id, titleTokens(row.title))
  const candidates = [...tokens.keys()]
  const used = new Set<string>()
  for (let i = 0; i < candidates.length; i += 1) {
    const first = candidates[i]!
    if (used.has(first)) continue
    const group = [first]
    let best = 0
    for (let j = i + 1; j < candidates.length; j += 1) {
      const second = candidates[j]!
      if (used.has(second)) continue
      if (sameGroup.get(first)?.has(second)) continue
      const similarity = tokenOverlap(tokens.get(first)!, tokens.get(second)!)
      if (similarity >= threshold) {
        group.push(second)
        used.add(second)
        best = Math.max(best, similarity)
      }
    }
    if (group.length < 2) continue
    used.add(first)
    const title = rows.find((r) => r.id === first)?.title ?? ''
    groups.push({
      reason: 'similar_title',
      key: title,
      rowIds: group,
      similarity: Math.round(best * 100) / 100,
    })
  }
  return groups
}
