/**
 * The highlight layer for text, PDF pages and web articles (spec 18/03 ANN-001, ANN-002). Pure: no DOM,
 * no clock, no storage.
 *
 * Anchor making and re-finding live in `../anchors` (exact, context, whitespace-flexible and bounded
 * fuzzy matching, all offset-safe for Arabic). This file adds what a highlight needs on top: the four
 * colors, the 3 character minimum, the block a highlight sits in (a paragraph, or the text layer of one
 * PDF page), resolution across blocks with an honest moved or detached status, and the merge rule for
 * overlapping highlights. Resolution never changes a highlight id.
 */
import { createAnchor, resolveAnchor, type TextAnchor } from '../anchors'

export const MIN_QUOTE_CHARS = 3
export const MAX_HIGHLIGHT_CHARS = 2000
export const HIGHLIGHT_COLORS = ['yellow', 'green', 'blue', 'pink'] as const
export type HighlightColor = (typeof HIGHLIGHT_COLORS)[number]

export function isHighlightColor(v: unknown): v is HighlightColor {
  return typeof v === 'string' && (HIGHLIGHT_COLORS as readonly string[]).includes(v)
}

/** A rectangle as fractions (0..1) of the page width and height, so zoom never moves it. */
export interface PageRect {
  x: number
  y: number
  w: number
  h: number
}

/** Where a highlight sits: a block path (`p3` for PDF page 3, `b/12` for a paragraph) and its anchor. */
export interface HighlightAnchor {
  blockPath: string
  /** Hash of the block text when the highlight was made. */
  blockHash: string
  /** The `../anchors` anchor against that block's text. */
  text: TextAnchor
  /** End offset in the block when made. */
  end: number
}

export type HighlightAnchorError = 'bad-block' | 'bad-range' | 'too-short' | 'too-long'

export type HighlightAnchorResult =
  { ok: true; anchor: HighlightAnchor } | { ok: false; error: HighlightAnchorError }

/** 32-bit FNV-1a of the text with whitespace runs collapsed, as 8 hex digits. */
export function hashBlock(text: string): string {
  const s = text.normalize('NFC').replace(/\s+/g, ' ')
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h.toString(16).padStart(8, '0')
}

/** Build the anchor for `[start, end)` of one block. A selection under 3 characters is refused with a reason. */
export function buildHighlightAnchor(
  blockPath: string,
  blockText: string,
  start: number,
  end: number,
): HighlightAnchorResult {
  if (!blockPath || blockPath.length > 200) return { ok: false, error: 'bad-block' }
  if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end > blockText.length)
    return { ok: false, error: 'bad-range' }
  if (end <= start) return { ok: false, error: 'bad-range' }
  const quote = blockText.slice(start, end)
  if ([...quote.trim()].length < MIN_QUOTE_CHARS) return { ok: false, error: 'too-short' }
  if (quote.length > MAX_HIGHLIGHT_CHARS) return { ok: false, error: 'too-long' }
  const text = createAnchor(blockText, start, end)
  if (!text) return { ok: false, error: 'bad-range' }
  return { ok: true, anchor: { blockPath, blockHash: hashBlock(blockText), text, end } }
}

export interface TextBlock {
  path: string
  text: string
}

export type HighlightStatus = 'ok' | 'moved' | 'ambiguous' | 'detached'

export interface HighlightResolution {
  status: HighlightStatus
  /** Where the highlight is now (absent when ambiguous or detached). */
  blockPath?: string
  start?: number
  end?: number
}

/**
 * Find a highlight in the current blocks. Its own block first: found there is `ok`. Otherwise the quote
 * is looked for in the other blocks: found there is `moved` (reported, never silently relocated), two
 * equally good places are `ambiguous`, nothing is `detached`. A detached highlight keeps its quote and note.
 */
export function resolveHighlight(
  a: HighlightAnchor,
  blocks: readonly TextBlock[],
): HighlightResolution {
  const own = blocks.find((b) => b.path === a.blockPath)
  if (own) {
    const r = resolveAnchor(own.text, a.text)
    if (r.kind === 'found') return { status: 'ok', blockPath: own.path, start: r.start, end: r.end }
    if (r.kind === 'ambiguous') return { status: 'ambiguous', blockPath: own.path }
  }
  let ambiguous = false
  for (const b of blocks) {
    if (b.path === a.blockPath) continue
    const r = resolveAnchor(b.text, a.text)
    if (r.kind === 'found' && r.confidence !== 'fuzzy')
      return { status: 'moved', blockPath: b.path, start: r.start, end: r.end }
    if (r.kind === 'ambiguous') ambiguous = true
  }
  return { status: ambiguous ? 'ambiguous' : 'detached' }
}

export interface RangeLike {
  start: number
  end: number
}

/** Do two ranges in the same block share at least one character? Touching ranges do not overlap. */
export function rangesOverlap(a: RangeLike, b: RangeLike): boolean {
  return a.start < b.end && b.start < a.end
}

/** The smallest range that covers both. */
export function unionRange(a: RangeLike, b: RangeLike): RangeLike {
  return { start: Math.min(a.start, b.start), end: Math.max(a.end, b.end) }
}

/** Join two notes when highlights merge: the older first, nothing lost, empty and repeated ones dropped. */
export function mergeNotes(older: string | null, newer: string | null): string | null {
  const parts = [older, newer].map((n) => (n ?? '').trim()).filter((n) => n.length > 0)
  const out = [...new Set(parts)]
  return out.length ? out.join('\n') : null
}

/** Validate page rectangles: fractions in 0..1, at most 64. Returns null when unusable. */
export function cleanRects(raw: unknown): PageRect[] | null {
  if (!Array.isArray(raw) || raw.length > 64) return null
  const out: PageRect[] = []
  for (const r of raw) {
    if (!r || typeof r !== 'object') return null
    const { x, y, w, h } = r as Record<string, unknown>
    const v = [x, y, w, h]
    if (!v.every((n) => typeof n === 'number' && Number.isFinite(n))) return null
    const [X, Y, W, H] = v as number[]
    if (X! < 0 || Y! < 0 || W! <= 0 || H! <= 0 || X! + W! > 1.0001 || Y! + H! > 1.0001) return null
    out.push({ x: X!, y: Y!, w: W!, h: H! })
  }
  return out
}
