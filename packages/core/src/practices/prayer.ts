/**
 * Optional practice aware profile (spec 08 file 04, AMB-306).
 *
 * Everything here is opt-in and inert until the user turns it on:
 *  - The profile is off by default and nothing is inferred from location,
 *    language or name (rule 1). The caller passes the city the user picked
 *    and the device clock offset; this module never reads GPS (rule 2).
 *  - Prayer times come from the standard solar position formulas with the
 *    calculation method the user picks. Results are minutes of the local
 *    day and are shown with a one minute tolerance note; the app never
 *    states a religious ruling (rule 6).
 *  - Ramadan changes reminder times and quiet hours only inside the date
 *    range the user confirmed, and ends by itself at the range end
 *    (rule 3).
 *  - Turning the feature off removes the prayer anchor from habits but
 *    keeps the habits and their history (rule 4).
 *  - Copy makes no claim of religious merit for using the app or for a
 *    streak (rule 5); `PRACTICE_COPY_KEYS` lists the strings a test checks.
 */

import type { QuietHours } from '../habits/reminders'

export type PrayerName = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha'

export const PRAYER_NAMES: readonly PrayerName[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']

export const PRACTICE_METHODS = ['mwl', 'isna', 'egypt', 'karachi', 'umm-al-qura'] as const
export type PracticeMethod = (typeof PRACTICE_METHODS)[number]

interface MethodAngles {
  /** Sun angle below the horizon at Fajr, in degrees. */
  fajr: number
  /** Sun angle at Isha in degrees, or null when Isha is a fixed delay. */
  isha: number | null
  /** Minutes after Maghrib when `isha` is null. */
  ishaDelay?: number
}

const METHODS: Record<PracticeMethod, MethodAngles> = {
  mwl: { fajr: 18, isha: 17 },
  isna: { fajr: 15, isha: 15 },
  egypt: { fajr: 19.5, isha: 17.5 },
  karachi: { fajr: 18, isha: 18 },
  'umm-al-qura': { fajr: 18.5, isha: null, ishaDelay: 90 },
}

/** A city the user can pick. The list is fixed: no lookup, no geocoding. */
export interface PracticeCity {
  id: string
  lat: number
  lon: number
}

export const PRACTICE_CITIES: readonly PracticeCity[] = [
  { id: 'cairo', lat: 30.0444, lon: 31.2357 },
  { id: 'alexandria', lat: 31.2001, lon: 29.9187 },
  { id: 'makkah', lat: 21.4225, lon: 39.8262 },
  { id: 'madinah', lat: 24.4672, lon: 39.6024 },
  { id: 'riyadh', lat: 24.7136, lon: 46.6753 },
  { id: 'jeddah', lat: 21.4858, lon: 39.1925 },
  { id: 'dubai', lat: 25.2048, lon: 55.2708 },
  { id: 'doha', lat: 25.2854, lon: 51.531 },
  { id: 'amman', lat: 31.9454, lon: 35.9284 },
  { id: 'beirut', lat: 33.8938, lon: 35.5018 },
  { id: 'baghdad', lat: 33.3152, lon: 44.3661 },
  { id: 'casablanca', lat: 33.5731, lon: -7.5898 },
  { id: 'tunis', lat: 36.8065, lon: 10.1815 },
  { id: 'algiers', lat: 36.7538, lon: 3.0588 },
  { id: 'istanbul', lat: 41.0082, lon: 28.9784 },
  { id: 'karachi', lat: 24.8607, lon: 67.0011 },
  { id: 'jakarta', lat: -6.2088, lon: 106.8456 },
  { id: 'kuala-lumpur', lat: 3.139, lon: 101.6869 },
  { id: 'london', lat: 51.5074, lon: -0.1278 },
  { id: 'new-york', lat: 40.7128, lon: -74.006 },
  { id: 'toronto', lat: 43.6532, lon: -79.3832 },
]

export function findCity(id: string): PracticeCity | null {
  return PRACTICE_CITIES.find((c) => c.id === id) ?? null
}

/** The stored profile (`user_prefs.practice_profile`). */
export interface PracticeProfile {
  enabled: boolean
  method: PracticeMethod
  /** City id from `PRACTICE_CITIES`, or '' while none is chosen. */
  city: string
  /** Confirmed Ramadan range, inclusive local dates, or null. */
  ramadanRange: { from: string; to: string } | null
}

/** Off, no city, no range: the state every user starts in. */
export const DEFAULT_PRACTICE_PROFILE: PracticeProfile = {
  enabled: false,
  method: 'mwl',
  city: '',
  ramadanRange: null,
}

const RAD = Math.PI / 180

function fixHour(h: number): number {
  return ((h % 24) + 24) % 24
}

function julianDay(date: string): number {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number]
  const a = Math.floor((14 - m) / 12)
  const yy = y + 4800 - a
  const mm = m + 12 * a - 3
  const jdn =
    d +
    Math.floor((153 * mm + 2) / 5) +
    365 * yy +
    Math.floor(yy / 4) -
    Math.floor(yy / 100) +
    Math.floor(yy / 400) -
    32045
  return jdn // noon of the date (Julian day number is the noon value)
}

/** Sun declination (degrees) and equation of time (hours) for a date. */
function sunPosition(date: string): { decl: number; eqt: number } {
  const D = julianDay(date) - 2451545.0
  const g = (357.529 + 0.98560028 * D) % 360
  const q = (280.459 + 0.98564736 * D) % 360
  const L = (q + 1.915 * Math.sin(g * RAD) + 0.02 * Math.sin(2 * g * RAD)) % 360
  const e = 23.439 - 0.00000036 * D
  const ra = fixHour(
    Math.atan2(Math.cos(e * RAD) * Math.sin(L * RAD), Math.cos(L * RAD)) / RAD / 15,
  )
  const decl = Math.asin(Math.sin(e * RAD) * Math.sin(L * RAD)) / RAD
  const eqt = q / 15 - ra
  return { decl, eqt: ((((eqt + 12) % 24) + 24) % 24) - 12 }
}

/** Hours between solar noon and the moment the sun is `angle` degrees below the horizon. */
function hoursFromNoon(angle: number, decl: number, lat: number): number | null {
  const x =
    (-Math.sin(angle * RAD) - Math.sin(decl * RAD) * Math.sin(lat * RAD)) /
    (Math.cos(decl * RAD) * Math.cos(lat * RAD))
  if (x < -1 || x > 1) return null // the sun never reaches that angle (high latitude)
  return Math.acos(x) / RAD / 15
}

export type PrayerTimes = Record<PrayerName, number | null> & { sunrise: number | null }

/**
 * Prayer times as minutes of the local day (0 to 1439), rounded to the
 * minute. `tzHours` is the device clock offset for that date in hours
 * (east positive), so daylight saving follows the device and no location
 * is read. A time is null when the sun never reaches the needed angle.
 */
export function prayerTimes(
  date: string,
  city: PracticeCity,
  method: PracticeMethod,
  tzHours: number,
): PrayerTimes {
  const { decl, eqt } = sunPosition(date)
  const noon = 12 + tzHours - city.lon / 15 - eqt
  const m = METHODS[method]
  const toMin = (h: number | null): number | null =>
    h === null ? null : Math.round(fixHour(h) * 60) % 1440

  const fajrT = hoursFromNoon(m.fajr, decl, city.lat)
  const riseT = hoursFromNoon(0.833, decl, city.lat)
  // Asr, standard shadow factor 1: the sun angle where shadow = object + noon shadow.
  const asrAngle = -Math.atan(1 / (1 + Math.tan(Math.abs(city.lat - decl) * RAD))) / RAD
  const asrT = hoursFromNoon(asrAngle, decl, city.lat)
  const maghribH = riseT === null ? null : noon + riseT
  let ishaH: number | null
  if (m.isha === null) ishaH = maghribH === null ? null : maghribH + (m.ishaDelay ?? 90) / 60
  else {
    const t = hoursFromNoon(m.isha, decl, city.lat)
    ishaH = t === null ? null : noon + t
  }
  return {
    fajr: toMin(fajrT === null ? null : noon - fajrT),
    sunrise: toMin(riseT === null ? null : noon - riseT),
    dhuhr: toMin(noon),
    asr: toMin(asrT === null ? null : noon + asrT),
    maghrib: toMin(maghribH),
    isha: toMin(ishaH),
  }
}

/** Anchors the profile turns on: none until the user enables it (rule 1). */
export function practiceAnchors(profile: PracticeProfile): readonly 'prayer-time'[] {
  return profile.enabled && findCity(profile.city) ? ['prayer-time'] : []
}

/** Minutes of the day for one prayer, or null when the profile is off or incomplete. */
export function prayerAnchorMinutes(
  profile: PracticeProfile,
  date: string,
  prayer: PrayerName,
  tzHours: number,
): number | null {
  const city = findCity(profile.city)
  if (!profile.enabled || !city) return null
  return prayerTimes(date, city, profile.method, tzHours)[prayer]
}

/** Whether the confirmed Ramadan range covers `date` (ends by itself after `to`). */
export function ramadanActive(profile: PracticeProfile, date: string): boolean {
  const r = profile.ramadanRange
  return profile.enabled && r !== null && date >= r.from && date <= r.to
}

/**
 * Quiet hours for a day: the Ramadan override only while the range is
 * active, the normal hours otherwise (rule 3).
 */
export function effectiveQuietHours(
  profile: PracticeProfile,
  date: string,
  normal: QuietHours | null,
  ramadan: QuietHours | null,
): QuietHours | null {
  return ramadanActive(profile, date) && ramadan ? ramadan : normal
}

/** Same for a habit's reminder time: shifted only inside the confirmed range. */
export function effectiveReminderMinutes(
  profile: PracticeProfile,
  date: string,
  normal: number | null,
  ramadan: number | null,
): number | null {
  return ramadanActive(profile, date) && ramadan !== null ? ramadan : normal
}

/** Validates a profile before it is saved. Returns messages, empty when valid. */
export function validatePracticeProfile(p: PracticeProfile): string[] {
  const errors: string[] = []
  if (!PRACTICE_METHODS.includes(p.method)) errors.push('Pick one of the listed methods.')
  if (p.enabled && !findCity(p.city)) errors.push('Pick a city from the list.')
  if (p.ramadanRange) {
    const { from, to } = p.ramadanRange
    if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to)) {
      errors.push('Use dates like 2027-02-08.')
    } else if (from > to) errors.push('The range must end on or after its start.')
    else if (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`) > 31 * 86_400_000) {
      errors.push('The range can be at most 31 days.')
    }
  }
  return errors
}

/**
 * Turning the feature off (rule 4): every habit stacked on the prayer
 * anchor loses only that link. Habits and history stay. Returns the ids
 * that changed so the caller can tell the user.
 */
export function removePrayerAnchors<T extends { id: string; stackAfter: string | null }>(
  habits: T[],
): { habits: T[]; changed: string[] } {
  const changed: string[] = []
  const next = habits.map((h) => {
    if (h.stackAfter !== 'prayer-time') return h
    changed.push(h.id)
    return { ...h, stackAfter: null }
  })
  return { habits: next, changed }
}

/** `HH:MM` for a minute of the day, always 24 hour digits (the UI localises digits). */
export function formatPrayerMinutes(min: number): string {
  const h = Math.floor(min / 60) % 24
  const m = min % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}
