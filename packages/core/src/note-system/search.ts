/**
 * Note search with tags and properties.
 *
 * One query line, as in Obsidian:
 *   `#project/alpha`         notes with the tag or any tag below it
 *   `tag:project`            the same, spelled out
 *   `[status:done]`          property clause (see `properties.ts` for operators)
 *   `[rating>3] [due<2026-12-01]`
 *   `title:meeting`          words in the title only
 *   `"exact phrase"`         a phrase
 *   `-word`, `-#tag`, `-[x:y]`   leave out notes that match
 * Anything else is a word that must appear in the title or the text. All
 * terms must match (AND). Case, accents composition and Arabic marks do not
 * matter for words. Pure functions over notes the caller passes in, so the
 * browser filters the loaded list and the server filters its index the same way.
 */
import { isTagWithin, noteTags, normalizeTag } from './tags'
import {
  matchPropertyClause,
  parsePropertyClause,
  type PropertyClause,
  type PropertyDef,
} from './properties'

/** The longest query we parse, and the most terms in it. */
export const MAX_QUERY_LENGTH = 500
export const MAX_QUERY_TERMS = 24

export type QueryTerm =
  | { kind: 'word'; value: string; negate: boolean }
  | { kind: 'phrase'; value: string; negate: boolean }
  | { kind: 'title'; value: string; negate: boolean }
  | { kind: 'tag'; value: string; negate: boolean }
  | { kind: 'property'; clause: PropertyClause; negate: boolean }

export interface NoteQuery {
  terms: QueryTerm[]
  /** True when the input was cut because it was too long or had too many terms. */
  truncated: boolean
}

/** Folds text for matching: NFKC, lower case, no Arabic marks, unified alef. */
export function foldForSearch(text: string): string {
  return text
    .normalize('NFKC')
    .replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .toLocaleLowerCase('en')
}

/** Reads a query line into terms. Never throws; bad pieces become plain words. */
export function parseNoteQuery(input: string): NoteQuery {
  let truncated = false
  let text = typeof input === 'string' ? input : ''
  if (text.length > MAX_QUERY_LENGTH) {
    text = text.slice(0, MAX_QUERY_LENGTH)
    truncated = true
  }
  const terms: QueryTerm[] = []
  let i = 0
  const n = text.length
  const push = (t: QueryTerm) => {
    if (terms.length >= MAX_QUERY_TERMS) truncated = true
    else terms.push(t)
  }
  while (i < n) {
    if (/\s/.test(text[i])) {
      i++
      continue
    }
    let negate = false
    if (text[i] === '-' && i + 1 < n && !/\s/.test(text[i + 1])) {
      negate = true
      i++
    }
    if (text[i] === '[') {
      const close = text.indexOf(']', i + 1)
      if (close !== -1) {
        const clause = parsePropertyClause(text.slice(i + 1, close), negate)
        if (clause) {
          push({ kind: 'property', clause, negate: false })
          i = close + 1
          continue
        }
      }
    }
    if (text[i] === '"') {
      const close = text.indexOf('"', i + 1)
      const end = close === -1 ? n : close
      const value = text.slice(i + 1, end).trim()
      if (value) push({ kind: 'phrase', value, negate })
      i = close === -1 ? n : close + 1
      continue
    }
    let j = i
    while (j < n && !/\s/.test(text[j])) j++
    const word = text.slice(i, j)
    i = j
    if (word.startsWith('#') && word.length > 1) {
      const tag = normalizeTag(word.replace(/[.,;:!?)\]]+$/, ''))
      if (tag) push({ kind: 'tag', value: tag, negate })
      continue
    }
    const prefixed = /^(tag|title):(.*)$/i.exec(word)
    if (prefixed && prefixed[2]) {
      const kind = prefixed[1].toLowerCase() === 'tag' ? 'tag' : 'title'
      let value = prefixed[2]
      if (kind === 'title' && value.startsWith('"')) {
        // title:"two words" reads to the closing quote across spaces
        const start = text.indexOf(value, j - word.length)
        const close = text.indexOf('"', start + 1)
        if (close !== -1) {
          value = text.slice(start + 1, close)
          i = close + 1
        }
      }
      push(
        kind === 'tag'
          ? { kind: 'tag', value: normalizeTag(value), negate }
          : { kind: 'title', value, negate },
      )
      continue
    }
    if (word) push({ kind: 'word', value: word, negate })
  }
  return { terms, truncated }
}

/** What the search needs to know about one note. */
export interface SearchableNote {
  id: string
  title: string
  /** Markdown body. */
  text: string
  properties: Record<string, unknown>
  updatedAt?: number
  /**
   * Tag keys already known for this note (from the tag index). When present they
   * replace reading the text, so a tag only search never needs the body.
   */
  tags?: readonly string[]
}

/** The tag keys of a note (text and property), as the search sees them. */
export function searchTagKeys(note: SearchableNote): string[] {
  if (note.tags) return [...note.tags]
  return noteTags({ text: note.text, properties: note.properties }).map((t) => t.key)
}

function termMatches(
  term: QueryTerm,
  note: SearchableNote,
  title: string,
  body: string,
  tagKeys: readonly string[],
  defs: readonly PropertyDef[],
): boolean {
  switch (term.kind) {
    case 'word': {
      const w = foldForSearch(term.value)
      return title.includes(w) || body.includes(w)
    }
    case 'phrase': {
      const w = foldForSearch(term.value).replace(/\s+/g, ' ')
      return title.replace(/\s+/g, ' ').includes(w) || body.replace(/\s+/g, ' ').includes(w)
    }
    case 'title':
      return title.includes(foldForSearch(term.value))
    case 'tag':
      return tagKeys.some((k) => isTagWithin(k, term.value))
    case 'property':
      return matchPropertyClause(note.properties, term.clause, defs)
  }
}

/** True when the note satisfies every term. A query with no terms matches everything. */
export function noteMatchesQuery(
  note: SearchableNote,
  query: NoteQuery,
  defs: readonly PropertyDef[] = [],
): boolean {
  if (query.terms.length === 0) return true
  const title = foldForSearch(note.title)
  const body = foldForSearch(note.text)
  const tagKeys = searchTagKeys(note)
  return query.terms.every((t) => {
    // A property clause carries its own negation inside the clause.
    const hit = termMatches(t, note, title, body, tagKeys, defs)
    return t.kind === 'property' ? hit : t.negate ? !hit : hit
  })
}

/** A search result with a short excerpt around the first word match. */
export interface NoteHit {
  id: string
  title: string
  snippet: string
  /** Number of positive terms matched in the title, used for ordering. */
  titleHits: number
}

/** A short excerpt of `text` around the first positive word or phrase, or the start of the text. */
export function snippetFor(text: string, query: NoteQuery, radius = 60): string {
  const flat = text.replace(/\s+/g, ' ').trim()
  const folded = foldForSearch(flat)
  let at = -1
  let len = 0
  for (const t of query.terms) {
    if (t.negate || (t.kind !== 'word' && t.kind !== 'phrase')) continue
    const w = foldForSearch(t.value)
    const idx = w ? folded.indexOf(w) : -1
    if (idx !== -1 && (at === -1 || idx < at)) {
      at = idx
      len = w.length
    }
  }
  // Folding can change the length (marks removed), so fall back to the start when lengths differ.
  if (at === -1 || folded.length !== flat.length) return flat.slice(0, radius * 2)
  const from = Math.max(0, at - radius)
  const to = Math.min(flat.length, at + len + radius)
  return (from > 0 ? '…' : '') + flat.slice(from, to) + (to < flat.length ? '…' : '')
}

/**
 * Runs a query over notes. Title hits come first, then newest first, then
 * title order, so results are stable. `limit` caps the list (default 100).
 */
export function searchNotes(
  notes: Iterable<SearchableNote>,
  input: string | NoteQuery,
  defs: readonly PropertyDef[] = [],
  limit = 100,
): NoteHit[] {
  const query = typeof input === 'string' ? parseNoteQuery(input) : input
  const hits: (NoteHit & { updatedAt: number })[] = []
  for (const note of notes) {
    if (!noteMatchesQuery(note, query, defs)) continue
    const title = foldForSearch(note.title)
    let titleHits = 0
    for (const t of query.terms) {
      if (t.negate) continue
      if (
        (t.kind === 'word' || t.kind === 'phrase' || t.kind === 'title') &&
        title.includes(foldForSearch(t.value))
      )
        titleHits++
    }
    hits.push({
      id: note.id,
      title: note.title,
      snippet: snippetFor(note.text, query),
      titleHits,
      updatedAt: note.updatedAt ?? 0,
    })
  }
  hits.sort(
    (a, b) =>
      b.titleHits - a.titleHits ||
      b.updatedAt - a.updatedAt ||
      a.title.localeCompare(b.title) ||
      a.id.localeCompare(b.id),
  )
  return hits
    .slice(0, Math.max(0, limit))
    .map((h) => ({ id: h.id, title: h.title, snippet: h.snippet, titleHits: h.titleHits }))
}

/** The tag terms of a query, for highlighting the active tag in the tag pane. */
export function queryTags(query: NoteQuery): string[] {
  return query.terms
    .filter((t) => t.kind === 'tag' && !t.negate)
    .map((t) => (t as { value: string }).value)
}

/** Builds a query line that filters by one tag (replacing other tag terms). */
export function queryForTag(current: string, tag: string): string {
  const parsed = parseNoteQuery(current)
  const rest = parsed.terms.filter((t) => t.kind !== 'tag' || t.negate)
  const parts = rest.map(termToText)
  parts.unshift('#' + normalizeTag(tag))
  return parts.join(' ')
}

/** Turns a parsed term back into query text. */
export function termToText(term: QueryTerm): string {
  const neg = term.negate ? '-' : ''
  switch (term.kind) {
    case 'word':
      return neg + term.value
    case 'phrase':
      return `${neg}"${term.value}"`
    case 'title':
      return /\s/.test(term.value) ? `${neg}title:"${term.value}"` : `${neg}title:${term.value}`
    case 'tag':
      return `${neg}#${term.value}`
    case 'property': {
      const c = term.clause
      const neg2 = c.negate ? '-' : ''
      if (c.op === 'exists') return `${neg2}[${c.name}]`
      const value = c.value ?? ''
      return `${neg2}[${c.name}${c.op}${/\s/.test(value) ? `"${value}"` : value}]`
    }
  }
}

/** Builds a query line that filters by a property clause, replacing a clause on the same name. */
export function queryForProperty(current: string, clause: Omit<PropertyClause, 'negate'>): string {
  const parsed = parseNoteQuery(current)
  const key = clause.name.toLocaleLowerCase('en')
  const rest = parsed.terms.filter(
    (t) => t.kind !== 'property' || t.clause.name.toLocaleLowerCase('en') !== key,
  )
  return [
    ...rest.map(termToText),
    termToText({ kind: 'property', clause: { ...clause, negate: false }, negate: false }),
  ].join(' ')
}
