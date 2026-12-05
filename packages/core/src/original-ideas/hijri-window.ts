/**
 * @file hijri-window.ts
 * @description OI-C1 (spec 23, original ideas): two calendars, one date type,
 * explicit uncertainty (AC-05).
 *
 * A Hijri-named deadline is stored as a WINDOW, not a point: the earliest and
 * latest Gregorian day the label can fall on under the chosen method, plus the
 * method that produced them and a confirmed flag. Month starts differ by
 * method and by country, so a single stored date with a hidden conversion is
 * the failure this type exists to prevent. Deadlines inside a window are
 * scheduled against the earliest candidate, so the learner is never late
 * because of a late month start.
 *
 * Conversion below is the tabular (arithmetic) Islamic calendar with a pinned
 * epoch per method. The Umm al-Qura entry is the tabular approximation: the
 * real rule is conjunction-based and decided per month, so the approximation
 * is marked as such and sighting-based methods carry a window of
 * plus-or-minus one day by default. Pure, no I/O.
 */

/** Julian Day Number of the tabular epochs. */
const EPOCH_CIVIL = 1948440
const EPOCH_ASTRONOMICAL = 1948439

export interface HijriMethod {
  id: string
  /** Days of uncertainty either side of the computed day. */
  uncertaintyDays: number
  /** True when this method's output is an approximation of the named rule. */
  approximate: boolean
  /** Where the rule comes from. */
  citation: string
  epoch: number
}

/**
 * The versioned method table. A method is never picked silently for a user
 * whose community uses another one; the profile carries the choice.
 */
export const HIJRI_METHODS: Record<string, HijriMethod> = {
  'tabular-civil': {
    id: 'tabular-civil',
    uncertaintyDays: 0,
    approximate: false,
    citation: 'Tabular Islamic calendar, civil epoch (Friday)',
    epoch: EPOCH_CIVIL,
  },
  'tabular-astronomical': {
    id: 'tabular-astronomical',
    uncertaintyDays: 0,
    approximate: false,
    citation: 'Tabular Islamic calendar, astronomical epoch (Thursday)',
    epoch: EPOCH_ASTRONOMICAL,
  },
  'umm-al-qura-tabular': {
    id: 'umm-al-qura-tabular',
    uncertaintyDays: 1,
    approximate: true,
    citation:
      'Tabular approximation of the Umm al-Qura rule; the real calendar is conjunction-based (https://en.wikipedia.org/wiki/Umm_al-Qura_calendar)',
    epoch: EPOCH_CIVIL,
  },
  'local-sighting': {
    id: 'local-sighting',
    uncertaintyDays: 1,
    approximate: true,
    citation: 'Local sighting convention layered on the tabular calendar',
    epoch: EPOCH_CIVIL,
  },
}

export function isHijriMethodId(id: string): id is keyof typeof HIJRI_METHODS {
  return id in HIJRI_METHODS
}

/** Gregorian date as an ISO day string. */
export type IsoDay = string

/** Gregorian y/m/d to Julian Day Number (Fliegel-Van Flandern). */
export function gregorianToJdn(y: number, m: number, d: number): number {
  const a = Math.floor((14 - m) / 12)
  const y2 = y + 4800 - a
  const m2 = m + 12 * a - 3
  return (
    d +
    Math.floor((153 * m2 + 2) / 5) +
    365 * y2 +
    Math.floor(y2 / 4) -
    Math.floor(y2 / 100) +
    Math.floor(y2 / 400) -
    32045
  )
}

/** Julian Day Number to Gregorian y/m/d. */
export function jdnToGregorian(jdn: number): { y: number; m: number; d: number } {
  const a = jdn + 32044
  const b = Math.floor((4 * a + 3) / 146097)
  const c = a - Math.floor(146097 * b / 4)
  const dd = Math.floor((4 * c + 3) / 1461)
  const e = c - Math.floor((1461 * dd) / 4)
  const m = Math.floor((5 * e + 2) / 153)
  return {
    d: e - Math.floor((153 * m + 2) / 5) + 1,
    m: m + 3 - 12 * Math.floor(m / 10),
    y: 100 * b + dd - 4800 + Math.floor(m / 10),
  }
}

/** Hijri date to Julian Day Number under `method`'s epoch. */
export function hijriToJdn(hy: number, hm: number, hd: number, method: HijriMethod): number {
  return (
    hd +
    Math.ceil(29.5 * (hm - 1)) +
    (hy - 1) * 354 +
    Math.floor((3 + 11 * hy) / 30) +
    method.epoch -
    1
  )
}

function isoDay(jdn: number): IsoDay {
  const { y, m, d } = jdnToGregorian(jdn)
  return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

/** All Gregorian candidates for a Hijri label, ranked, with the method and why. */
export interface HijriConversion {
  candidates: { date: IsoDay; rank: number; reason: string }[]
  method: HijriMethod
  notes: string[]
}

export function convertHijri(
  hy: number,
  hm: number,
  hd: number,
  methodId: keyof typeof HIJRI_METHODS,
  sightingOffsetDays = 0,
): HijriConversion {
  const method = HIJRI_METHODS[methodId]
  const center = hijriToJdn(hy, hm, hd, method) + sightingOffsetDays
  const uncertainty = Math.max(method.uncertaintyDays, method.id === 'local-sighting' ? 1 : 0)
  const candidates = []
  for (let delta = -uncertainty; delta <= uncertainty; delta += 1) {
    candidates.push({
      date: isoDay(center + delta),
      rank: Math.abs(delta),
      reason:
        delta === 0
          ? 'computed day under the selected method'
          : `uncertainty margin ${delta > 0 ? '+' : ''}${delta} day${delta === 1 || delta === -1 ? '' : 's'}`,
    })
  }
  candidates.sort((a, b) => a.rank - b.rank || a.date.localeCompare(b.date))
  const notes = [method.citation]
  if (method.approximate) {
    notes.push('this method approximates a rule decided per month; treat the window, not the point')
  }
  return { candidates, method, notes }
}

/** A dated object that carries a Hijri label: a window, a method, a flag. */
export interface HijriDatedObject {
  id: string
  displayCalendar: 'hijri' | 'gregorian'
  hijriLabel: { hy: number; hm: number; hd: number }
  windowStart: IsoDay
  windowEnd: IsoDay
  methodId: string
  confirmed: boolean
}

export interface HijriWindowChange {
  field: 'method' | 'window' | 'confirmed'
  oldValue: unknown
  newValue: unknown
  ts: string
}

/** Creates the stored object for a Hijri-anchored goal (AC-05). */
export function createHijriAnchoredObject(
  id: string,
  label: { hy: number; hm: number; hd: number },
  methodId: keyof typeof HIJRI_METHODS,
  sightingOffsetDays = 0,
): HijriDatedObject {
  const conversion = convertHijri(label.hy, label.hm, label.hd, methodId, sightingOffsetDays)
  const dates = conversion.candidates.map((c) => c.date).sort()
  return {
    id,
    displayCalendar: 'hijri',
    hijriLabel: label,
    windowStart: dates[0]!,
    windowEnd: dates[dates.length - 1]!,
    methodId,
    confirmed: false,
  }
}

/**
 * Changes the method and recomputes the window. The old value is kept in the
 * append-only change log; a method change never overwrites silently (AC-05).
 */
export function changeHijriMethod(
  obj: HijriDatedObject,
  newMethodId: keyof typeof HIJRI_METHODS,
  ts: string,
  sightingOffsetDays = 0,
): { object: HijriDatedObject; changes: HijriWindowChange[] } {
  const next = createHijriAnchoredObject(
    obj.id,
    obj.hijriLabel,
    newMethodId,
    sightingOffsetDays,
  )
  next.confirmed = obj.confirmed
  const changes: HijriWindowChange[] = [
    { field: 'method', oldValue: obj.methodId, newValue: newMethodId, ts },
    {
      field: 'window',
      oldValue: { windowStart: obj.windowStart, windowEnd: obj.windowEnd },
      newValue: { windowStart: next.windowStart, windowEnd: next.windowEnd },
      ts,
    },
  ]
  return { object: next, changes }
}

/** The month start is confirmed: the window collapses to the confirmed day. */
export function confirmHijriMonthStart(
  obj: HijriDatedObject,
  confirmedDate: IsoDay,
  ts: string,
): { object: HijriDatedObject; changes: HijriWindowChange[] } {
  const next: HijriDatedObject = {
    ...obj,
    windowStart: confirmedDate,
    windowEnd: confirmedDate,
    confirmed: true,
  }
  return {
    object: next,
    changes: [
      {
        field: 'confirmed',
        oldValue: false,
        newValue: confirmedDate,
        ts,
      },
    ],
  }
}

/**
 * The day a deadline inside the window is scheduled against: the earliest
 * candidate, so a late month start never makes the learner late.
 */
export function scheduledAgainst(obj: HijriDatedObject): IsoDay {
  return obj.windowStart
}
