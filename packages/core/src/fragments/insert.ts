/**
 * FRG-003: put a fragment into a note, with a link back to its source.
 *
 * Two modes, and the difference is what happens when the fragment changes: a
 * `copy` is the text as it is today, a `linked` insert keeps the source id so a
 * note can be refreshed on demand. Neither mode ever rewrites a note behind the
 * user's back, and deleting the fragment later leaves the note text alone
 * (FRG-008 rule 5).
 */
import { fragmentError, type Fragment, type FragmentResult } from './types'

export interface InsertOptions {
  /** Append the "From <title> in <source>" line under the excerpt. */
  attribution?: boolean
  /** `copy` (default) or `linked`. */
  mode?: 'copy' | 'linked'
}

export interface InsertResult {
  /** The note text after the insert. */
  text: string
  /** FRG-008 rule 3: the note records which fragment this text came from. */
  insertedFrom: string
  /** Where the caret sits after the insert, ready for the next keystroke. */
  caretAfter: number
  mode: 'copy' | 'linked'
  /** Localized with one of the two attribution keys when present. */
  attribution?: {
    key: 'fragments.insert.attribution' | 'fragments.insert.attributionNoSource'
    params: { title: string; source: string }
  }
}

export function insertFragment(
  noteText: string,
  caret: number,
  fragment: Fragment,
  options: InsertOptions = {},
): FragmentResult<InsertResult> {
  // A caret the caller cannot mean (NaN) is a bug, not a place in the note.
  if (!Number.isFinite(caret)) return fragmentError('invalid_caret')
  let at = Math.min(Math.max(Math.trunc(caret), 0), noteText.length)
  // A caret is a UTF-16 offset, and an emoji is two code units: a caret that
  // lands between them would be cut in half by the insert, so it moves to the
  // far side of the character instead.
  if (at > 0 && at < noteText.length) {
    const before = noteText.charCodeAt(at - 1)
    const after = noteText.charCodeAt(at)
    if (before >= 0xd800 && before <= 0xdbff && after >= 0xdc00 && after <= 0xdfff) at += 1
  }
  const mode = options.mode ?? 'copy'

  let inserted = fragment.text
  let attribution: InsertResult['attribution']
  if (options.attribution) {
    const source = fragment.source?.location || fragment.source?.docId || ''
    attribution = {
      key: source ? 'fragments.insert.attribution' : 'fragments.insert.attributionNoSource',
      params: { title: fragment.title, source },
    }
    // The line goes after the excerpt, on its own paragraph.
    inserted = `${inserted}\n\n${fragment.title}${source ? `, ${source}` : ''}`
  }

  return {
    ok: true,
    text: `${noteText.slice(0, at)}${inserted}${noteText.slice(at)}`,
    insertedFrom: fragment.id,
    caretAfter: at + inserted.length,
    mode,
    ...(attribution ? { attribution } : {}),
  }
}

/**
 * A linked insert refreshed from a changed fragment. Returns null when the text
 * in the note no longer holds the old excerpt, because replacing text the user
 * has since edited would lose their work.
 */
export function refreshLinkedInsert(
  noteText: string,
  previous: string,
  fragment: Fragment,
): string | null {
  const index = noteText.indexOf(previous)
  if (index < 0) return null
  return `${noteText.slice(0, index)}${fragment.text}${noteText.slice(index + previous.length)}`
}
