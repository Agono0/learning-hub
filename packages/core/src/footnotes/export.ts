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

export interface FootnoteExport {
  placement: FootnotePlacement
  notes: ExportNote[]
}

/**
 * At the page bottom the notes print in the order their markers appear, because
 * that is the order the reader meets them. As endnotes they print in label order,
 * which is the order a reference list is read in.
 */
export function exportNotes(doc: FootnoteDocument, placement: FootnotePlacement): FootnoteExport {
  const entries: EndnoteEntry[] = endnotes(doc)
  const ordered =
    placement === 'end'
      ? [...entries].sort((a, b) => {
          const na = Number(a.label)
          const nb = Number(b.label)
          if (Number.isFinite(na) && Number.isFinite(nb)) return na - nb
          return a.label < b.label ? -1 : a.label > b.label ? 1 : 0
        })
      : entries
  const notes = ordered.map((entry) => {
    const parts = splitNote(entry.text)
    return { label: entry.label, parts, split: parts.length > 1 }
  })
  return { placement, notes }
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
