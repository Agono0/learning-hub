/**
 * Dictionary lookup (spec 18.39 LKP-001). The glossary wins, then the offline dictionary, then nothing is said
 * plainly. Nothing here reaches the network: an online lookup is a separate, explicit step (LKP-008).
 */

import { normalizeArabic } from '../i18n/arabic-text'

export type LookupSource = 'glossary' | 'dictionary' | 'none'

export interface GlossaryTerm {
  term: string
  definition: string
}

export interface DictionaryEntry {
  word: string
  language: string
  definitions: readonly string[]
}

export interface LookupResult {
  source: LookupSource
  word: string
  language: string
  definitions: string[]
  /** Rule 4: the popover offers to keep the word, so the caller knows whether the action applies. */
  canSaveToGlossary: boolean
  /** Rule 5: what to say when there is no entry, instead of an empty popover. */
  missingKey: string | null
}

/** Rule 3: the language comes from the text, not from a setting. */
export function languageOf(text: string): string {
  if (/[\u0600-\u06FF]/.test(text)) return 'ar'
  if (/[A-Za-z]/.test(text)) return 'en'
  return 'und'
}

function fold(text: string): string {
  return normalizeArabic(text.trim().toLowerCase())
}

/**
 * Rules 1, 2 and 5: glossary first, then the dictionary for the text's language, then a named missing state.
 * Rule 2 is kept by construction: this function has no online path to take.
 */
export function lookupWord(
  word: string,
  input: { glossary: readonly GlossaryTerm[]; dictionary: readonly DictionaryEntry[] },
): LookupResult {
  const language = languageOf(word)
  const wanted = fold(word)
  const term = input.glossary.find((t) => fold(t.term) === wanted)
  if (term) {
    return {
      source: 'glossary',
      word,
      language,
      definitions: [term.definition],
      canSaveToGlossary: false,
      missingKey: null,
    }
  }
  const entry = input.dictionary.find((e) => fold(e.word) === wanted)
  if (entry) {
    return {
      source: 'dictionary',
      word,
      language: entry.language,
      definitions: [...entry.definitions],
      canSaveToGlossary: true,
      missingKey: null,
    }
  }
  return {
    source: 'none',
    word,
    language,
    definitions: [],
    canSaveToGlossary: true,
    missingKey: 'l6z.lookup.missing',
  }
}

/** Rule 4: saving a word the reader looked up, kept as a glossary term so the next lookup finds it first. */
export function saveToGlossary(
  glossary: readonly GlossaryTerm[],
  word: string,
  definition: string,
): GlossaryTerm[] {
  const trimmed = word.trim()
  if (trimmed === '' || definition.trim() === '') return [...glossary]
  if (glossary.some((t) => fold(t.term) === fold(trimmed))) return [...glossary]
  return [...glossary, { term: trimmed, definition: definition.trim() }]
}
