/**
 * Covers and thumbnails (spec 18.66 SHL-004). Generated locally, with text as the alt, never as colour alone.
 */

/** Rule 2: a generated cover is a small local image; anything larger is not a cover. */
export const COVER_MAX_BYTES = 120_000
export const COVER_MAX_EDGE = 512

export interface CoverSpec {
  /** Rule 1: a placeholder is described by the title, not by an image nobody has. */
  kind: 'file' | 'placeholder'
  /** Two initials at most, so a narrow card still reads. */
  initials: string
  /** A stable colour index for the placeholder, so the same document keeps the same cover. */
  tint: number
  /** Rule 3: the title is the alt text, always. */
  alt: string
  /** Rule 4: the cache key changes only when the inputs change. */
  cacheKey: string
}

const TINTS = 6

/**
 * Rule 1: initials from the first letters of the first two words, which works for Arabic and Latin alike because
 * it takes code points rather than assuming a Latin alphabet.
 */
export function initialsOf(title: string): string {
  const words = title.trim().split(/\s+/).filter(Boolean).slice(0, 2)
  return words.map((w) => [...w][0] ?? '').join('')
}

/** Rule 4: a hash small enough to be a cache key and stable across runs. */
function tintOf(seed: string): number {
  let h = 0
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) % 100_000
  return h % TINTS
}

/** Rule 2: a file cover over the cap falls back to a placeholder rather than being resized on the shelf. */
export function coverSpec(
  id: string,
  title: string,
  file: { bytes: number; edge: number } | null,
): CoverSpec {
  const usable =
    file !== null && file.bytes > 0 && file.bytes <= COVER_MAX_BYTES && file.edge <= COVER_MAX_EDGE
  const tint = tintOf(id)
  return {
    kind: usable ? 'file' : 'placeholder',
    initials: initialsOf(title),
    tint,
    alt: title,
    cacheKey: `${id}:${usable ? `f${file!.bytes}x${file!.edge}` : 'p'}${tint}`,
  }
}
