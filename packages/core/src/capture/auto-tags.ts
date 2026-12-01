/**
 * Auto tags from patterns (spec 17.25 RLS-003).
 *
 * A pattern is a plain string or a list of strings or numbers, for example a course code such as
 * "CS101". When a capture's text contains one, its tag is added and marked `auto`. No model
 * service is involved: this is substring matching on folded text, so Arabic and Latin text both
 * work (pattern matching uses the Arabic fold, ARB-001). A tag the person removed from an item
 * stays removed for that item: the caller keeps the removed tags per item and passes them in.
 * Patterns belong to one user; nothing here knows other users exist.
 *
 * Pure. Storage of patterns and removals is the caller's.
 */
import { normalizeArabic } from '../i18n/arabic-text'

/** One pattern: any of these strings or numbers in the text adds the tag. */
export interface AutoTagPattern {
  /** Stable id, the key the caller stores removals against. */
  id: string
  tag: string
  /** Strings or numbers. Numbers match as their digits, so 101 matches "CS101" and "١٠١". */
  matches: (string | number)[]
  enabled: boolean
}

export const MAX_PATTERNS = 50
export const MAX_MATCHES_PER_PATTERN = 20
export const MAX_PATTERN_LENGTH = 60
export const MAX_TAG_LENGTH = 40

export interface AutoTagInput {
  text: string
  /** Tags already on the item, manual or auto. A tag is never added twice. */
  existingTags: readonly string[]
  /** Tags the person removed from this item. They stay removed (rule 4). Compared folded. */
  removedTags: readonly string[]
}

export interface AutoTagHit {
  patternId: string
  tag: string
  /** Always true: auto tags are marked auto (rule 3). */
  auto: true
}

/** Fold a string for matching: Arabic fold, lowercase, Arabic digits to Western. */
export function foldForMatch(s: string): string {
  return normalizeArabic(s)
}

const sameTag = (a: string, b: string) => foldForMatch(a) === foldForMatch(b)

/** Tags to add for one capture, in pattern order, at most one hit per tag. */
export function autoTagsFor(
  patterns: readonly AutoTagPattern[],
  input: AutoTagInput,
): AutoTagHit[] {
  const text = foldForMatch(input.text)
  const hits: AutoTagHit[] = []
  for (const p of patterns) {
    if (!p.enabled) continue
    const tag = p.tag.trim()
    if (tag === '') continue
    if (input.existingTags.some((t) => sameTag(t, tag))) continue
    if (input.removedTags.some((t) => sameTag(t, tag))) continue
    if (hits.some((h) => sameTag(h.tag, tag))) continue
    const matched = p.matches.some((m) => {
      const needle = foldForMatch(String(m).trim())
      return needle !== '' && text.includes(needle)
    })
    if (matched) hits.push({ patternId: p.id, tag, auto: true })
  }
  return hits
}

export type PatternError =
  | 'empty-tag'
  | 'tag-too-long'
  | 'no-matches'
  | 'too-many-matches'
  | 'match-too-long'
  | 'too-many-patterns'

/** Check one pattern before it is saved. */
export function validatePattern(
  pattern: Pick<AutoTagPattern, 'tag' | 'matches'>,
  currentCount: number,
): PatternError | null {
  if (currentCount >= MAX_PATTERNS) return 'too-many-patterns'
  const tag = pattern.tag.trim()
  if (tag === '') return 'empty-tag'
  if (tag.length > MAX_TAG_LENGTH) return 'tag-too-long'
  const matches = pattern.matches.map((m) => String(m).trim()).filter((m) => m !== '')
  if (matches.length === 0) return 'no-matches'
  if (matches.length > MAX_MATCHES_PER_PATTERN) return 'too-many-matches'
  if (matches.some((m) => m.length > MAX_PATTERN_LENGTH)) return 'match-too-long'
  return null
}

/** Record that the person removed an auto tag from an item: the new removed list for that item. */
export function withRemovedTag(removed: readonly string[], tag: string): string[] {
  return removed.some((t) => sameTag(t, tag)) ? [...removed] : [...removed, tag]
}
