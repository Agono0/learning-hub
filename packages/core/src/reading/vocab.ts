/**
 * Lookup history and the vocabulary list (spec 18.39 LKP-004). Private, deduplicated, exportable.
 */

import { normalizeArabic } from '../i18n/arabic-text'

export interface VocabEntry {
  id: string
  word: string
  /** Rule 6: the folded form is what dedupe compares. */
  folded: string
  language: string
  /** Rule 1: the sentence the reader met the word in. */
  context: string
  docId: string
  addedAt: number
}

/** Rule 6: the same fold the rest of the reading surfaces use, so a word is one word across screens. */
export function foldWord(word: string): string {
  return normalizeArabic(word.trim().toLowerCase())
}

export interface AddResult {
  list: VocabEntry[]
  /** False when the word was already there; the existing entry keeps its first context. */
  added: boolean
  existingId: string | null
}

/**
 * Rule 6: dedupe by folded word. The first context is kept rather than overwritten, because the sentence the
 * reader was reading when the word first stopped them is the one worth keeping.
 */
export function addVocab(
  list: readonly VocabEntry[],
  entry: Omit<VocabEntry, 'folded'>,
): AddResult {
  const folded = foldWord(entry.word)
  const existing = list.find((e) => e.folded === folded)
  if (existing) return { list: [...list], added: false, existingId: existing.id }
  return { list: [...list, { ...entry, folded }], added: true, existingId: null }
}

/** Rule 2 and rule 5: the list is the reader's own, and clearing it clears everything. */
export function clearVocab(): VocabEntry[] {
  return []
}

/** Rule 3: CSV with the context, so the export is usable outside the app. */
export function exportVocabCsv(list: readonly VocabEntry[]): string {
  const head = 'word,language,context,doc_id,added_at'
  const rows = list.map((e) =>
    [e.word, e.language, csv(e.context), e.docId, String(e.addedAt)].join(','),
  )
  return [head, ...rows].join('\n')
}

function csv(value: string): string {
  return /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value
}

/** Rule 4: what goes to review, newest first, capped so a session is not a hundred cards. */
export function vocabForReview(list: readonly VocabEntry[], limit = 20): VocabEntry[] {
  return [...list].sort((a, b) => b.addedAt - a.addedAt).slice(0, limit)
}
