/**
 * A clock on the ambient screen (spec 08 file 30, AMB-3000). Off by default,
 * read from the device, and never a second timer.
 */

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

/** Rule 5: no device time means no clock, never a guessed one. */
export function clockText(deviceTime: Date | null, format: ClockFormat): string | null {
  if (deviceTime === null || format === 'off') return null
  const hours = deviceTime.getHours()
  const minutes = deviceTime.getMinutes().toString().padStart(2, '0')
  if (format === 'digital-24') return `${hours.toString().padStart(2, '0')}:${minutes}`
  if (format === 'digital-12') {
    const hour12 = hours % 12 === 0 ? 12 : hours % 12
    return `${hour12}:${minutes}`
  }
  return `${hours.toString().padStart(2, '0')}:${minutes}`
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
