/**
 * The failure panel answers with decisions, not with restated rules, and it used to compose those
 * answers in English. The answers are catalog keys now, and the labels that carry a count are ICU
 * plurals, because English and Arabic do not agree on how many forms a count has. So these tests
 * assert the key each case selects, the values the sentence carries, and that every key the panel
 * can paint exists in both languages with exactly the parameters its sentence interpolates.
 */
import { describe, expect, it } from 'vitest'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/l8d-platform'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/l8d-platform.ar'
import {
  defaultFailureCase,
  failureFactParts,
  standingFailureRuleParts,
  type FailureCase,
  type FailureFactPart,
} from '@/lib/platform-failure-facts'

const base: FailureCase = defaultFailureCase('2026-12-07')

const part = (input: FailureCase, key: string): FailureFactPart => {
  const found = failureFactParts(input).find((fact) => fact.key === key)
  if (!found) throw new Error(`no ${key} line`)
  return found
}

const full = (suffix: string): string => `platform.failure.${suffix}`

/** Every parameter a catalog sentence interpolates, whether plain or the subject of an ICU plural. */
const holes = (sentence: string): string[] =>
  [...sentence.matchAll(/\{\s*(\w+)\s*[,}]/g)].map((match) => match[1])

describe('the permission lines', () => {
  it('names the Bluetooth step the refusal count has reached', () => {
    const first = part({ ...base, bleDenialsThisSession: 1 }, 'ble-denial')
    const later = part({ ...base, bleDenialsThisSession: 3 }, 'ble-denial')
    expect(first.labelKey).toBe('fact.bleDenial.label')
    expect(first.params.count).toBe(1)
    expect(String(first.params.step)).toMatch(/^word\.ble\./)
    expect(later.params.count).toBe(3)
  })

  it('answers the local-network banner differently once it has shown today', () => {
    const fresh = part({ ...base, iosBannerLastShownDay: null }, 'ios-banner')
    const shown = part({ ...base, iosBannerLastShownDay: base.today }, 'ios-banner')
    expect(fresh.valueKey).not.toBe(shown.valueKey)
    expect(fresh.labelKey).not.toBe(shown.labelKey)
    expect(Number(shown.params.max)).toBeGreaterThan(0)
  })
})

describe('the crash lines', () => {
  it('offers safe mode only once the crash loop is real', () => {
    expect(part({ ...base, crashesLastFiveMinutes: 1 }, 'crash-loop').valueKey).toBe(
      'fact.crashLoop.value.normal',
    )
    expect(part({ ...base, crashesLastFiveMinutes: 5 }, 'crash-loop').valueKey).toBe(
      'fact.crashLoop.value.safe',
    )
  })

  it('carries the launch-crash count, and says which of the three outcomes applies', () => {
    const line = part({ ...base, launchCrashesLastMinute: 2 }, 'launch-crashes')
    expect(line.params.count).toBe(2)
    expect(['fact.launchCrashes.value.safe', 'fact.launchCrashes.value.relaunch', 'fact.launchCrashes.value.stayClosed']).toContain(
      line.valueKey,
    )
  })
})

describe('the version line', () => {
  it('picks supported, warned or below the floor, and names the platform by key', () => {
    const keys = [0, 1, 40].map(
      (version) => part({ ...base, version, endsSoonDate: '2027-01-01' }, 'version-support').valueKey,
    )
    expect(new Set(keys).size).toBeGreaterThan(1)
    const line = part(base, 'version-support')
    expect(String(line.params.platform)).toMatch(/^word\.platform\./)
  })
})

describe('the lines', () => {
  it('returns one line per question, with no duplicate ids and a rule on each', () => {
    const all = [...failureFactParts(base), ...standingFailureRuleParts()]
    const keys = all.map((fact) => fact.key)
    expect(new Set(keys).size).toBe(keys.length)
    expect(failureFactParts(base).length).toBe(15)
    expect(standingFailureRuleParts().length).toBe(6)
    for (const fact of all) expect(fact.rule.trim()).not.toBe('')
  })
})

describe('the failure catalog', () => {
  const cases: FailureCase[] = [
    base,
    { ...base, bleDenialsThisSession: 0 },
    { ...base, bleDenialsThisSession: 3 },
    { ...base, iosBannerLastShownDay: base.today },
    { ...base, crashesLastFiveMinutes: 5 },
    { ...base, launchCrashesLastMinute: 2 },
    { ...base, version: 0 },
    { ...base, version: 40 },
    { ...base, platform: 'ios' },
    { ...base, platform: 'windows' },
  ]

  const suffixes = (): string[] => {
    const out = new Set<string>([
      'title',
      'copy',
      'intro',
      'summaryTitle',
      'copied',
      'clipboard',
      'group.permission',
      'group.crash',
      'group.recovery',
      'group.version',
      'group.standing',
      ...['platform', 'version', 'ble', 'crashes', 'launchCrashes', 'backgroundFailures', 'banner'].map(
        (name) => `field.${name}`,
      ),
      ...['android', 'ios', 'macos', 'windows', 'browser'].map((name) => `platform.${name}`),
    ])
    for (const input of cases) {
      for (const fact of [...failureFactParts(input), ...standingFailureRuleParts()]) {
        out.add(fact.labelKey)
        out.add(fact.valueKey)
        for (const value of Object.values(fact.params)) {
          if (typeof value === 'string' && /^(word|fact|standing)\./.test(value)) out.add(value)
        }
      }
    }
    return [...out]
  }

  it('has an English sentence and an Arabic sentence for every key the panel names', () => {
    for (const suffix of suffixes()) {
      expect(en[full(suffix)], `en ${suffix}`).toBeTruthy()
      expect(ar[full(suffix)], `ar ${suffix}`).toBeTruthy()
    }
  })

  it('interpolates exactly the parameters the line carries', () => {
    for (const input of cases) {
      for (const fact of [...failureFactParts(input), ...standingFailureRuleParts()]) {
        const names = new Set(Object.keys(fact.params))
        for (const suffix of [fact.labelKey, fact.valueKey]) {
          for (const hole of holes(en[full(suffix)])) {
            expect(names.has(hole), `${suffix} wants ${hole}`).toBe(true)
          }
        }
      }
    }
  })

  it('carries every ICU plural form Arabic needs on the labels that count', () => {
    for (const suffix of ['fact.bleDenial.label', 'fact.crashLoop.label', 'fact.launchCrashes.label', 'fact.backgroundFailures.label']) {
      for (const form of ['zero', 'one', 'two', 'few', 'many', 'other']) {
        expect(ar[full(suffix)].includes(`${form} {`), `ar ${suffix} ${form}`).toBe(true)
      }
    }
  })

  it('leaves no English sentence in the Arabic catalog', () => {
    // Product names stay in Latin script in Arabic copy: they are names, not words to translate.
    const names = /\b(macOS|iOS|Android|Windows|JavaScript|mDNS|Linux|PWA|API|CI|MB)\b/g
    for (const suffix of suffixes()) {
      // Strip the ICU skeleton too: a plural's form names and its placeholder are syntax, not copy.
      const words = ar[full(suffix)]
        .replace(/\{[^{}]*/g, '')
        .replace(/\}/g, '')
        .replace(/\b(zero|one|two|few|many|other)\b/g, '')
        .replace(names, '')
      expect(/[A-Za-z]{4,}/.test(words), `ar ${suffix}`).toBe(false)
    }
  })
})
