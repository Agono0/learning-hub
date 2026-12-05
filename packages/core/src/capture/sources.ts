/**
 * CaptureSourceRecord library and bibliography (spec 17.29, REF-001 to REF-004).
 *
 * A source is a document, link or book that captures come from. The library lists every source
 * with its metadata and the captures attached to it (REF-001), finds duplicates by URL key or by
 * a title-author-year hash (rule 5), sorts by author, year or title (rule 4), and writes a
 * bibliography in four formats: APA 7, MLA 9, BibTeX and RIS (REF-002 to REF-004).
 *
 * The citation text is built by rules written down here, not by a library: APA and MLA have many
 * cases and this module supports the common ones (web page, book, article) and says so in the
 * output when a field is missing, with `[n.d.]` for a missing year as both styles require.
 * Pure: no I/O, no clock besides the `now` the caller passes for the access date.
 */

export type CaptureSourceKind = 'web' | 'book' | 'article' | 'document'

export interface CaptureSourceRecord {
  id: number
  kind: CaptureSourceKind
  title: string
  /** Authors as "Family, Given" or a single organisation name. */
  authors: string[]
  /** Four digit year, or null when unknown. */
  year: number | null
  url: string | null
  publisher: string | null
  /** Journal or site name. */
  container: string | null
  doi: string | null
  isbn: string | null
  pages: string | null
  /** Ids of the captures attached to this source. */
  captureIds: number[]
}

/** Tracking parameters dropped from a URL before it is compared. */
const TRACKING = /^(utm_[a-z]+|fbclid|gclid|mc_cid|mc_eid|ref|ref_src|igshid|spm)$/i

/**
 * The comparison key of a URL: lower-case host without `www`, no fragment, no tracking
 * parameters, remaining parameters sorted, no trailing slash. Returns null for text that is not an
 * http(s) URL so a note title is never mistaken for one.
 */
export function urlKey(raw: string | null | undefined): string | null {
  if (!raw) return null
  let u: URL
  try {
    u = new URL(raw.trim())
  } catch {
    return null
  }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return null
  const host = u.hostname.toLowerCase().replace(/^www\./, '')
  const params = [...u.searchParams.entries()]
    .filter(([k]) => !TRACKING.test(k))
    .sort((a, b) => a[0].localeCompare(b[0]) || a[1].localeCompare(b[1]))
  const query = params.map(([k, v]) => `${k}=${v}`).join('&')
  const path = u.pathname.replace(/\/+$/, '')
  return `${host}${path}${query ? `?${query}` : ''}`
}

const fold = (s: string) =>
  s
    .normalize('NFKC')
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()

/** A stable key from the title, first author's family name and year, for sources without a URL. */
export function metadataKey(s: Pick<CaptureSourceRecord, 'title' | 'authors' | 'year'>): string {
  const family = fold((s.authors[0] ?? '').split(',')[0] ?? '')
  return `${fold(s.title)}|${family}|${s.year ?? ''}`
}

export interface CaptureDuplicateGroup {
  /** `url:` or `meta:` key shared by the group. */
  key: string
  ids: number[]
}

/**
 * Group sources that are the same thing. Sources with a URL key match on it; an ISBN or DOI also
 * matches; the rest match on title, family name and year. A source can only be in one group, and
 * the strongest key (DOI, ISBN, URL, then metadata) wins.
 */
export function findCaptureDuplicates(sources: CaptureSourceRecord[]): CaptureDuplicateGroup[] {
  const keyOf = (s: CaptureSourceRecord): string => {
    if (s.doi) return `doi:${s.doi.toLowerCase().replace(/^https?:\/\/(dx\.)?doi\.org\//, '')}`
    if (s.isbn) return `isbn:${s.isbn.replace(/[^0-9X]/gi, '').toUpperCase()}`
    const u = urlKey(s.url)
    if (u) return `url:${u}`
    return `meta:${metadataKey(s)}`
  }
  const groups = new Map<string, number[]>()
  for (const s of sources) {
    if (!s.title.trim() && !s.url) continue
    const k = keyOf(s)
    groups.set(k, [...(groups.get(k) ?? []), s.id])
  }
  return [...groups.entries()]
    .filter(([, ids]) => ids.length > 1)
    .map(([key, ids]) => ({ key, ids: ids.sort((a, b) => a - b) }))
    .sort((a, b) => a.ids[0]! - b.ids[0]!)
}

export type SourceSort = 'author' | 'year' | 'title'

/** Sort a copy of the list. Missing authors and years go last; ties break on title then id. */
export function sortSources(
  sources: CaptureSourceRecord[],
  by: SourceSort,
  dir: 'asc' | 'desc' = 'asc',
): CaptureSourceRecord[] {
  const cmp = (a: CaptureSourceRecord, b: CaptureSourceRecord): number => {
    const missing = (x: boolean, y: boolean) => (x === y ? 0 : x ? 1 : -1)
    let r = 0
    if (by === 'author') {
      const fa = fold(a.authors[0] ?? '')
      const fb = fold(b.authors[0] ?? '')
      r = missing(!fa, !fb) || fa.localeCompare(fb)
    } else if (by === 'year') {
      r = missing(a.year === null, b.year === null) || (a.year ?? 0) - (b.year ?? 0)
    } else {
      r = fold(a.title).localeCompare(fold(b.title))
    }
    return r || fold(a.title).localeCompare(fold(b.title)) || a.id - b.id
  }
  const sorted = [...sources].sort(cmp)
  if (dir === 'asc') return sorted
  // Descending keeps "missing last" so an unknown year never leads the list.
  const known = sorted.filter((s) =>
    by === 'author' ? s.authors[0] : by === 'year' ? s.year !== null : true,
  )
  const unknown = sorted.filter((s) => !known.includes(s))
  return [...known.reverse(), ...unknown]
}

/** Case-insensitive search over title, authors, publisher, container and URL. */
export function searchSources(
  sources: CaptureSourceRecord[],
  query: string,
): CaptureSourceRecord[] {
  const q = fold(query)
  if (!q) return sources
  const words = q.split(' ')
  return sources.filter((s) => {
    const hay = fold(
      [s.title, ...s.authors, s.publisher ?? '', s.container ?? '', s.url ?? ''].join(' '),
    )
    return words.every((w) => hay.includes(w))
  })
}

export type SourceError = 'no-title' | 'bad-year' | 'bad-url' | 'bad-doi' | 'bad-isbn'

/** Check a source before it is saved. Returns every problem, not only the first. */
export function validateSource(s: Partial<CaptureSourceRecord>): SourceError[] {
  const errors: SourceError[] = []
  if (!s.title?.trim()) errors.push('no-title')
  if (s.year != null && (!Number.isInteger(s.year) || s.year < 1000 || s.year > 2200))
    errors.push('bad-year')
  if (s.url && urlKey(s.url) === null) errors.push('bad-url')
  if (s.doi && !/^(https?:\/\/(dx\.)?doi\.org\/)?10\.\d{4,9}\/\S+$/i.test(s.doi.trim()))
    errors.push('bad-doi')
  if (s.isbn && !isValidIsbn(s.isbn)) errors.push('bad-isbn')
  return errors
}

/** ISBN-10 or ISBN-13 with its check digit, hyphens and spaces ignored. */
export function isValidIsbn(raw: string): boolean {
  const d = raw.replace(/[\s-]/g, '').toUpperCase()
  if (/^\d{9}[\dX]$/.test(d)) {
    let sum = 0
    for (let i = 0; i < 10; i += 1) sum += (d[i] === 'X' ? 10 : Number(d[i])) * (10 - i)
    return sum % 11 === 0
  }
  if (/^\d{13}$/.test(d)) {
    let sum = 0
    for (let i = 0; i < 13; i += 1) sum += Number(d[i]) * (i % 2 === 0 ? 1 : 3)
    return sum % 10 === 0
  }
  return false
}

export type BibliographyStyle = 'apa' | 'mla' | 'bibtex' | 'ris'

interface Name {
  family: string
  given: string
  org: boolean
}

function parseName(raw: string): Name {
  const t = raw.trim()
  if (t.includes(',')) {
    const [family, ...rest] = t.split(',')
    return { family: family!.trim(), given: rest.join(',').trim(), org: false }
  }
  // A single token or a phrase with no comma is an organisation unless it looks like "Given Family".
  const words = t.split(/\s+/)
  if (words.length === 2 && /^\p{Lu}/u.test(words[0]!) && /^\p{Lu}/u.test(words[1]!)) {
    return { family: words[1]!, given: words[0]!, org: false }
  }
  return { family: t, given: '', org: true }
}

const initials = (given: string): string =>
  given
    .split(/[\s-]+/)
    .filter(Boolean)
    .map((g) => `${g[0]!.toLocaleUpperCase()}.`)
    .join(' ')

function apaAuthors(names: Name[]): string {
  const f = names.map((n) => (n.org || !n.given ? n.family : `${n.family}, ${initials(n.given)}`))
  if (f.length === 0) return ''
  if (f.length === 1) return f[0]!
  if (f.length === 2) return `${f[0]}, & ${f[1]}`
  if (f.length <= 20) return `${f.slice(0, -1).join(', ')}, & ${f[f.length - 1]}`
  return `${f.slice(0, 19).join(', ')}, . . . ${f[f.length - 1]}`
}

function mlaAuthors(names: Name[]): string {
  if (names.length === 0) return ''
  const first = names[0]!
  const firstText = first.org || !first.given ? first.family : `${first.family}, ${first.given}`
  if (names.length === 1) return firstText
  if (names.length === 2) {
    const s = names[1]!
    return `${firstText}, and ${s.org || !s.given ? s.family : `${s.given} ${s.family}`}`
  }
  return `${firstText}, et al`
}

const stripDot = (s: string) => s.replace(/\.+$/, '')
const endWithDot = (s: string) => (/[.?!]$/.test(s) ? s : `${s}.`)

/** Format an access date as "December 2, 2026" in English for MLA. */
function longDate(d: Date): string {
  const months = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ]
  return `${months[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`
}

function doiUrl(doi: string): string {
  return /^https?:/i.test(doi) ? doi : `https://doi.org/${doi.trim()}`
}

/** APA 7 reference entry. */
export function formatApa(s: CaptureSourceRecord): string {
  const names = s.authors.map(parseName)
  const authors = apaAuthors(names)
  const year = s.year ?? 'n.d.'
  const title = stripDot(s.title.trim())
  const lead = authors ? `${endWithDot(authors)} (${year}).` : `${title}. (${year}).`
  const tail: string[] = []
  const link = s.doi ? doiUrl(s.doi) : (s.url ?? '')
  if (s.kind === 'book') {
    if (authors) tail.push(`${title}.`)
    else tail.length = 0
    if (s.publisher) tail.push(`${stripDot(s.publisher)}.`)
  } else if (s.kind === 'article') {
    if (authors) tail.push(`${title}.`)
    if (s.container) tail.push(`${stripDot(s.container)}${s.pages ? `, ${s.pages}` : ''}.`)
  } else {
    if (authors) tail.push(`${title}.`)
    if (s.container) tail.push(`${stripDot(s.container)}.`)
    else if (s.publisher) tail.push(`${stripDot(s.publisher)}.`)
  }
  if (link) tail.push(link)
  return [lead, ...tail].join(' ').replace(/\s+/g, ' ').trim()
}

/** MLA 9 works-cited entry. `now` supplies the access date for web sources. */
export function formatMla(s: CaptureSourceRecord, now: Date = new Date()): string {
  const authors = mlaAuthors(s.authors.map(parseName))
  const parts: string[] = []
  if (authors) parts.push(endWithDot(authors))
  const title = stripDot(s.title.trim())
  if (s.kind === 'book') parts.push(`${title}.`)
  else parts.push(`"${title}."`)
  const container: string[] = []
  if (s.kind !== 'book' && s.container) container.push(stripDot(s.container))
  if (s.publisher) container.push(stripDot(s.publisher))
  if (s.year) container.push(String(s.year))
  if (s.pages) container.push(`pp. ${s.pages}`)
  const link = s.doi ? doiUrl(s.doi) : s.url ? s.url.replace(/^https?:\/\//, '') : ''
  if (link) container.push(link)
  if (container.length > 0) parts.push(`${container.join(', ')}.`)
  if (s.kind === 'web' && s.url && !s.doi) parts.push(`Accessed ${longDate(now)}.`)
  return parts.join(' ').replace(/\s+/g, ' ').trim()
}

/** A BibTeX cite key: family name of the first author, the year, the first long word of the title. */
export function bibtexKey(s: CaptureSourceRecord, taken: Set<string> = new Set()): string {
  const family = fold(parseName(s.authors[0] ?? '').family).replace(/\s+/g, '') || 'anon'
  const word =
    fold(s.title)
      .split(' ')
      .find((w) => w.length > 3) ?? 'untitled'
  const base = `${family}${s.year ?? 'nd'}${word}`.replace(/[^\p{L}\p{N}]/gu, '')
  let key = base
  for (let n = 2; taken.has(key); n += 1) key = `${base}${n}`
  return key
}

const bibEscape = (v: string) =>
  v
    .replace(/([{}\\])/g, '\\$1')
    .replace(/\s+/g, ' ')
    .trim()

/** BibTeX entry. Authors are joined with ` and `; a missing field is left out, not written blank. */
export function formatBibtex(s: CaptureSourceRecord, key: string): string {
  const type =
    s.kind === 'book'
      ? 'book'
      : s.kind === 'article'
        ? 'article'
        : s.kind === 'web'
          ? 'misc'
          : 'misc'
  const fields: [string, string | null][] = [
    ['author', s.authors.length ? s.authors.map(bibEscape).join(' and ') : null],
    ['title', bibEscape(s.title)],
    ['year', s.year ? String(s.year) : null],
    [
      s.kind === 'article' ? 'journal' : 'howpublished',
      s.container ? bibEscape(s.container) : null,
    ],
    ['publisher', s.publisher ? bibEscape(s.publisher) : null],
    ['pages', s.pages ? s.pages.replace(/[–—]/g, '--') : null],
    ['doi', s.doi ? s.doi.replace(/^https?:\/\/(dx\.)?doi\.org\//i, '') : null],
    ['isbn', s.isbn ? s.isbn.replace(/\s/g, '') : null],
    ['url', s.url],
  ]
  const body = fields
    .filter((f): f is [string, string] => f[1] !== null && f[1] !== '')
    .map(([k, v]) => `  ${k} = {${v}}`)
    .join(',\n')
  return `@${type}{${key},\n${body}\n}`
}

/** RIS record (TY ... ER). */
export function formatRis(s: CaptureSourceRecord): string {
  const ty =
    s.kind === 'book' ? 'BOOK' : s.kind === 'article' ? 'JOUR' : s.kind === 'web' ? 'ELEC' : 'GEN'
  const lines: string[] = [`TY  - ${ty}`]
  for (const a of s.authors) lines.push(`AU  - ${a.trim()}`)
  lines.push(`TI  - ${s.title.trim()}`)
  if (s.year) lines.push(`PY  - ${s.year}`)
  if (s.container) lines.push(`T2  - ${s.container.trim()}`)
  if (s.publisher) lines.push(`PB  - ${s.publisher.trim()}`)
  if (s.pages) {
    const [sp, ep] = s.pages.split(/[-–—]+/)
    if (sp) lines.push(`SP  - ${sp.trim()}`)
    if (ep) lines.push(`EP  - ${ep.trim()}`)
  }
  if (s.doi) lines.push(`DO  - ${s.doi.replace(/^https?:\/\/(dx\.)?doi\.org\//i, '')}`)
  if (s.isbn) lines.push(`SN  - ${s.isbn.replace(/\s/g, '')}`)
  if (s.url) lines.push(`UR  - ${s.url}`)
  lines.push('ER  - ')
  return lines.join('\r\n')
}

/**
 * Write a whole bibliography. APA and MLA sort by first author then year then title (their own
 * rule), BibTeX and RIS keep library order. Entries are separated by a blank line.
 */
export function formatBibliography(
  sources: CaptureSourceRecord[],
  style: BibliographyStyle,
  now: Date = new Date(),
): string {
  if (style === 'apa' || style === 'mla') {
    const ordered = [...sources].sort((a, b) => {
      const fa = fold(a.authors[0] ?? '')
      const fb = fold(b.authors[0] ?? '')
      if (!fa !== !fb) return fa ? -1 : 1
      return (
        fa.localeCompare(fb) ||
        (a.year ?? Infinity) - (b.year ?? Infinity) ||
        fold(a.title).localeCompare(fold(b.title)) ||
        a.id - b.id
      )
    })
    return ordered.map((s) => (style === 'apa' ? formatApa(s) : formatMla(s, now))).join('\n\n')
  }
  if (style === 'bibtex') {
    const taken = new Set<string>()
    return sources
      .map((s) => {
        const key = bibtexKey(s, taken)
        taken.add(key)
        return formatBibtex(s, key)
      })
      .join('\n\n')
  }
  return sources.map(formatRis).join('\r\n\r\n')
}
