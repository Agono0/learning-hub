/**
 * Note and quote cards on the ambient screen (AMB-1103).
 *
 * One short line at a time, stored locally, never fetched. A note is cut at a
 * word boundary at 240 characters, rotation moves every five minutes behind an
 * 800 ms crossfade and never while the session is paused, and the order is
 * shuffled once a day with a stable seed so a reload looks the same.
 *
 * A private note never appears while the screen is set to be visible in a
 * shared space.
 */

/** Note length limit (rule 1). */
export const NOTE_MAX_CHARS = 240

/** Rotation timing and layout limits (rules 3 and 4). */
export const NOTE_ROTATION = {
  intervalMs: 5 * 60_000,
  crossfadeMs: 800,
  maxLines: 3,
  minPx: 16,
  stepPx: 4,
} as const

export interface NoteLike {
  text: string
  private?: boolean
}

/** Counts by code point, so an emoji or an Arabic ligature is never cut in half. */
export function truncateNote(text: string, max: number = NOTE_MAX_CHARS): string {
  const chars = Array.from(text.trim())
  if (chars.length <= max) return text.trim()
  const slice = chars.slice(0, max).join('')
  const boundary = Math.max(slice.lastIndexOf(' '), slice.lastIndexOf('\n'))
  const cut = boundary > 0 ? slice.slice(0, boundary) : slice
  return `${cut.trimEnd()}…`
}

/** A private note is hidden while the screen is in a shared space (rule 5). */
export function isNoteVisible(note: NoteLike, sharedSpace: boolean): boolean {
  return sharedSpace ? note.private !== true : true
}

/** The line to draw right now, or null when nothing may be shown. */
export function visibleNote(
  notes: readonly NoteLike[],
  opts: { sharedSpace: boolean; index: number },
): string | null {
  const allowed = notes.filter((n) => isNoteVisible(n, opts.sharedSpace))
  if (allowed.length === 0) return null
  const note = allowed[opts.index % allowed.length]
  return truncateNote(note.text)
}

/** Small deterministic PRNG so a day's order is the same on every reload. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296
  }
}

/** Stable seed from a local day string (`YYYY-MM-DD`) (rule 7). */
export function daySeed(day: string): number {
  let hash = 2_166_136_261
  for (const ch of day) {
    hash ^= ch.codePointAt(0) ?? 0
    hash = Math.imul(hash, 16_777_619) >>> 0
  }
  return hash
}

/** Shuffles a list once per day with that day's seed. */
export function rotateOrder<T>(items: readonly T[], day: string): T[] {
  const out = [...items]
  const rand = mulberry32(daySeed(day))
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** Which line is showing after this long on screen. Paused sessions never move. */
export function rotationIndex(elapsedMs: number, count: number, opts: { paused: boolean }): number {
  if (count <= 0) return 0
  if (opts.paused) return 0
  if (!Number.isFinite(elapsedMs) || elapsedMs <= 0) return 0
  return Math.floor(elapsedMs / NOTE_ROTATION.intervalMs) % count
}

/** One step smaller per line over the limit, down to the 16 px floor (rule 4). */
export function noteFontPx(basePx: number, lines: number): number {
  const over = Math.max(0, Math.ceil(lines) - NOTE_ROTATION.maxLines)
  return Math.max(NOTE_ROTATION.minPx, Math.round(basePx - over * NOTE_ROTATION.stepPx))
}

/** Direction marker for mixed-direction notes; Arabic notes are measured by width. */
export function noteDirection(text: string): 'rtl' | 'ltr' | 'mixed' {
  const rtl = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/
  const ltr = /[A-Za-z]/
  const hasRtl = rtl.test(text)
  const hasLtr = ltr.test(text)
  if (hasRtl && hasLtr) return 'mixed'
  return hasRtl ? 'rtl' : 'ltr'
}
