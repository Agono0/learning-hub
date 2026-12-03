/**
 * Learning HUB — Forgiving input (OBS-006).
 *
 * Typing on a phone produces stray spaces, zero-width joiners from copied
 * text, and tag names that are one letter off. This module owns the small
 * tolerance layer the spec asks for: clean what can be cleaned without asking,
 * offer the near-miss tag the person probably meant, and say plainly which
 * actions can be undone and for how long.
 *
 * It does not own tag identity — `tags/normalize` does — or matching —
 * `commands/fuzzy` does. It composes them, so a tag cleaned here is the same
 * tag the registry compares, and a suggestion ranks the way the command
 * palette ranks.
 *
 * Undo windows are declared here rather than scattered through the UI, so the
 * app can answer "can I undo this?" from one table, and a test can pin the
 * window per action.
 */
import { foldCommandText, fuzzyMatch } from '../commands/fuzzy'
import { stripIsolates } from '../i18n/isolate'
import { normalizeTagName } from '../tags/normalize'

/** Zero-width characters that survive a copy-paste and break exact matching. */
const ZERO_WIDTH = /[\u200B-\u200D\uFEFF]/g

/**
 * Trims, collapses internal runs of whitespace and removes the zero-width
 * characters copied text carries. Never lowercases: display keeps the case the
 * person typed.
 */
export function cleanInput(raw: string): string {
  return stripIsolates(raw).replace(ZERO_WIDTH, '').replace(/\s+/g, ' ').trim()
}

/** The uniqueness key for a tag field, after cleaning (rule 2). */
export function cleanTagInput(raw: string): string {
  return normalizeTagName(cleanInput(raw))
}

/** How many single-character slips a tag of this length may carry. */
export function maxTypoDistance(length: number): number {
  return length <= 4 ? 1 : 2
}

/**
 * Plain Levenshtein distance, capped by the caller's tolerance. Tag names are
 * short, so the quadratic table is small; a swapped or wrong letter (the
 * common phone slip) costs one, a missing letter costs one.
 */
export function editDistance(a: string, b: string): number {
  const rows = a.length + 1
  const cols = b.length + 1
  let previous = Array.from({ length: cols }, (_, j) => j)
  for (let i = 1; i < rows; i++) {
    const current = new Array<number>(cols)
    current[0] = i
    for (let j = 1; j < cols; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      current[j] = Math.min(
        (previous[j] ?? 0) + 1,
        (current[j - 1] ?? 0) + 1,
        (previous[j - 1] ?? 0) + cost,
      )
    }
    previous = current
  }
  return previous[cols - 1] ?? 0
}

export interface TagFix {
  /** The existing tag, as it is spelled in the registry. */
  tag: string
  /** Match score, higher is closer. */
  score: number
}

/**
 * Near-miss suggestions for a tag the person is typing (rule 2: typo help).
 * Ranked through `fuzzyMatch`, so a transposed letter still matches, and an
 * exact match is left out — there is nothing to fix.
 */
export function suggestTagFix(
  input: string,
  existing: readonly string[],
  limit = 3,
): TagFix[] {
  const cleaned = cleanTagInput(input)
  if (!cleaned) return []
  const fixes: TagFix[] = []
  for (const tag of existing) {
    const key = cleanTagInput(tag)
    if (key === cleaned) continue
    const distance = editDistance(cleaned, key)
    if (distance > maxTypoDistance(cleaned.length)) continue
    // Closer wins; a match on word starts breaks the tie.
    const fuzzy = fuzzyMatch(cleaned, foldCommandText(tag))
    const closeness = 1 - distance / Math.max(cleaned.length, key.length, 1)
    fixes.push({ tag, score: Math.round((closeness * 100 + (fuzzy ? 10 : 0)) * 100) / 100 })
  }
  return fixes.sort((a, b) => b.score - a.score).slice(0, Math.max(0, limit))
}

/** Actions that offer undo, so the list is one place and not a UI habit. */
export const UNDO_ACTIONS = [
  'delete-card',
  'delete-deck',
  'archive-note',
  'bulk-move',
  'tag-rename',
  'bulk-delete',
] as const

export type UndoAction = (typeof UNDO_ACTIONS)[number]

/**
 * How long each action stays undoable. A delete of one card gets a short
 * window; a bulk delete gets the longest one, because it is the costliest to
 * redo by hand.
 */
export const UNDO_WINDOW_SECONDS: Record<UndoAction, number> = {
  'delete-card': 10,
  'delete-deck': 30,
  'archive-note': 10,
  'bulk-move': 30,
  'tag-rename': 15,
  'bulk-delete': 60,
}

export interface UndoOffer {
  available: boolean
  /** Whole seconds left in the window; 0 when closed. */
  secondsLeft: number
  /** Catalog key for the undo control's label. */
  labelKey: string
}

/** Whether an action performed at `performedAt` can still be undone now. */
export function undoOffer(action: UndoAction, performedAt: number, now: number): UndoOffer {
  const window = UNDO_WINDOW_SECONDS[action]
  const elapsed = Math.max(0, now - performedAt)
  const secondsLeft = Math.max(0, Math.ceil(window - elapsed / 1000))
  return { available: secondsLeft > 0, secondsLeft, labelKey: 'cognitive.forgiving.undo' }
}

/** True when the action is one the app promises to undo (rule 3). */
export function undoIsPromised(action: string): action is UndoAction {
  return (UNDO_ACTIONS as readonly string[]).includes(action)
}

export interface DraftSnapshot<T> {
  value: T
  savedAt: number
}

/**
 * Keeps what the person typed so leaving a screen loses nothing (rule 4).
 * The snapshot is the whole draft, not a field, so a partial restore is not
 * possible.
 */
export function preserveDraft<T>(value: T, now: number): DraftSnapshot<T> {
  return { value, savedAt: now }
}

/** Returns the kept draft, or null when there is nothing kept. */
export function restoreDraft<T>(
  snapshot: DraftSnapshot<T> | null | undefined,
): T | null {
  return snapshot ? snapshot.value : null
}
