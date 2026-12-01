/**
 * Watermark on a revealed secret (ENC-097). It is a deterrent and a tracing aid, not a
 * protection: a photograph of the screen still holds the value, so the settings text says
 * so in the same words the note uses.
 *
 * It carries a handle and the minute of the reveal, it is off by default, it is drawn only
 * on screen while a value is revealed, and it never travels with a copy or an export.
 */
export const WATERMARK_DEFAULT_ENABLED = false
/** The handle shown when the person has not set one. There is no account yet. */
export const WATERMARK_DEFAULT_HANDLE = 'this device'
export const WATERMARK_MAX_HANDLE = 40
/** Low contrast on purpose, and light enough that the value stays readable at the smallest size. */
export const WATERMARK_OPACITY = 0.08

/** The handle as stored, trimmed and capped. An empty handle falls back to the default. */
export function normalizeWatermarkHandle(input: string): string {
  const clean = input.trim().slice(0, WATERMARK_MAX_HANDLE)
  return clean === '' ? WATERMARK_DEFAULT_HANDLE : clean
}

/** The minute of a reveal, as `HH:MM` in the given locale, without a seconds field. */
export function revealMinute(atMs: number, locale = 'en'): string {
  return new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(atMs))
}

/** What is drawn behind a revealed value: the handle and the minute, on two lines. */
export function watermarkText(input: { handle: string; atMs: number; locale?: string }): string {
  return `${normalizeWatermarkHandle(input.handle)}\n${revealMinute(input.atMs, input.locale ?? 'en')}`
}

/** Draws only when it is on and a value is actually revealed. */
export function shouldDrawWatermark(input: { enabled: boolean; revealed: boolean }): boolean {
  return input.enabled && input.revealed
}

/**
 * A copy never carries the mark (rule 4). Kept as a named rule so the copy path can be
 * checked rather than trusted.
 */
export function watermarkInCopy(): boolean {
  return false
}
