/** Favorites rules (spec 04 PGS-089, PGS-270). Pure: the repository applies them to stored rows. */
export const MAX_PINS = 50

export type PinError = 'limit' | 'invalid-page' | 'not-found'

export interface Pin {
  pageId: string
  position: number
}

/** A pin must name a live page of the workspace. */
export function canPin(
  pins: readonly Pin[],
  pageId: string,
  pageIsLive: boolean,
): { ok: true } | { ok: false; error: PinError } {
  if (!pageIsLive) return { ok: false, error: 'invalid-page' }
  if (pins.some((p) => p.pageId === pageId)) return { ok: true }
  if (pins.length >= MAX_PINS) return { ok: false, error: 'limit' }
  return { ok: true }
}

/** The order after moving `pageId` to `index` (clamped). Positions are renumbered 0..n-1. */
export function movePin(pins: readonly Pin[], pageId: string, index: number): Pin[] | null {
  const sorted = [...pins].sort((a, b) => a.position - b.position)
  const from = sorted.findIndex((p) => p.pageId === pageId)
  if (from < 0) return null
  const [moved] = sorted.splice(from, 1)
  sorted.splice(Math.max(0, Math.min(index, sorted.length)), 0, moved)
  return sorted.map((p, i) => ({ pageId: p.pageId, position: i }))
}

/** The message key for a refused pin, from the server's machine-readable code. */
export function pinFailureKey(code: string | undefined): string {
  if (code === 'limit') return 'pagesWs.fav.limit'
  if (code === 'invalid-page') return 'pagesWs.fav.invalid'
  return 'pagesWs.fav.failed'
}
