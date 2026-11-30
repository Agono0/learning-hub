/**
 * Practice aware profile (AMB-306): off by default, fixed-method times
 * for a fixed city, Ramadan range that ends by itself, anchors removed on
 * disable while habits stay, and copy without merit claims.
 */
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_PRACTICE_PROFILE,
  PRACTICE_CITIES,
  effectiveQuietHours,
  effectiveReminderMinutes,
  findCity,
  formatPrayerMinutes,
  practiceAnchors,
  prayerAnchorMinutes,
  prayerTimes,
  ramadanActive,
  removePrayerAnchors,
  validatePracticeProfile,
  type PracticeProfile,
} from '../src/practices/prayer'
import { en } from '../src/i18n/catalogs/en'
import { ar } from '../src/i18n/catalogs/ar'

const cairo = findCity('cairo')!
const on: PracticeProfile = { enabled: true, method: 'egypt', city: 'cairo', ramadanRange: null }

describe('prayer times', () => {
  it('matches known Cairo winter times within the one minute note plus method slack', () => {
    const t = prayerTimes('2026-12-21', cairo, 'egypt', 2)
    const near = (v: number | null, hhmm: string) => {
      const [h, m] = hhmm.split(':').map(Number) as [number, number]
      expect(Math.abs((v ?? -999) - (h * 60 + m))).toBeLessThanOrEqual(3)
    }
    near(t.fajr, '05:14')
    near(t.dhuhr, '11:53')
    near(t.asr, '14:41')
    near(t.maghrib, '16:59')
    near(t.isha, '18:23')
  })
  it('keeps the order of the day and follows the device offset (daylight saving)', () => {
    const t = prayerTimes('2026-06-21', cairo, 'egypt', 3)
    const order = [t.fajr, t.sunrise, t.dhuhr, t.asr, t.maghrib, t.isha] as number[]
    expect([...order].sort((a, b) => a - b)).toEqual(order)
    const winter = prayerTimes('2026-06-21', cairo, 'egypt', 2)
    expect((t.dhuhr as number) - (winter.dhuhr as number)).toBe(60)
  })
  it('the umm al-qura method uses a fixed delay for Isha', () => {
    const t = prayerTimes('2026-06-21', findCity('makkah')!, 'umm-al-qura', 3)
    expect((t.isha as number) - (t.maghrib as number)).toBe(90)
  })
  it('gives null instead of a guess when the sun never reaches the angle', () => {
    const north = { id: 'x', lat: 69.6, lon: 18.9 }
    expect(prayerTimes('2026-06-21', north, 'mwl', 2).fajr).toBeNull()
  })
  it('every listed city has valid coordinates', () => {
    for (const c of PRACTICE_CITIES) {
      expect(Math.abs(c.lat)).toBeLessThanOrEqual(90)
      expect(Math.abs(c.lon)).toBeLessThanOrEqual(180)
    }
  })
  it('formats minutes as 24 hour digits', () => {
    expect(formatPrayerMinutes(5 * 60 + 4)).toBe('05:04')
  })
})

describe('opt in rules', () => {
  it('is off, empty and inert by default', () => {
    expect(DEFAULT_PRACTICE_PROFILE.enabled).toBe(false)
    expect(practiceAnchors(DEFAULT_PRACTICE_PROFILE)).toEqual([])
    expect(prayerAnchorMinutes(DEFAULT_PRACTICE_PROFILE, '2026-12-21', 'fajr', 2)).toBeNull()
    expect(ramadanActive(DEFAULT_PRACTICE_PROFILE, '2027-02-10')).toBe(false)
  })
  it('enabled needs a listed city and a valid range', () => {
    expect(validatePracticeProfile({ ...on, city: '' }).length).toBe(1)
    expect(validatePracticeProfile({ ...on, city: 'nowhere' }).length).toBe(1)
    expect(validatePracticeProfile(on)).toEqual([])
    expect(
      validatePracticeProfile({ ...on, ramadanRange: { from: '2027-03-10', to: '2027-02-08' } })
        .length,
    ).toBe(1)
    expect(
      validatePracticeProfile({ ...on, ramadanRange: { from: '2027-02-08', to: '2027-04-08' } })
        .length,
    ).toBe(1)
    expect(practiceAnchors(on)).toEqual(['prayer-time'])
  })
  it('ramadan changes reminder and quiet hours only inside the range and ends itself', () => {
    const p = { ...on, ramadanRange: { from: '2027-02-08', to: '2027-03-09' } }
    const normal = { fromMinutes: 22 * 60, toMinutes: 7 * 60 }
    const ram = { fromMinutes: 1 * 60, toMinutes: 4 * 60 }
    expect(effectiveQuietHours(p, '2027-02-08', normal, ram)).toEqual(ram)
    expect(effectiveQuietHours(p, '2027-03-09', normal, ram)).toEqual(ram)
    expect(effectiveQuietHours(p, '2027-03-10', normal, ram)).toEqual(normal)
    expect(effectiveReminderMinutes(p, '2027-02-20', 480, 600)).toBe(600)
    expect(effectiveReminderMinutes(p, '2027-04-01', 480, 600)).toBe(480)
    expect(effectiveReminderMinutes({ ...p, enabled: false }, '2027-02-20', 480, 600)).toBe(480)
  })
  it('turning it off removes only the prayer anchor', () => {
    const habits = [
      { id: 'a', name: 'Read', stackAfter: 'prayer-time' },
      { id: 'b', name: 'Walk', stackAfter: 'waking' },
      { id: 'c', name: 'Write', stackAfter: null },
    ]
    const r = removePrayerAnchors(habits)
    expect(r.changed).toEqual(['a'])
    expect(r.habits.map((h) => h.stackAfter)).toEqual([null, 'waking', null])
    expect(r.habits).toHaveLength(3)
  })
})

describe('practice copy', () => {
  const merit = /reward|blessing|blessed|merit|sin|ثواب|أجر|حسنات|بركة|ذنب/i
  it('has no merit claims in either language', () => {
    for (const cat of [en, ar] as Record<string, string>[]) {
      for (const [k, v] of Object.entries(cat)) {
        if (k.startsWith('settings.practice.') || k.startsWith('habits.practice.')) {
          expect(v, k).not.toMatch(merit)
        }
      }
    }
  })
})
