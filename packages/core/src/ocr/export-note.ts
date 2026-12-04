/**
 * The recognized mark in copy, export and citation (spec 18/15 TLR-006).
 *
 * Text that came from a scan is never passed off as the publisher's own words. A copy of more than
 * one line carries a one sentence note, an exported searchable PDF is marked in its metadata with
 * the model version, and a citation from a recognized page says so (rules 1, 2 and 4).
 *
 * The sentence is one sentence and it is the same in all three places (rule 6), so all three ask for
 * {@link RECOGNIZED_NOTE_KEY} and none of them writes its own wording. The note can be turned off in
 * settings, and the export metadata keeps its mark regardless (rule 7), which is why
 * {@link exportMetadata} takes no switch.
 */

import type { LayerKind } from './layer'

/** Rule 6: the one sentence. The lane holds the words, in the interface language. */
export const RECOGNIZED_NOTE_KEY = 'read.ocr.note.recognized'

/** Rule 7: the setting that turns the note off, for a reader who does not want it in a paste. */
export interface NoteSetting {
  noteOff: boolean
}

/**
 * Rule 1: the note for a copy. A single line copies bare; more than one line carries the sentence
 * unless the setting turned it off. Null means "add nothing".
 */
export function copyNote(input: { lineCount: number; noteOff: boolean }): string | null {
  if (input.noteOff) return null
  if (!Number.isFinite(input.lineCount) || input.lineCount <= 1) return null
  return RECOGNIZED_NOTE_KEY
}

/**
 * Rule 4: the note for a citation, which uses the original page number and adds the sentence when
 * the page was recognized. A native page gets no note.
 */
export function citationNote(input: {
  pageNumber: number
  kind: LayerKind
  noteOff: boolean
}): { key: string; pageNumber: number } | null {
  if (input.kind !== 'recognized') return null
  if (input.noteOff) return null
  return { key: RECOGNIZED_NOTE_KEY, pageNumber: input.pageNumber }
}

/** Rule 2: the metadata an exported searchable PDF carries, whatever the note setting says. */
export function exportMetadata(input: {
  kind: LayerKind
  modelVersion: string | null
}): Record<string, string> {
  if (input.kind !== 'recognized') return {}
  const out: Record<string, string> = { 'lh-text-layer': 'recognized' }
  if (input.modelVersion) out['lh-recognized-with'] = input.modelVersion
  return out
}

/** Rule 3: the two export choices, as keys, so the option says which one keeps the image only. */
export function exportChoiceKey(choice: 'with-text' | 'image-only'): string {
  return choice === 'with-text' ? 'read.ocr.export.text' : 'read.ocr.export.image'
}
