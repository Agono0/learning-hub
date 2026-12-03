/**
 * Reference lists and links to sources (spec 18/47 FTR-004).
 *
 * A bibliography line is parsed on this device and nowhere else: there is no lookup service, so nothing about the
 * reader's sources leaves the app. What the parser finds is a draft, not a record, because a reference is the one
 * place where a plausible guess (the wrong year, the wrong author order) looks exactly like a fact. The reader
 * confirms the fields, an entry the parser cannot read is kept as the text it was, and the saved record can be linked
 * to the citation entries the reader already has.
 */

export interface RefDraft {
  /** The line as it was written, always kept so nothing is lost when parsing fails. */
  raw: string
  author: string | null
  year: string | null
  title: string | null
  container: string | null
}

/** No lookup service is used, at parse time or later. */
export const LOOKUP_SERVICE: null = null

/**
 * A local parse of the common shapes: `Author (Year). Title. Container` and `Author. Title. Container, Year.` It
 * returns what it is sure of and leaves the rest null rather than filling a field with a guess.
 */
export function parseReferenceLine(line: string): RefDraft {
  const raw = line.replace(/\s+/g, ' ').trim()
  const draft: RefDraft = { raw, author: null, year: null, title: null, container: null }
  const paren = /^(?<author>.+?)\s*\((?<year>\d{4}[a-z]?)\)\.\s*(?<rest>.+)$/.exec(raw)
  if (paren?.groups) {
    draft.author = paren.groups.author!.trim()
    draft.year = paren.groups.year!
    const rest = paren.groups.rest!
    const parts = rest.split(/\.\s+/)
    draft.title = parts[0]?.trim() ?? null
    draft.container = parts[1]?.replace(/\.$/, '').trim() ?? null
    return draft
  }
  const trailingYear =
    /^(?<author>[^.]+)\.\s*(?<title>[^.]+)\.\s*(?<container>[^,]+),\s*(?<year>\d{4}[a-z]?)\.?$/.exec(
      raw,
    )
  if (trailingYear?.groups) {
    draft.author = trailingYear.groups.author!.trim()
    draft.title = trailingYear.groups.title!.trim()
    draft.container = trailingYear.groups.container!.trim()
    draft.year = trailingYear.groups.year!
  }
  return draft
}

/** A draft is never saved without the reader confirming it, and an unread entry is shown as text, not as a form. */
export function needsConfirm(draft: RefDraft): boolean {
  return draft.author !== null || draft.title !== null
}

/** True when the parser could not find a shape it knows, which the screen shows as the raw line with an edit box. */
export function unparsed(draft: RefDraft): boolean {
  return draft.author === null && draft.title === null && draft.year === null
}

export interface SourceRecord {
  id: string
  author: string | null
  year: string | null
  title: string | null
  container: string | null
  raw: string
}

/**
 * Saves the draft with the reader's corrections. A field the reader cleared stays cleared: `null` in the edits is an
 * edit, not the absence of one, which is why this checks for the key instead of coalescing.
 */
export function confirmDraft(id: string, draft: RefDraft, edits: Partial<RefDraft>): SourceRecord {
  const pick = (key: 'author' | 'year' | 'title' | 'container'): string | null =>
    key in edits ? (edits[key] ?? null) : draft[key]
  return {
    id,
    author: pick('author'),
    year: pick('year'),
    title: pick('title'),
    container: pick('container'),
    raw: draft.raw,
  }
}

/** Links a saved reference to the citation entries that cite it. */
export function linkToCitations(
  record: SourceRecord,
  citationIds: readonly string[],
): {
  recordId: string
  citationIds: string[]
} {
  return { recordId: record.id, citationIds: [...new Set(citationIds)] }
}
