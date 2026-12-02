/**
 * FTR-002: endnotes with a return link, numbering kept, both numeral sets.
 */
import type { Footnote, FootnoteDocument } from './types'

export interface EndnoteEntry {
  label: string
  /** The label as printed, in the reader's numeral set. */
  display: string
  text: string
  /** Where the return link goes: the marker's offset in the body. */
  returnTo: number | null
}

const ARABIC_INDIC = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩']

/** FTR-002 rule 5: the numeral set follows the reader, not the document. */
export function displayLabel(label: string, numerals: 'latn' | 'arab'): string {
  if (numerals === 'latn') return label
  if (!/^\d+$/.test(label)) return label
  return [...label].map((digit) => ARABIC_INDIC[Number(digit)] ?? digit).join('')
}

export function endnotes(
  doc: FootnoteDocument,
  numerals: 'latn' | 'arab' = 'latn',
): EndnoteEntry[] {
  const markerAt = new Map<string, number>()
  for (const marker of doc.markers)
    if (!markerAt.has(marker.label)) markerAt.set(marker.label, marker.at)
  return doc.notes.map((note: Footnote) => ({
    label: note.label,
    display: displayLabel(note.label, numerals),
    text: note.text,
    returnTo: markerAt.get(note.label) ?? null,
  }))
}

/** FTR-002 rule 3: numbering is the document's, never renumbered by position. */
export function numberingPreserved(doc: FootnoteDocument): boolean {
  const labels = doc.notes.map((n) => n.label)
  return new Set(labels).size === labels.length
}
