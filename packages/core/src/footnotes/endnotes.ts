/**
 * Endnotes and return links (spec 18/47 FTR-002).
 *
 * An endnote is a two way link: the marker goes to the note and the note goes back to the marker, and the way back
 * restores the position rather than the chapter. The book's own numbering is kept as it was printed, because a note
 * numbered ٤ in the book is note four to the reader and renumbering it in the app is a second, wrong, answer. A
 * marker whose note is missing is marked and counted instead of being dropped.
 */

import { westernDigit } from '../i18n/arabic-text'
import type { FootnoteDocument } from './types'

export interface Marker {
  id: string
  /** The label as printed in the book. */
  label: string
  chapterId: string
  offset: number
}

export interface Endnote {
  id: string
  label: string
  text: string
}

export interface EndnoteLink {
  noteId: string
  markerId: string | null
  /** The label the reader sees, printed as the book printed it. */
  label: string
  broken: boolean
}

/** Pairs notes with their markers. A note with no marker is broken, and the pair is kept so it can be shown. */
export function endnoteLinks(notes: readonly Endnote[], markers: readonly Marker[]): EndnoteLink[] {
  return notes.map((note) => {
    const marker = markers.find((item) => item.label === note.label) ?? null
    return {
      noteId: note.id,
      markerId: marker?.id ?? null,
      label: note.label,
      broken: marker === null,
    }
  })
}

/** The way back: the marker's own position, or null when the note never had a marker. */
export function returnTo(
  link: EndnoteLink,
  markers: readonly Marker[],
): { chapterId: string; offset: number } | null {
  if (link.markerId === null) return null
  const marker = markers.find((item) => item.id === link.markerId)
  return marker ? { chapterId: marker.chapterId, offset: marker.offset } : null
}

export type NumeralStyle = 'asWritten' | 'western' | 'arabicIndic'

const ARABIC_INDIC = '٠١٢٣٤٥٦٧٨٩'

/**
 * The label in the numeral style the reader chose. `asWritten` keeps the book's own digits, which is the default: a
 * book printed with Arabic-Indic numerals reads as printed, and a reader who wants Western digits asks for them.
 */
export function numeralsLabel(label: string, style: NumeralStyle = 'asWritten'): string {
  if (style === 'asWritten') return label
  if (style === 'western') {
    return label.replace(/[٠-٩]/g, (digit) => westernDigit(digit) ?? digit)
  }
  return label.replace(/[0-9]/g, (digit) => ARABIC_INDIC[Number(digit)]!)
}

/** Notes whose marker is gone, counted so the reader is told rather than quietly short of a note. */
export function missingMarkerNotice(
  links: readonly EndnoteLink[],
): { key: 'l6.footnotes.missing'; count: number } | null {
  const count = links.filter((link) => link.broken).length
  return count === 0 ? null : { key: 'l6.footnotes.missing', count }
}

/**
 * FTR-002 endnotes as the reader prints them: the note's own label kept (a note numbered ٤ in the book
 * is note four), shown in the reader's numeral set, with the offset of its marker for the way back.
 * A note whose marker is gone still prints, with no return link rather than a wrong one.
 */
export interface EndnoteEntry {
  label: string
  /** The label as printed, in the reader's numeral set. */
  display: string
  text: string
  /** Where the return link goes: the marker's offset in the body. */
  returnTo: number | null
}

/** FTR-002 rule 5: the numeral set follows the reader, not the document. */
export function displayLabel(label: string, numerals: 'latn' | 'arab'): string {
  if (numerals === 'latn') return label
  if (!/^\d+$/.test(label)) return label
  return label.replace(/[0-9]/g, (digit) => ARABIC_INDIC[Number(digit)]!)
}

export function endnotes(
  doc: FootnoteDocument,
  numerals: 'latn' | 'arab' = 'latn',
): EndnoteEntry[] {
  const markerAt = new Map<string, number>()
  for (const marker of doc.markers)
    if (!markerAt.has(marker.label)) markerAt.set(marker.label, marker.at)
  return doc.notes.map((note) => ({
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
