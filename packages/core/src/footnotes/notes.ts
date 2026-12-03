/**
 * Footnotes in notes you write (spec 18/47 FTR-005).
 *
 * The numbering already exists in `blocks/footnotes` (order of first reference), and this module adds the three things
 * writing needs around it: deleting a note removes its marker and its definition together, exporting turns labels into
 * markdown footnote numbers, and the marker side follows the text direction instead of always sitting on the right.
 * The label stays the reader's own word: `[^source]` is exported as a numbered note, not renamed in the text.
 */

import {
  collectFootnotes,
  findFootnoteRefs,
  parseFootnoteDefinitionLine,
} from '../blocks/footnotes'
import { findMarkers } from './parse'

export interface NumberedNote {
  label: string
  number: number
  body: string | null
}

/** The notes of a document, numbered in the order their markers first appear. */
export function numberedNotes(doc: string): NumberedNote[] {
  return collectFootnotes(doc).map((entry) => ({
    label: entry.label,
    number: entry.n,
    body: entry.body,
  }))
}

export interface DeleteOutcome {
  doc: string
  /** What was removed, so an undo can put it back without re-parsing the document. */
  removedMarkers: number
  removedDefinition: string | null
}

/**
 * Deleting a note takes the marker out of the text and the definition off the end in one step. A marker left behind
 * would render as a note that points at nothing, which is worse than the note never having been written.
 */
export function deleteFootnote(doc: string, label: string): DeleteOutcome {
  const marker = `[^${label}]`
  let removedMarkers = 0
  const lines = doc.replace(/\r\n?/g, '\n').split('\n')
  const kept: string[] = []
  let removedDefinition: string | null = null
  for (const line of lines) {
    const definition = parseFootnoteDefinitionLine(line)
    if (definition && definition.label === label) {
      removedDefinition = line
      continue
    }
    let out = ''
    let rest = line
    while (rest.includes(marker)) {
      const at = rest.indexOf(marker)
      out += rest.slice(0, at)
      rest = rest.slice(at + marker.length)
      removedMarkers += 1
    }
    kept.push(out + rest)
  }
  return { doc: kept.join('\n'), removedMarkers, removedDefinition }
}

/**
 * Export as markdown footnotes: the markers become numbers in reading order and the definitions follow, so the export
 * opens correctly in an editor that knows nothing about this app.
 */
export function toMarkdownFootnotes(doc: string): string {
  const entries = collectFootnotes(doc)
  const byLabel = new Map(entries.map((entry) => [entry.label, entry]))
  const lines = doc.replace(/\r\n?/g, '\n').split('\n')
  const body: string[] = []
  for (const line of lines) {
    const definition = parseFootnoteDefinitionLine(line)
    if (definition) continue
    let out = ''
    let rest = line
    for (;;) {
      const refs = findFootnoteRefs(rest)
      const first = refs[0]
      if (!first) break
      const entry = byLabel.get(first.label)
      out += `${rest.slice(0, first.index)}[^${entry?.n ?? first.label}]`
      rest = rest.slice(first.index + `[^${first.label}]`.length)
    }
    body.push(out + rest)
  }
  const definitions = entries
    .filter((entry) => entry.body !== null)
    .map((entry) => `[^${entry.n}]: ${entry.body}`)
  return [...body, '', ...definitions].join('\n').replace(/\n+$/, '')
}

/** The side a marker sits on: right in a right to left note, left otherwise. */
export function markerSide(direction: 'rtl' | 'ltr'): 'right' | 'left' {
  return direction === 'rtl' ? 'right' : 'left'
}


/**
 * FTR-005 in the reader's own numbering: the notes a body's markers point at, renumbered from one in
 * the order the markers appear, so moving a paragraph renumbers without anyone renumbering by hand.
 * A marker with no note is skipped rather than printed empty; `parse` counts it as missing.
 */
export function renumber(
  body: string,
  notes: ReadonlyMap<string, string>,
): { label: string; text: string }[] {
  const seen = new Set<string>()
  const out: { label: string; text: string }[] = []
  for (const marker of findMarkers(body)) {
    if (seen.has(marker.label)) continue
    seen.add(marker.label)
    const text = notes.get(marker.label)
    if (text === undefined) continue
    out.push({ label: String(out.length + 1), text })
  }
  return out
}

/** FTR-005 rule 4: deleting a marker takes its note with it and leaves the rest numbered. */
export function afterDeletingMarker(
  body: string,
  label: string,
  notes: ReadonlyMap<string, string>,
): { label: string; text: string }[] {
  const cleaned = new Map(notes)
  cleaned.delete(label)
  return renumber(body, cleaned)
}

/** FTR-005 rule 1: the next label a new marker gets, which is one past the highest in the body. */
export function nextLabel(body: string): string {
  const numbers = findMarkers(body)
    .map((m) => Number(m.label))
    .filter((n) => Number.isInteger(n) && n > 0)
  return String((numbers.length > 0 ? Math.max(...numbers) : 0) + 1)
}
