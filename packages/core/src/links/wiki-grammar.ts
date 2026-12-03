/**
 * Wiki link grammar (spec 05.14 KNW-281).
 *
 * Forms: `[[Title]]`, `[[Title|alias]]`, `[[Title#Heading]]`,
 * `[[Title#^blockid]]` and `[[#Heading]]` for the same page. A target cannot
 * hold `[`, `]`, `|` or a line break; the first `#` after the title splits
 * page from section. Leading and trailing spaces trim, inner runs stay as
 * typed. An alias is plain text of at most 120 characters and never changes
 * the stored target. `[[]]` is not a link, nested brackets make it not a
 * link, and a closing bracket inside a code span or fence never converts.
 *
 * Pure: the parser returns positions and does not edit the document.
 */
import { normalizePageTarget } from '../pages/links'

export const ALIAS_LIMIT = 120

export type LinkForm = 'page' | 'alias' | 'heading' | 'block' | 'same-page-heading'

export interface WikiLink {
  form: LinkForm
  /** As typed, trimmed; empty for a same-page heading link. */
  target: string
  /** Section or block id after the first `#`, without the `^`. */
  section?: string
  blockId?: string
  alias?: string
  /** Characters of the whole `[[...]]` in the source text. */
  start: number
  end: number
  /** What the chip shows: the alias when there is one, else the target and section. */
  display: string
}

const FORBIDDEN = /[[\]\r\n]/

/** Parses one candidate at `start`, which must be `[[`. */
function parseAt(text: string, start: number): WikiLink | null {
  const close = text.indexOf(']]', start + 2)
  if (close < 0) return null
  const body = text.slice(start + 2, close)
  if (body === '') return null
  if (FORBIDDEN.test(body)) return null

  const bar = body.indexOf('|')
  const left = (bar < 0 ? body : body.slice(0, bar)).trim()
  const aliasRaw = bar < 0 ? undefined : body.slice(bar + 1).trim()
  if (aliasRaw !== undefined && (aliasRaw === '' || [...aliasRaw].length > ALIAS_LIMIT)) return null
  if (bar >= 0 && body.indexOf('|', bar + 1) >= 0) return null

  const hash = left.indexOf('#')
  const target = (hash < 0 ? left : left.slice(0, hash)).trim()
  const rawSection = hash < 0 ? undefined : left.slice(hash + 1).trim()

  if (target === '' && rawSection === undefined) return null

  const isBlock = rawSection !== undefined && rawSection.startsWith('^')
  const section =
    rawSection === undefined ? undefined : isBlock ? rawSection.slice(1).trim() : rawSection
  if (rawSection !== undefined && (section === '' || section === undefined)) return null

  const form: LinkForm =
    target === ''
      ? 'same-page-heading'
      : aliasRaw !== undefined
        ? 'alias'
        : isBlock
          ? 'block'
          : section !== undefined
            ? 'heading'
            : 'page'
  const shown =
    aliasRaw ?? (section === undefined ? target : `${target}#${isBlock ? '^' : ''}${section}`)

  return {
    form,
    target,
    ...(section === undefined ? {} : { section }),
    ...(isBlock ? { blockId: section } : {}),
    ...(aliasRaw === undefined ? {} : { alias: aliasRaw }),
    start,
    end: close + 2,
    display: shown,
  }
}

export interface ParseResult {
  links: WikiLink[]
  /** Text ranges that stayed as typed text, so the editor can leave them alone. */
  skipped: { start: number; end: number; reason: 'empty' | 'nested' | 'code' }[]
}

/** Code spans and fences never convert, so their brackets are recorded as skipped. */
function codeRanges(text: string): { start: number; end: number }[] {
  const ranges: { start: number; end: number }[] = []
  const fence = /```[\s\S]*?```/g
  for (const m of text.matchAll(fence))
    ranges.push({ start: m.index ?? 0, end: (m.index ?? 0) + m[0].length })
  const span = /`[^`\n]*`/g
  for (const m of text.matchAll(span)) {
    const s = m.index ?? 0
    if (!ranges.some((r) => s >= r.start && s < r.end))
      ranges.push({ start: s, end: s + m[0].length })
  }
  return ranges
}

/** Every link in a block of text, in order. */
export function parseWikiLinks(text: string): ParseResult {
  const links: WikiLink[] = []
  const skipped: ParseResult['skipped'] = []
  const code = codeRanges(text)
  let i = 0
  while (i < text.length) {
    const start = text.indexOf('[[', i)
    if (start < 0) break
    const inCode = code.find((r) => start >= r.start && start < r.end)
    if (inCode) {
      skipped.push({ start, end: inCode.end, reason: 'code' })
      i = inCode.end
      continue
    }
    const link = parseAt(text, start)
    if (link) {
      links.push(link)
      i = link.end
      continue
    }
    const close = text.indexOf(']]', start + 2)
    const body = close < 0 ? '' : text.slice(start + 2, close)
    skipped.push({
      start,
      end: close < 0 ? start + 2 : close + 2,
      reason: body === '' ? 'empty' : 'nested',
    })
    i = close < 0 ? start + 2 : close + 2
  }
  return { links, skipped }
}

/** Compares by the normalized form, so spacing and Arabic letter variants match. */
export function sameTarget(a: string, b: string): boolean {
  return normalizePageTarget(a) === normalizePageTarget(b)
}

/** Typing the closing bracket converts in one step: the caller replaces this range with a link node. */
export function conversionAt(text: string, caret: number): WikiLink | null {
  if (caret < 4) return null
  if (!text.slice(0, caret).endsWith(']]')) return null
  const start = text.lastIndexOf('[[', caret)
  if (start < 0) return null
  const link = parseAt(text, start)
  return link && link.end === caret ? link : null
}
