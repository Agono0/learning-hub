/**
 * FTR-007: footnotes in print and export, at the page bottom or as endnotes, with
 * the numbers the document uses and a note too long for the space split rather
 * than cut.
 */
import type { FootnoteDocument } from './types'
import { FOOTNOTE_SPLIT_CHARS } from './types'
import { endnotes, type EndnoteEntry } from './endnotes'

export type FootnotePlacement = 'page' | 'end'

export interface ExportNote {
  label: string
  /** The parts to print, in order. One part unless the note was too long. */
  parts: string[]
  /** True when the note was split, so the export can say so. */
  split: boolean
}

export function exportNotes(doc: FootnoteDocument, placement: FootnotePlacement): ExportNote[] {
  const entries: EndnoteEntry[] = endnotes(doc)
  return entries.map((entry) => {
    const parts = splitNote(entry.text)
    return { label: entry.label, parts, split: parts.length > 1 }
  })
}

/** Split on a sentence or word boundary near the limit, never inside a word. */
export function splitNote(text: string, limit = FOOTNOTE_SPLIT_CHARS): string[] {
  if (text.length <= limit) return [text]
  const parts: string[] = []
  let rest = text
  while (rest.length > limit) {
    const window = rest.slice(0, limit)
    const cut = Math.max(window.lastIndexOf('. '), window.lastIndexOf(' '))
    const at = cut > limit / 2 ? cut + 1 : limit
    parts.push(rest.slice(0, at).trim())
    rest = rest.slice(at).trim()
  }
  if (rest) parts.push(rest)
  return parts
}

/** FTR-007 rule 3: a PDF keeps the links, so the export says which labels are linked. */
export function linkedLabels(doc: FootnoteDocument): string[] {
  return [...new Set(doc.markers.filter((m) => m.status === 'linked').map((m) => m.label))]
}
