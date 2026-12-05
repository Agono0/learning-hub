/**
 * Links inside a block's words (spec 06.99, DSG-10000..DSG-10004).
 *
 * A link is part of the block's words, not a block of its own: an `href` mark on the runs the user
 * pasted. The app reads nothing behind an address, so a paste never fetches a page, never fills in
 * a title and never adds a tracking part. The address is kept exactly as the user pasted it, which
 * is why this module validates with `URL` but returns the raw string rather than `url.href` (that
 * would add a trailing slash or rewrite the host).
 *
 * Only the web's own schemes make a link. `javascript:` would run on a reader's device, and an
 * address that opens a program (`mailto:`, `tel:`, an app scheme) cannot be known safe from here, so
 * both stay words. An address without a scheme stays words too: the app never guesses a missing
 * start.
 *
 * Two links pasted next to each other with the same address read as one link, because the runs are
 * merged when their marks are equal and the two words and the two destinations are identical. The
 * cap below counts link segments, so such a pair counts once.
 */
import {
  deleteRange,
  insertText,
  marksAt,
  normalizeRuns,
  runsLength,
  sliceRuns,
  toPlainText,
  type Marks,
  type Run,
  type Runs,
} from './text'

/** DSG-10003 rule 2: a block holds at most fifty links, and the next one is refused in one line. */
export const MAX_LINKS_PER_BLOCK = 50

/** The `rel` a reader's browser gets. Nothing is counted and no redirect stands in between. */
export const LINK_REL = 'noopener noreferrer nofollow'
export const LINK_TARGET = '_blank'

/** The mark schema caps an address at 4096 characters. */
const MAX_ADDRESS_CHARS = 4096

const WEB_SCHEMES = new Set(['http:', 'https:'])

/**
 * The address a paste can become a link, exactly as the user pasted it (trimmed), or null when it
 * is not a single web address. A paste holding spaces, a line break or a second token is words.
 */
export function readWebAddress(raw: string): string | null {
  const trimmed = raw
  if (raw !== raw.trim()) return null
  if (!/^https?:\/\//i.test(raw)) return null
  if (trimmed.length === 0 || trimmed.length > MAX_ADDRESS_CHARS) return null
  if (/\s/.test(trimmed)) return null
  let parsed: URL
  try {
    parsed = new URL(trimmed)
  } catch {
    return null
  }
  if (!WEB_SCHEMES.has(parsed.protocol)) return null
  if (parsed.hostname.length === 0) return null
  return trimmed
}

/**
 * The address to hand a browser, or null when the app must not make it clickable. Used on the way
 * out as well as in, so a stored `javascript:` mark can never become a live link.
 */
export function safeHref(href: string | undefined): string | null {
  if (typeof href !== 'string' || href.length === 0) return null
  return readWebAddress(href)
}

export interface LinkSpan {
  start: number
  end: number
  href: string
}

/** Every link in the runs, in order, with its character range in the block's words. */
export function linkSpans(runs: readonly Run[]): LinkSpan[] {
  const out: LinkSpan[] = []
  let pos = 0
  for (const run of runs) {
    const start = pos
    const end = pos + run.t.length
    pos = end
    if (run.m?.href) out.push({ start, end, href: run.m.href })
  }
  return out
}

export function countLinks(runs: readonly Run[]): number {
  return linkSpans(runs).length
}

export function canAddLink(runs: readonly Run[]): boolean {
  return countLinks(runs) < MAX_LINKS_PER_BLOCK
}

export type PasteKind = 'link' | 'text' | 'link-cap'

export interface PasteOutcome {
  runs: Runs
  /** `link` when the paste became a link, `text` when it stayed words, `link-cap` when refused. */
  kind: PasteKind
}

/**
 * Paste into the runs, replacing `[from, to)` with the pasted text. One web address becomes a link
 * whose words are that address; anything else becomes plain words. At the cap the runs are returned
 * unchanged and the caller says so in one line, rather than dropping the user's paste silently.
 */
export function pasteIntoRuns(
  runs: readonly Run[],
  from: number,
  to: number,
  raw: string,
): PasteOutcome {
  const cleared = deleteRange(runs, from, to)
  const address = readWebAddress(raw)
  if (address === null) return { runs: insertText(cleared, from, raw, {}), kind: 'text' }
  // At the cap the words still land, so a paste is never lost; only the link is refused.
  if (!canAddLink(cleared))
    return { runs: insertText(cleared, from, address, {}), kind: 'link-cap' }
  return { runs: insertText(cleared, from, address, { href: address }), kind: 'link' }
}

/**
 * The runs for the same block after its words became `nextText`, keeping every mark outside the
 * changed region. Typing inside a link's words therefore keeps the link and its address: the words
 * change, where the link goes does not.
 */

/**
 * Marks for text inserted at `start` when `[start, endOld)` was replaced. Text typed before a link
 * never gains it; text typed into a link's words keeps the link, because the words changed and the
 * address did not.
 */
function marksForEdit(runs: readonly Run[], start: number, endOld: number): Marks | undefined {
  if (start > 0) return marksAt(runs, start)
  const first = marksAt(runs, 0)
  if (!first) return undefined
  const replacesLinkStart =
    endOld > 0 && linkSpans(runs).some((span) => span.start === 0 && endOld <= span.end)
  if (replacesLinkStart) return first
  return { ...first, href: undefined }
}

export function spliceRuns(runs: readonly Run[], nextText: string): Runs {
  const current = toPlainText(runs)
  if (current === nextText) return normalizeRuns(runs)
  const max = Math.min(current.length, nextText.length)
  let start = 0
  while (start < max && current[start] === nextText[start]) start++
  let endOld = current.length
  let endNew = nextText.length
  while (endOld > start && endNew > start && current[endOld - 1] === nextText[endNew - 1]) {
    endOld--
    endNew--
  }
  const inserted = nextText.slice(start, endNew)
  const cleared = deleteRange(runs, start, endOld)
  return normalizeRuns(insertText(cleared, start, inserted, marksForEdit(runs, start, endOld)))
}

/**
 * The words a find box searches (DSG-10003 rule 3): the block's text, never an address kept apart
 * from it. A link stores only the words it shows, so the address is never searched unless the user
 * made the address the words.
 */
export function searchableText(runs: readonly Run[]): string {
  return toPlainText(sliceRuns(runs, 0, runsLength(runs)))
}
