/**
 * Reference targets (`[[Page#Heading]]`, `[[Page#^BLOCKID]]`) and heading keys.
 *
 * Pure helpers, no storage. The text inside `[[ ]]` is read in two steps: the alias splits at the
 * first `|`, then the target splits at the first `#`. Whatever follows that `#` is a block id when
 * it is `^` plus a block id, and heading text otherwise (later `#` characters stay in the heading).
 * An empty page part means the reference points inside the current page. Nothing is trimmed, so the
 * result equals what the Markdown reader stores.
 */

import { normalizePageTarget, resolveFragment } from '../pages/links'
import type { Block } from './tree'

const TOKEN_RE = /^[0-9A-HJKMNP-TV-Za-hjkmnp-tv-z]{26}$/

/** True for 26 Crockford base32 characters in either case. */
export function isBlockIdToken(value: unknown): value is string {
  return typeof value === 'string' && TOKEN_RE.test(value)
}

/** The stored (uppercase) form of a block id token, or null when it is not one. */
export function normalizeBlockId(value: unknown): string | null {
  return isBlockIdToken(value) ? value.toUpperCase() : null
}

export interface ParsedRefTarget {
  /** Page title as written. Empty for a same-page reference. */
  page: string
  /** Display text after the first `|`, when not empty. */
  alias?: string
  /** Heading text after the first `#`, as written. Never set together with `blockId`. */
  heading?: string
  /** Stored (uppercase) block id from `#^ID`. */
  blockId?: string
}

/**
 * Parse the inside of `[[...]]` exactly the way `markdownToRuns` reads it: no trimming anywhere.
 * Never throws.
 */
export function parseRefTarget(raw: string): ParsedRefTarget {
  const bar = raw.indexOf('|')
  const target = bar >= 0 ? raw.slice(0, bar) : raw
  const alias = bar >= 0 ? raw.slice(bar + 1) : ''
  const hash = target.indexOf('#')
  const out: ParsedRefTarget = { page: hash >= 0 ? target.slice(0, hash) : target }
  const fragment = hash >= 0 ? target.slice(hash + 1) : ''
  if (fragment !== '') {
    const id = fragment.startsWith('^') ? normalizeBlockId(fragment.slice(1)) : null
    if (id) out.blockId = id
    else out.heading = fragment
  }
  if (alias !== '') out.alias = alias
  return out
}

/**
 * Comparison key for heading text. It is the rule the link resolver applies (`normalizePageTarget`),
 * so a key match here is a match there.
 */
export function headingKey(text: string): string {
  return normalizePageTarget(text)
}

export type RefAnchor =
  | { status: 'page'; block: null }
  | { status: 'found'; block: Block }
  | { status: 'missing'; block: null }

/**
 * Where a parsed reference points on its target page. A reference with no fragment points at the
 * page. A fragment that finds no live block is `missing`; the page link itself stays valid. This
 * calls the shipped `resolveFragment`, so duplicate-heading and id-case rules are the resolver's.
 */
export function resolveRefAnchor(
  parsed: ParsedRefTarget,
  blocks: readonly Block[],
  targetPageId: string,
): RefAnchor {
  if (!parsed.heading && !parsed.blockId) return { status: 'page', block: null }
  const block = resolveFragment(blocks, targetPageId, {
    heading: parsed.heading,
    blockId: parsed.blockId,
  })
  return block ? { status: 'found', block } : { status: 'missing', block: null }
}

/** Trailing `^ID` token on a line: returns the text without it and the stored id. */
export function takeBlockIdToken(line: string): { text: string; id: string | null } {
  const m = /(^|[ \t])\^([0-9A-Za-z]{26})[ \t]*$/.exec(line)
  const id = m ? normalizeBlockId(m[2]) : null
  if (!m || !id) return { text: line, id: null }
  return { text: line.slice(0, m.index), id }
}

/** True when a line ends in something the importer would read as a `^ID` token. */
export function endsWithBlockIdToken(line: string): boolean {
  return takeBlockIdToken(line).id !== null
}
