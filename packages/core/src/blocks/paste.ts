/**
 * Paste rules (spec 02.05 BLK-090).
 *
 * The first present format wins, in this order: the internal block payload,
 * text/html, text/markdown, text/plain. An internal payload carries a schema
 * version, and a newer payload pastes only the fields this app understands
 * while the rest stays plain text. HTML is sanitized against the allowlist by
 * unwrapping a disallowed tag, never dropping its text, and `dir` and `lang`
 * survive so pasted mixed-direction text keeps its direction. A URL alone on
 * an empty block offers bookmark card, inline link or plain text, and the
 * choice is remembered for the session only. Pasting into a code block always
 * inserts plain text. Multiple blocks pasted into the middle of a text block
 * split the text at the caret. A paste larger than the page limit is refused
 * with a count and nothing is inserted partially.
 *
 * Pure: no clipboard, no storage, no DOM.
 */

import { firstStrongDirection } from '../editor/direction'

export const PAYLOAD_APP = 'learning-hub'
export const PAYLOAD_VERSION = 1
export const PROGRESS_BLOCK_THRESHOLD = 500

export type PasteFormat = 'internal' | 'html' | 'markdown' | 'plain'

export interface ClipboardLike {
  internal?: string
  html?: string
  markdown?: string
  plain?: string
}

const ORDER: PasteFormat[] = ['internal', 'html', 'markdown', 'plain']

/** The first present format wins. */
export function chooseFormat(clipboard: ClipboardLike): PasteFormat | null {
  for (const f of ORDER) {
    const v = clipboard[f]
    if (typeof v === 'string' && v.trim() !== '') return f
  }
  return null
}

export interface SerializedBlock {
  id: string
  type: string
  [key: string]: unknown
}

export interface PayloadRead {
  blocks: SerializedBlock[]
  /** Fields this app does not understand, kept as plain text. */
  unknown: number
  /** True when the payload came from a newer schema. */
  newer: boolean
}

const KNOWN_FIELDS = new Set([
  'id',
  'type',
  'text',
  'checked',
  'level',
  'language',
  'children',
  'props',
  'dir',
  'hidden',
  'synced',
])

/** A newer payload keeps the blocks it understands and counts the fields it drops. */
export function readPayload(raw: string): PayloadRead | null {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return null
  }
  const obj = parsed as { app?: string; version?: number; blocks?: unknown }
  if (obj.app !== PAYLOAD_APP || !Array.isArray(obj.blocks)) return null
  const newer = typeof obj.version === 'number' && obj.version > PAYLOAD_VERSION
  let unknown = 0
  const blocks = (obj.blocks as SerializedBlock[]).map((b) => {
    for (const k of Object.keys(b)) if (!KNOWN_FIELDS.has(k)) unknown += 1
    return b
  })
  return { blocks, unknown, newer }
}

export interface HtmlNode {
  tag: string
  attrs?: Record<string, string>
  text?: string
  children?: HtmlNode[]
}

export const ALLOWED_TAGS = [
  'p',
  'br',
  'strong',
  'em',
  'code',
  'pre',
  'a',
  'ul',
  'ol',
  'li',
  'blockquote',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'img',
]

/** `data-language` is the code language tag a copy writes, so a paste back restores it. */
const KEPT_ATTRS = new Set(['dir', 'lang', 'href', 'src', 'alt', 'data-language'])

/** A disallowed tag is unwrapped, so its text survives; `dir` and `lang` always survive. */
export function sanitizeNode(node: HtmlNode): HtmlNode[] {
  const attrs: Record<string, string> = {}
  for (const [k, v] of Object.entries(node.attrs ?? {})) if (KEPT_ATTRS.has(k)) attrs[k] = v
  const children = (node.children ?? []).flatMap((c) => sanitizeNode(c))
  if (ALLOWED_TAGS.includes(node.tag)) {
    return [
      {
        tag: node.tag,
        attrs,
        ...(node.text === undefined ? {} : { text: node.text }),
        ...(children.length ? { children } : {}),
      },
    ]
  }
  if (node.text !== undefined) return [{ tag: 'span', attrs: {}, text: node.text }, ...children]
  return children
}

export type UrlChoice = 'bookmark' | 'inline-link' | 'plain'

/** A URL alone on an empty block offers the three choices; the session remembers the last one. */
export function urlChoices(input: { blockText: string; url: string }): UrlChoice[] | null {
  const only = input.blockText.trim()
  if (only !== '' && only !== input.url.trim()) return null
  return ['bookmark', 'inline-link', 'plain']
}

/**
 * The address a paste carries when the whole clipboard is one web address: a single line, http or
 * https, no spaces. Anything else (a sentence with a link in it, two lines, a mail address) is not
 * offered the choices, so only a bare address is ever intercepted.
 */
export function pastedUrl(plain: string | undefined): string | null {
  const text = (plain ?? '').trim()
  if (text === '' || text.length > 2048 || /\s/.test(text)) return null
  let parsed: URL
  try {
    parsed = new URL(text)
  } catch {
    return null
  }
  return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? text : null
}

/** The name a bookmark or an inline link shows: the host without a leading `www.`. */
export function urlLabel(url: string): string {
  try {
    return new URL(url).host.replace(/^www\./, '')
  } catch {
    return url
  }
}

/** What a chosen paste writes: text into the block, or the block becomes a one row link list. */
export type UrlPasteResult =
  | { kind: 'text'; text: string }
  | { kind: 'links'; props: { rows: { name: string; address: string }[] } }

/**
 * Applies one of the three choices. A bookmark is a link list block with one row (the app never
 * fetches a page title, so the name is the host); an inline link is `[host](url)`; plain keeps the
 * address as typed text.
 */
export function applyUrlChoice(choice: UrlChoice, url: string): UrlPasteResult {
  if (choice === 'plain') return { kind: 'text', text: url }
  if (choice === 'inline-link') return { kind: 'text', text: `[${urlLabel(url)}](${url})` }
  return { kind: 'links', props: { rows: [{ name: urlLabel(url), address: url }] } }
}

export type PastePlan =
  | { action: 'insert-blocks'; blocks: number; progress: boolean }
  | { action: 'split-insert'; before: string; after: string; blocks: number }
  | { action: 'plain-text'; text: string }
  | { action: 'refuse'; wouldAdd: number; limit: number }

/** Plans the insert against the target block and the page limit. */
export function planPaste(input: {
  targetKind: 'text' | 'code' | 'empty'
  text: string
  caret: number
  incoming: number
  pageCount: number
  pageLimit: number
}): PastePlan {
  const room = input.pageLimit - input.pageCount
  if (input.incoming > room)
    return { action: 'refuse', wouldAdd: input.incoming, limit: input.pageLimit }
  if (input.targetKind === 'code') return { action: 'plain-text', text: input.text }
  if (input.incoming <= 1)
    return { action: 'insert-blocks', blocks: Math.max(input.incoming, 1), progress: false }
  if (input.targetKind === 'text' && input.caret > 0 && input.caret < input.text.length) {
    return {
      action: 'split-insert',
      before: input.text.slice(0, input.caret),
      after: input.text.slice(input.caret),
      blocks: input.incoming,
    }
  }
  return {
    action: 'insert-blocks',
    blocks: input.incoming,
    progress: input.incoming > PROGRESS_BLOCK_THRESHOLD,
  }
}

/** Plain text keeps a blank-line break as a block break; a single newline inside a paragraph stays one block. */
export function plainTextBlocks(plain: string): string[] {
  return plain
    .split(/\n\s*\n/)
    .map((b) => b.replace(/\s+$/g, ''))
    .filter((b) => b !== '')
}

export type Direction = 'ltr' | 'rtl'

/** Direction comes from the first strong character, so a mixed paste lands the way it reads. */
export function directionOf(text: string): Direction {
  return firstStrongDirection(text) ?? 'ltr'
}
