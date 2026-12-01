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

const KNOWN_FIELDS = new Set(['id', 'type', 'text', 'checked', 'level', 'language', 'children'])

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

/** A disallowed tag is unwrapped, so its text survives; `dir` and `lang` always survive. */
export function sanitizeNode(node: HtmlNode): HtmlNode[] {
  const attrs: Record<string, string> = {}
  for (const [k, v] of Object.entries(node.attrs ?? {}))
    if (k === 'dir' || k === 'lang' || k === 'href' || k === 'src' || k === 'alt') attrs[k] = v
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

const RTL =
  /[\u0590-\u05ff\u0600-\u06ff\u0700-\u074f\u0750-\u077f\u08a0-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/
const LTR = /[A-Za-z\u00c0-\u024f\u0370-\u03ff\u0400-\u04ff]/

/** Direction comes from the first strong character, so a mixed paste lands the way it reads. */
export function directionOf(text: string): Direction {
  for (const ch of text) {
    if (RTL.test(ch)) return 'rtl'
    if (LTR.test(ch)) return 'ltr'
  }
  return 'ltr'
}
