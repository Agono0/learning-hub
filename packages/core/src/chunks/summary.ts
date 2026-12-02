/**
 * Part notes summary (spec 18.61 TKN-004).
 *
 * A note per part is optional, so a part with no note has no row text rather
 * than an empty one. The prompt is a question, not a field label, and the
 * template is filled by the caller so the same prompt works in both languages.
 */

import { normalizeArabic } from '../i18n/arabic-text'

export interface PartNote {
  partId: string
  text: string
  /** Rule 3 of TKN-007: a private note never leaves the reader's own plan. */
  private: boolean
}

export function summaryPrompt(): { key: string } {
  return { key: 'l7c.chunks.summaryPrompt' }
}

/** Rule 2: the template, with the part's name and pages available to it. */
export function fillTemplate(
  template: string,
  part: { name: string; start: number; end: number },
): string {
  return template
    .replaceAll('{name}', part.name)
    .replaceAll('{start}', String(part.start))
    .replaceAll('{end}', String(part.end))
}

export interface SummaryRow {
  partId: string
  name: string
  /** Null when the reader wrote nothing for this part. */
  text: string | null
}

/** Rule 1 and 3: one row per part, the note when there is one. */
export function summaryRows(
  parts: Array<{ id: string; name: string }>,
  notes: PartNote[],
): SummaryRow[] {
  return parts.map((part) => {
    const note = notes.find((candidate) => candidate.partId === part.id)
    const text = note?.text.trim() ?? ''
    return { partId: part.id, name: part.name, text: text === '' ? null : text }
  })
}

/**
 * Rule 5: search over the notes with the platform fold (`normalizeArabic`,
 * ARB-001), so a note written with tashkeel still matches a query typed
 * without it, and Arabic-Indic digits match Western ones.
 */
export function searchNotes(notes: PartNote[], query: string): PartNote[] {
  const needle = normalizeArabic(query)
  if (needle === '') return notes
  return notes.filter((note) => normalizeArabic(note.text).includes(needle))
}
