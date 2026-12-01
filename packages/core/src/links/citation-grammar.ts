/**
 * Citation grammar (spec 05.29 KNW-341).
 *
 * Forms: `[@key]`, `[@key, p. 12]` and `[@key1; @key2]`. A key is 3 to 40
 * characters of letters, digits, hyphen, underscore and colon. The locator
 * after the comma is free text up to 60 characters with a label from the
 * fixed list page, chapter, section. A key with no source is a pending
 * citation with a dashed mark. A citation inside code is never converted.
 *
 * Pure: parsing and rendering only.
 */

export const CITATION_LABEL_LIMIT = 60
export const CITATION_LOCATOR_LABELS = ['page', 'chapter', 'section'] as const
export type CitationLocatorLabel = (typeof CITATION_LOCATOR_LABELS)[number]

const KEY = /^[A-Za-z0-9_:-]{3,40}$/

export interface CitationMember {
  key: string
  locator?: string
  label?: CitationLocatorLabel
}

export interface Citation {
  members: CitationMember[]
  start: number
  end: number
  group: boolean
}

export type KeyCheck = { ok: true; key: string } | { ok: false; refused: 'bad-key' | 'bad-locator' }

/** Splits `p. 12` into the fixed label and the free text after it. */
function parseLocator(raw: string): { locator: string; label: CitationLocatorLabel } | null {
  const t = raw.trim()
  if (t === '') return null
  const m = /^(pages?|p|chapters?|ch|sections?|sec)\.?\s*(.*)$/i.exec(t)
  const word = m ? m[1]!.toLowerCase() : ''
  const label: CitationLocatorLabel = word.startsWith('ch')
    ? 'chapter'
    : word.startsWith('sec')
      ? 'section'
      : 'page'
  const locator = m ? m[2]!.trim() : t
  if ([...locator].length > CITATION_LABEL_LIMIT) return null
  return { locator, label }
}

export function checkCitationKey(raw: string): KeyCheck {
  const key = raw.trim()
  return KEY.test(key) ? { ok: true, key } : { ok: false, refused: 'bad-key' }
}

function parseMember(raw: string): CitationMember | null {
  const [keyPart = '', ...rest] = raw.split(',')
  const k = checkCitationKey(keyPart)
  if (!k.ok) return null
  if (rest.length === 0) return { key: k.key }
  const loc = parseLocator(rest.join(','))
  if (!loc) return null
  return { key: k.key, ...loc }
}

/** Parses one `[@...]` at `start`, which must be `[@`. */
function parseAt(text: string, start: number): Citation | null {
  const close = text.indexOf(']', start + 2)
  if (close < 0) return null
  const body = text.slice(start + 2, close)
  const [first = '', ...others] = body.split(';').map((p) => p.trim())
  if (first.startsWith('@') || others.some((p) => !p.startsWith('@'))) return null
  const members = [parseMember(first), ...others.map((p) => parseMember(p.slice(1)))]
  if (members.some((m) => m === null)) return null
  return { members: members as CitationMember[], start, end: close + 1, group: others.length > 0 }
}

function codeRanges(text: string): { start: number; end: number }[] {
  const out: { start: number; end: number }[] = []
  for (const m of text.matchAll(/```[\s\S]*?```/g))
    out.push({ start: m.index ?? 0, end: (m.index ?? 0) + m[0].length })
  for (const m of text.matchAll(/`[^`\n]*`/g)) {
    const s = m.index ?? 0
    if (!out.some((r) => s >= r.start && s < r.end)) out.push({ start: s, end: s + m[0].length })
  }
  return out
}

/** Every citation in a block, in order. Code spans and fences are left alone. */
export function parseCitations(text: string): Citation[] {
  const out: Citation[] = []
  const code = codeRanges(text)
  let i = 0
  while (i < text.length) {
    const start = text.indexOf('[@', i)
    if (start < 0) break
    if (code.some((r) => start >= r.start && start < r.end)) {
      i = start + 2
      continue
    }
    const c = parseAt(text, start)
    if (c) {
      out.push(c)
      i = c.end
    } else i = start + 2
  }
  return out
}

export interface RenderedCitationMember {
  key: string
  pending: boolean
  label: string
}

/** The chip shows author and year in the active style; a key with no source shows pending. */
export function renderCitation(
  citation: Citation,
  sources: Readonly<Record<string, { author: string; year: number }>>,
): RenderedCitationMember[] {
  return citation.members.map((m) => {
    const s = sources[m.key]
    if (!s) return { key: m.key, pending: true, label: m.key }
    return {
      key: m.key,
      pending: false,
      label: `${s.author} ${s.year}${m.locator ? `, ${m.locator}` : ''}`,
    }
  })
}

/** A source picker opens on the at sign, like the link autocomplete. */
export function opensPicker(text: string, caret: number): boolean {
  return text.slice(Math.max(0, caret - 2), caret) === '[@'
}

/** Suggestions match a key prefix, so a typed key narrows the list. */
export function suggestSources(
  query: string,
  sources: readonly { key: string; author: string; year: number }[],
): { key: string; author: string; year: number }[] {
  const q = query.trim().toLowerCase()
  return sources.filter((s) => q === '' || s.key.toLowerCase().startsWith(q))
}
