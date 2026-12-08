/**
 * A clock on the ambient screen (spec 08 file 30, AMB-3000). Off by default,
 * read from the device, and never a second timer.
 */
import { formatClockMinute } from '../../i18n/format-dates'
import type { NumeralPreference } from '../../i18n/format-options'

export type ClockFormat = 'off' | 'analogue' | 'digital-24' | 'digital-12'

/** Rule 1: the four settings, with off as the default. */
export const CLOCK_FORMATS: ClockFormat[] = ['off', 'analogue', 'digital-24', 'digital-12']

export function defaultClockFormat(): ClockFormat {
  return 'off'
}

/** Rule 2: the workspace language decides, unless the device overrides it. */
export function clockFormat(
  deviceOverride: ClockFormat | null,
  workspaceFormat: ClockFormat,
): ClockFormat {
  return deviceOverride ?? workspaceFormat
}

/** Rule 3: digits follow the user's numeral preference. */
export function digitsFor(preference: 'arabic' | 'latin'): 'arabic' | 'latin' {
  return preference
}

/** Rule 4: the device time is the only source, and no zone is named. */
export function clockSource(): 'device' {
  return 'device'
}

/**
 * The scene says `arabic` and `latin`; the formatters say `arab`, `latn` or `locale`. Either
 * vocabulary is accepted here and anything else is passed through, so a caller that already holds
 * the stored preference does not have to translate it.
 */
function numeralTag(numerals?: NumeralPreference | string | null): string | null | undefined {
  if (numerals === 'arabic') return 'arab'
  if (numerals === 'latin') return 'latn'
  return numerals
}

/**
 * Rule 5: no device time means no clock, never a guessed one.
 *
 * The digits are the reader's, so the text comes from `formatClockMinute`: this used to build its
 * own `hh:mm` and wrote Latin digits on an Arabic screen whatever the numeral preference said.
 * `digital-12` keeps its unpadded hour, which is the shape a 12-hour clock has always had here.
 */
export function clockText(
  deviceTime: Date | null,
  format: ClockFormat,
  locale: string,
  numerals?: NumeralPreference | string | null,
): string | null {
  if (deviceTime === null || format === 'off') return null
  const minutes = deviceTime.getMinutes()
  const hours = deviceTime.getHours()
  const tag = numeralTag(numerals)
  if (format === 'digital-12') {
    const hour12 = hours % 12 === 0 ? 12 : hours % 12
    return formatClockMinute(hour12 * 60 + minutes, locale, tag, { padHours: false })
  }
  return formatClockMinute(hours * 60 + minutes, locale, tag)
}

/** Rule 6: the clock is not the timer and never shows remaining time. */
export function showsRemainingTime(): false {
  return false
}

/** Rule 7: it updates at most once a minute, and a seconds hand only if chosen. */
export const CLOCK_UPDATE_SECONDS = 60

export function secondsHandAllowed(secondsChosen: boolean): boolean {
  return secondsChosen
}
