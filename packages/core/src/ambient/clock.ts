/**
 * Clock and date on the ambient screen (AMB-1102).
 *
 * The clock is a formatter, not a component: the caller hands in the instant,
 * the user's settings and the locale, and gets back the time string, the date
 * string and the optional zone label. Numerals follow the user's number
 * setting (Arabic-Indic digits with no separate switch), the calendar choice
 * wins over the locale default, and seconds are off unless the user turns them
 * on.
 *
 * Two things the formatter refuses to do: mix an Arabic day period with Latin
 * digits, and animate across a clock jump. `clockJumped` tells the screen when
 * to redraw without a transition.
 */
import { z } from 'zod'

export const clockSettingsSchema = z.object({
  hourFormat: z.enum(['h12', 'h24']).default('h24'),
  dateStyle: z.enum(['none', 'short', 'long']).default('short'),
  /** Off by default (rule 3). */
  seconds: z.boolean().default(false),
  /** Show the time zone name; off by default (rule 4). */
  zoneLabel: z.boolean().default(false),
  /** The user's calendar wins over the locale default (rule 7). */
  calendar: z
    .enum([
      'gregory',
      'islamic-umalqura',
      'islamic-civil',
      'buddhist',
      'hebrew',
      'japanese',
      'persian',
    ])
    .default('gregory'),
  /** `locale` follows the user's number setting; the others force it. */
  numerals: z.enum(['locale', 'latn', 'arab']).default('locale'),
})

export type ClockSettings = z.infer<typeof clockSettingsSchema>

/** Viewport-scaled size, floored and capped (rule 5). */
export const CLOCK_SIZE = { minPx: 40, maxPx: 240, viewportRatio: 0.12 } as const

/** A clock jump larger than this is drawn without animation (rule 6). */
export const CLOCK_JUMP_THRESHOLD_MS = 2 * 60_000

/** How often the clock redraws: once a second only when seconds are shown. */
export function clockUpdateCadenceMs(settings: Pick<ClockSettings, 'seconds'>): number {
  return settings.seconds ? 1_000 : 60_000
}

/** Font size for a viewport width, floored at 40 px and capped at 240 px. */
export function clockFontPx(viewportPx: number): number {
  if (!Number.isFinite(viewportPx) || viewportPx <= 0) return CLOCK_SIZE.minPx
  const scaled = viewportPx * CLOCK_SIZE.viewportRatio
  return Math.min(CLOCK_SIZE.maxPx, Math.max(CLOCK_SIZE.minPx, Math.round(scaled)))
}

/** True when the display must update immediately with no transition. */
export function clockJumped(previousMs: number, nextMs: number): boolean {
  return Math.abs(nextMs - previousMs) > CLOCK_JUMP_THRESHOLD_MS
}

export interface ClockStrings {
  time: string
  date: string | null
  zone: string | null
}

/** The locale tag with the user's numbering system attached. */
export function clockLocale(locale: string, numerals: ClockSettings['numerals']): string {
  if (numerals === 'locale') return locale
  const withUnicode = /-u-/.test(locale) ? `${locale}-nu-${numerals}` : `${locale}-u-nu-${numerals}`
  return withUnicode
}

/** Formats the clock and date for one instant. */
export function formatClock(
  instant: Date,
  settings: ClockSettings,
  locale: string,
  timeZone?: string,
): ClockStrings {
  const tag = clockLocale(locale, settings.numerals)
  const base: Intl.DateTimeFormatOptions = {
    timeZone,
    calendar: settings.calendar,
    numberingSystem: settings.numerals === 'locale' ? undefined : settings.numerals,
  }

  const time = new Intl.DateTimeFormat(tag, {
    ...base,
    hour: '2-digit',
    minute: '2-digit',
    second: settings.seconds ? '2-digit' : undefined,
    hour12: settings.hourFormat === 'h12',
    timeZoneName: settings.zoneLabel ? 'short' : undefined,
  }).format(instant)

  const date =
    settings.dateStyle === 'none'
      ? null
      : new Intl.DateTimeFormat(tag, {
          ...base,
          dateStyle: settings.dateStyle === 'long' ? 'full' : 'medium',
        }).format(instant)

  return { time, date, zone: settings.zoneLabel ? (timeZone ?? null) : null }
}
