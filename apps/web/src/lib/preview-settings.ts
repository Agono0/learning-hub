/**
 * Hover preview settings (spec 05 KNW-573). Per device, applied without a reload: previews can be
 * turned off, the delay runs from 200 to 1000 ms and the excerpt from 100 to 600 characters. A
 * value outside a range is refused rather than clamped, so a bad setting never hides itself.
 */
export interface PreviewSettings {
  enabled: boolean
  delayMs: number
  excerptChars: number
}

export const PREVIEW_DELAY_MIN = 200
export const PREVIEW_DELAY_MAX = 1000
export const PREVIEW_EXCERPT_MIN = 100
export const PREVIEW_EXCERPT_MAX_SETTING = 600

export const PREVIEW_SETTINGS_DEFAULT: PreviewSettings = {
  enabled: true,
  delayMs: 400,
  excerptChars: 300,
}

/** Where the device keeps the settings; a name a future surface can find. */
export const PREVIEW_SETTINGS_KEY = 'learning-hub.preview.settings'

export type PreviewSettingProblem =
  'not-object' | 'bad-enabled' | 'delay-out-of-range' | 'excerpt-out-of-range'

export type PreviewSettingsVerdict =
  { ok: true; settings: PreviewSettings } | { ok: false; problems: PreviewSettingProblem[] }

/** Whole numbers only, inside the range the spec fixes. */
function inRange(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max
}

/** A full check of an untrusted object (KNW-573 rule 8). Missing fields take the default. */
export function checkPreviewSettings(raw: unknown): PreviewSettingsVerdict {
  if (typeof raw !== 'object' || raw === null) return { ok: false, problems: ['not-object'] }
  const input = raw as Record<string, unknown>
  const problems: PreviewSettingProblem[] = []
  if (input.enabled !== undefined && typeof input.enabled !== 'boolean')
    problems.push('bad-enabled')
  if (input.delayMs !== undefined && !inRange(input.delayMs, PREVIEW_DELAY_MIN, PREVIEW_DELAY_MAX))
    problems.push('delay-out-of-range')
  if (
    input.excerptChars !== undefined &&
    !inRange(input.excerptChars, PREVIEW_EXCERPT_MIN, PREVIEW_EXCERPT_MAX_SETTING)
  )
    problems.push('excerpt-out-of-range')
  if (problems.length > 0) return { ok: false, problems }
  return {
    ok: true,
    settings: {
      enabled:
        typeof input.enabled === 'boolean' ? input.enabled : PREVIEW_SETTINGS_DEFAULT.enabled,
      delayMs: typeof input.delayMs === 'number' ? input.delayMs : PREVIEW_SETTINGS_DEFAULT.delayMs,
      excerptChars:
        typeof input.excerptChars === 'number'
          ? input.excerptChars
          : PREVIEW_SETTINGS_DEFAULT.excerptChars,
    },
  }
}

/** Stored settings: a missing or unreadable value is the default, never an error on load. */
export function parseStoredPreviewSettings(raw: string | null | undefined): PreviewSettings {
  if (!raw) return { ...PREVIEW_SETTINGS_DEFAULT }
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { ...PREVIEW_SETTINGS_DEFAULT }
  }
  const verdict = checkPreviewSettings(parsed)
  return verdict.ok ? verdict.settings : { ...PREVIEW_SETTINGS_DEFAULT }
}

/** The one action that restores every default (KNW-573 rule 5). */
export function resetPreviewSettings(): PreviewSettings {
  return { ...PREVIEW_SETTINGS_DEFAULT }
}

/** Whether a request may be made at all: a disabled preview never fetches (KNW-573 rule 6). */
export function shouldFetchPreview(settings: PreviewSettings): boolean {
  return settings.enabled
}
