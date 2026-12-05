/**
 * Page identity: the icon, the cover and the accent (spec 04 PGS-140 to PGS-146).
 *
 * An icon is one emoji or a short glyph, never a paragraph. A cover is a small record with a kind,
 * so the renderer never has to guess whether a string is a colour, a gradient name or an image URL.
 * The accent is derived from the page id, so a page keeps its colour across sessions and devices
 * without storing another column.
 */
import type { Page } from './types'

/** Same cap the page route enforces: one emoji plus room for a variation selector and a joiner. */
export const PAGE_ICON_MAX = 16

export const COVER_KINDS = ['gradient', 'color', 'image'] as const
export type CoverKind = (typeof COVER_KINDS)[number]

export interface PageCover {
  kind: CoverKind
  /** A gradient name, a hex colour, or an image URL, according to the kind. */
  value: string
}

/** The named gradients a page can wear. Named, not generated, so the palette is reviewable. */
export const COVER_GRADIENTS = ['dawn', 'mint', 'slate', 'rose', 'sand', 'night'] as const
export type CoverGradient = (typeof COVER_GRADIENTS)[number]

const GRADIENT_STOPS: Record<CoverGradient, string> = {
  dawn: 'linear-gradient(135deg, #fde68a, #fca5a5)',
  mint: 'linear-gradient(135deg, #bbf7d0, #5eead4)',
  slate: 'linear-gradient(135deg, #cbd5e1, #64748b)',
  rose: 'linear-gradient(135deg, #fecdd3, #f472b6)',
  sand: 'linear-gradient(135deg, #fef3c7, #d6d3d1)',
  night: 'linear-gradient(135deg, #1e293b, #0f172a)',
}

const HEX = /^#[0-9a-fA-F]{6}$/

export const ACCENTS = [
  'slate',
  'rose',
  'amber',
  'emerald',
  'sky',
  'violet',
  'orange',
  'teal',
] as const
export type PageAccent = (typeof ACCENTS)[number]

/**
 * An icon is a picture, not a word: no letters or digits, no whitespace, no control characters, and
 * no longer than the column allows. A multi-part emoji (a family, a flag) stays whole.
 */
export function isValidPageIcon(value: string): boolean {
  if (value.length === 0 || value.length > PAGE_ICON_MAX) return false
  if (/\s/.test(value)) return false
  if (/[\u0000-\u001f\u007f]/.test(value)) return false
  if (/[A-Za-z0-9]/.test(value)) return false
  return true
}

/** The icon to store: null for "none", the value itself when it is valid, null when it is not. */
export function parsePageIcon(value: unknown): string | null {
  if (value == null) return null
  if (typeof value !== 'string') return null
  return isValidPageIcon(value) ? value : null
}

/** The cover to store, or null when there is none or the record is malformed. */
export function parsePageCover(value: unknown): PageCover | null {
  if (value == null || typeof value !== 'object') return null
  const record = value as Record<string, unknown>
  const kind = record.kind
  const raw = record.value
  if (typeof kind !== 'string' || typeof raw !== 'string') return null
  if (!(COVER_KINDS as readonly string[]).includes(kind)) return null
  const trimmed = raw.trim()
  if (trimmed.length === 0 || trimmed.length > 500) return null
  if (kind === 'gradient' && !(COVER_GRADIENTS as readonly string[]).includes(trimmed)) return null
  if (kind === 'color' && !HEX.test(trimmed)) return null
  if (kind === 'image' && !/^https?:\/\//.test(trimmed)) return null
  return { kind: kind as CoverKind, value: trimmed }
}

/** What the header paints. A malformed or missing cover paints nothing. */
export function coverStyle(cover: unknown): { background?: string; backgroundImage?: string } {
  const parsed = parsePageCover(cover)
  if (!parsed) return {}
  if (parsed.kind === 'gradient')
    return { backgroundImage: GRADIENT_STOPS[parsed.value as CoverGradient] }
  if (parsed.kind === 'color') return { background: parsed.value }
  return { backgroundImage: `url(${parsed.value})` }
}

/** Whether the title over the cover needs light text. Image covers are treated as dark. */
export function coverContrast(cover: unknown): 'light' | 'dark' {
  const parsed = parsePageCover(cover)
  if (!parsed) return 'dark'
  if (parsed.kind === 'image') return 'light'
  if (parsed.kind === 'gradient')
    return parsed.value === 'night' || parsed.value === 'slate' ? 'light' : 'dark'
  const hex = parsed.value.slice(1)
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16))
  const luminance = (0.299 * r! + 0.587 * g! + 0.114 * b!) / 255
  return luminance < 0.55 ? 'light' : 'dark'
}

/** Stable accent from the page id: the same page is the same colour everywhere, with no column. */
export function pageAccent(pageId: string): PageAccent {
  let hash = 0
  for (let i = 0; i < pageId.length; i++) hash = (hash * 31 + pageId.charCodeAt(i)) >>> 0
  return ACCENTS[hash % ACCENTS.length]!
}

export interface PageIdentity {
  icon: string | null
  cover: PageCover | null
  accent: PageAccent
  /** True when a stored cover exists but its record is malformed, so the surface can say so. */
  coverUnreadable: boolean
}

/** What a page looks like, with a malformed stored cover reported rather than silently dropped. */
export function pageIdentity(page: Pick<Page, 'id' | 'icon' | 'cover'>): PageIdentity {
  return {
    icon: parsePageIcon(page.icon),
    cover: parsePageCover(page.cover),
    accent: pageAccent(page.id),
    coverUnreadable: page.cover != null && parsePageCover(page.cover) === null,
  }
}
