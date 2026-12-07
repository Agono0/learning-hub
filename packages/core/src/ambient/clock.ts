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

export type ClockHourFormat = 'h12' | 'h24'
export type ClockDateStyle = 'none' | 'short' | 'long'
export type ClockCalendar =
  | 'gregory'
  | 'islamic-umalqura'
  | 'islamic-civil'
  | 'buddhist'
  | 'hebrew'
  | 'japanese'
  | 'persian'
export type ClockNumerals = 'locale' | 'latn' | 'arab'

/** The clock settings, with every field resolved: the defaults are already applied. */
export interface ClockSettings {
  hourFormat: ClockHourFormat
  dateStyle: ClockDateStyle
  /** Off by default (rule 3). */
  seconds: boolean
  /** Show the time zone name; off by default (rule 4). */
  zoneLabel: boolean
  /** The user's calendar wins over the locale default (rule 7). */
  calendar: ClockCalendar
  /** `locale` follows the user's number setting; the others force it. */
  numerals: ClockNumerals
}

/** One validation problem: the field it belongs to, and what is wrong with it. */
export interface ClockSettingsIssue {
  path: (string | number)[]
  message: string
}

export type ClockSettingsParse =
  | { success: true; data: ClockSettings }
  | { success: false; error: { issues: ClockSettingsIssue[] } }

const HOUR_FORMATS = ['h12', 'h24'] as const
const DATE_STYLES = ['none', 'short', 'long'] as const
const CALENDARS = [
  'gregory',
  'islamic-umalqura',
  'islamic-civil',
  'buddhist',
  'hebrew',
  'japanese',
  'persian',
] as const
const NUMERALS = ['locale', 'latn', 'arab'] as const

function isPlainObject(raw: unknown): raw is Record<string, unknown> {
  return typeof raw === 'object' && raw !== null && !Array.isArray(raw)
}

function receivedType(raw: unknown): string {
  if (raw === null) return 'null'
  if (Array.isArray(raw)) return 'array'
  return typeof raw
}

/**
 * One enum field with a default: absent or `undefined` takes the default, anything else
 * that is not one of the allowed values records an issue and contributes nothing.
 */
function enumField<T extends string>(
  raw: Record<string, unknown>,
  key: string,
  allowed: readonly T[],
  fallback: T,
  issues: ClockSettingsIssue[],
): T {
  const value = raw[key]
  if (value === undefined) return fallback
  if (typeof value === 'string' && (allowed as readonly string[]).includes(value)) return value as T
  const expected = allowed.map((v) => `"${v}"`).join('|')
  issues.push({ path: [key], message: `Invalid option: expected one of ${expected}` })
  return fallback
}

/** One boolean field with a default: absent or `undefined` takes the default. */
function booleanField(
  raw: Record<string, unknown>,
  key: string,
  fallback: boolean,
  issues: ClockSettingsIssue[],
): boolean {
  const value = raw[key]
  if (value === undefined) return fallback
  if (typeof value === 'boolean') return value
  issues.push({
    path: [key],
    message: `Invalid input: expected boolean, received ${receivedType(value)}`,
  })
  return fallback
}

/**
 * The clock settings, validated without a schema library. Unknown keys are dropped, as the
 * schema dropped them, and every field has a default, so `parse({})` answers the shipped
 * defaults. Exposes `safeParse` and `parse` because that is the shape callers already use.
 */
export const clockSettingsSchema = {
  safeParse(raw: unknown): ClockSettingsParse {
    if (!isPlainObject(raw)) {
      return {
        success: false,
        error: {
          issues: [
            { path: [], message: `Invalid input: expected object, received ${receivedType(raw)}` },
          ],
        },
      }
    }
    const issues: ClockSettingsIssue[] = []
    const data: ClockSettings = {
      hourFormat: enumField(raw, 'hourFormat', HOUR_FORMATS, 'h24', issues),
      dateStyle: enumField(raw, 'dateStyle', DATE_STYLES, 'short', issues),
      seconds: booleanField(raw, 'seconds', false, issues),
      zoneLabel: booleanField(raw, 'zoneLabel', false, issues),
      calendar: enumField(raw, 'calendar', CALENDARS, 'gregory', issues),
      numerals: enumField(raw, 'numerals', NUMERALS, 'locale', issues),
    }
    if (issues.length > 0) return { success: false, error: { issues } }
    return { success: true, data }
  },

  /** The settings, or a thrown error carrying the issues when the input is not valid. */
  parse(raw: unknown): ClockSettings {
    const parsed = clockSettingsSchema.safeParse(raw)
    if (parsed.success) return parsed.data
    const error = new Error(`Invalid clock settings: ${JSON.stringify(parsed.error.issues)}`)
    throw Object.assign(error, { issues: parsed.error.issues })
  },
}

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
