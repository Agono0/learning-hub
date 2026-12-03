/**
 * Language learning mode (spec 18.39 LKP-007). Unknown words are marked by style and counted; no claim is made
 * about how hard the text is.
 */

import { foldWord } from './vocab'

export interface LearningState {
  /** Folded words the reader has marked known. */
  known: readonly string[]
}

export { foldWord }

/** Rule 1: marking a word known is the reader's decision and is stored folded, so case and marks do not matter. */
export function markKnown(state: LearningState, word: string): LearningState {
  const folded = foldWord(word)
  if (folded === '' || state.known.includes(folded)) return { known: [...state.known] }
  return { known: [...state.known, folded] }
}

/** Rule 2: the mark is a style token, never a colour, so it survives a theme and a screen reader. */
export const UNKNOWN_STYLE = 'underline-dotted'

export function isUnknown(state: LearningState, word: string): boolean {
  return !state.known.includes(foldWord(word))
}

export interface UnknownCount {
  words: number
  unknown: number
  /** Rule 4: counts only. No level, no grade, no difficulty score. */
  style: string
}

/** Rule 3: counted per document, which is what the mode shows. */
export function countUnknown(text: string, state: LearningState): UnknownCount {
  const words = text.split(/\s+/).filter(Boolean)
  const seen = new Set<string>()
  let unknown = 0
  for (const raw of words) {
    const word = foldWord(raw.replace(/[^\p{L}\p{N}'-]/gu, ''))
    if (word === '' || seen.has(word)) continue
    seen.add(word)
    if (!state.known.includes(word)) unknown += 1
  }
  return { words: seen.size, unknown, style: UNKNOWN_STYLE }
}

/** Rule 5: the unknown list exports, deduplicated and in reading order. */
export function exportUnknown(text: string, state: LearningState): string[] {
  const out: string[] = []
  const seen = new Set<string>()
  for (const raw of text.split(/\s+/).filter(Boolean)) {
    const word = raw.replace(/[^\p{L}\p{N}'-]/gu, '')
    const folded = foldWord(word)
    if (folded === '' || seen.has(folded) || state.known.includes(folded)) continue
    seen.add(folded)
    out.push(word)
  }
  return out
}

/** Rule 6: the mode is per document, so the setting is a set of document ids. */
export function setModeForDoc(modes: readonly string[], docId: string, on: boolean): string[] {
  const without = modes.filter((id) => id !== docId)
  return on ? [...without, docId] : without
}
