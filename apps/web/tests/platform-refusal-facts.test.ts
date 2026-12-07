/**
 * The refusal panel answers with decisions, not with restated rules, and it used to compose those
 * answers in English. The answers are catalog keys now, and the core modules answer with enum
 * tokens rather than prose, so those stay tokens and the sentence around them is translated.
 *
 * These tests assert the key each case selects, the parameters and the lists a sentence renders,
 * and that every key the panel can paint exists in both languages.
 */
import { describe, expect, it } from 'vitest'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/l8d-platform'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/l8d-platform.ar'
import {
  defaultRefusalCase,
  refusalFactParts,
  type RefusalCase,
  type RefusalFactPart,
} from '@/lib/platform-refusal-facts'

const base: RefusalCase = defaultRefusalCase()

const part = (input: RefusalCase, key: string): RefusalFactPart => {
  const found = refusalFactParts(input).find((fact) => fact.key === key)
  if (!found) throw new Error(`no ${key} line`)
  return found
}

const full = (suffix: string): string => `platform.refusal.${suffix}`

const holes = (sentence: string): string[] =>
  [...sentence.matchAll(/\{\s*(\w+)\s*[,}]/g)].map((match) => match[1])

describe('the policy lines', () => {
  it('answers the payload line by whether the JSON parsed', () => {
    expect(part(base, 'payload').valueKey).toBe('fact.payload.value.valid')
    const broken = part({ ...base, payloadJson: 'not json' }, 'payload')
    expect(broken.valueKey).toBe('fact.payload.value.invalid')
  })

  it('gives every policy-controlled feature its own line, keyed by the feature token', () => {
    const features = refusalFactParts(base).filter((fact) => fact.key.startsWith('feature-'))
    expect(features.length).toBeGreaterThan(0)
    for (const feature of features) {
      expect(feature.labelKey).toBe('fact.feature.label')
      expect(String(feature.params.feature)).not.toBe('')
    }
  })

  it('reports a cloud and device disagreement as a conflict, with a word for the resolved value', () => {
    const line = part({ ...base, cloudSwitch: 'on', deviceSwitch: 'off' }, 'conflict')
    expect(line.valueKey).toBe('fact.conflict.value.conflict')
    expect(String(line.params.value)).toMatch(/^word\.(on|off|unset)$/)
    const agreed = part({ ...base, cloudSwitch: 'on', deviceSwitch: 'on' }, 'conflict')
    expect(agreed.valueKey).toBe('fact.conflict.value.plain')
  })

  it('names the sync reason as the token the rule returned', () => {
    const line = part({ ...base, managedNetwork: true, metered: true }, 'sync')
    expect(['fact.sync.value.allowed', 'fact.sync.value.refused']).toContain(line.valueKey)
  })
})

describe('the lists', () => {
  it('renders the event-log fields and the core flows as lists with a separator key', () => {
    const eventLog = part(base, 'event-log')
    expect(eventLog.lists.fields.items.length).toBeGreaterThan(0)
    expect(eventLog.lists.fields.joinKey).toBe('join.comma')
    const flows = part(base, 'core-flows')
    expect(flows.lists.flows.items.length).toBeGreaterThan(0)
    for (const item of flows.lists.flows.items) expect(item.key).toBe('fact.coreFlows.item')
  })

  it('renders the degraded features only when the mode degrades some', () => {
    const plain = part(base, 'degraded-features')
    expect(plain.valueKey).toBe('fact.degraded.value.none')
    expect(plain.lists.features.items.length).toBe(0)
    const hardened = part({ ...base, iosLockdown: true }, 'degraded-features')
    expect(hardened.valueKey).toBe('fact.degraded.value.list')
    expect(hardened.lists.features.items.length).toBeGreaterThan(0)
    expect(hardened.lists.features.joinKey).toBe('join.semicolon')
  })
})

describe('the lines', () => {
  it('returns one line per question, with no duplicate ids and a rule on each', () => {
    const facts = refusalFactParts(base)
    const keys = facts.map((fact) => fact.key)
    expect(new Set(keys).size).toBe(keys.length)
    for (const fact of facts) expect(fact.rule.trim()).not.toBe('')
  })

  it('covers all four groups', () => {
    const groups = new Set(refusalFactParts(base).map((fact) => fact.group))
    expect([...groups].sort()).toEqual(['lockdown', 'policy', 'signin', 'signing'])
  })
})

describe('the refusal catalog', () => {
  const cases: RefusalCase[] = [
    base,
    { ...base, payloadJson: 'not json' },
    { ...base, iosLockdown: true },
    { ...base, androidAdvancedProtection: true },
    { ...base, managedNetwork: true },
    { ...base, definitiveInvalidGrant: true },
    { ...base, cloudSwitch: 'unset' },
    { ...base, versionCodeCandidate: 1 },
    { ...base, entitlementComment: '' },
    { ...base, authPlatform: 'ios' },
  ]

  const suffixes = (): string[] => {
    const out = new Set<string>([
      'title',
      'copy',
      'intro',
      'summaryTitle',
      'copied',
      'clipboard',
      'join.comma',
      'join.semicolon',
      'join.plus',
      ...['policy', 'lockdown', 'signin', 'signing'].map((name) => `group.${name}`),
      ...['payload', 'channel', 'platform', 'biometricDays', 'versionCode', 'highestPublished', 'entitlement'].map(
        (name) => `field.${name}`,
      ),
      ...['managedNetwork', 'metered', 'iosLockdown', 'androidProtection', 'invalidGrant'].map(
        (name) => `check.${name}`,
      ),
      ...['cloud', 'device'].map((name) => `switch.${name}`),
      ...['web', 'ios', 'android', 'desktop'].map((name) => `platform.${name}`),
    ])
    for (const input of cases) {
      for (const fact of refusalFactParts(input)) {
        out.add(fact.labelKey)
        out.add(fact.valueKey)
        for (const value of Object.values(fact.params)) {
          if (typeof value === 'string' && /^word\./.test(value)) out.add(value)
        }
        for (const list of Object.values(fact.lists)) {
          out.add(list.joinKey)
          for (const item of list.items) {
            out.add(item.key)
            for (const value of Object.values(item.params)) {
              if (typeof value === 'string' && /^word\./.test(value)) out.add(value)
            }
          }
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
      for (const fact of refusalFactParts(input)) {
        const names = new Set([
          ...Object.keys(fact.params),
          ...Object.keys(fact.lists),
        ])
        for (const suffix of [fact.labelKey, fact.valueKey]) {
          for (const hole of holes(en[full(suffix)])) {
            expect(names.has(hole), `${suffix} wants ${hole}`).toBe(true)
          }
        }
        for (const list of Object.values(fact.lists)) {
          for (const item of list.items) {
            const itemNames = new Set(Object.keys(item.params))
            for (const hole of holes(en[full(item.key)])) {
              expect(itemNames.has(hole), `${item.key} wants ${hole}`).toBe(true)
            }
          }
        }
      }
    }
  })

  it('leaves no English sentence in the Arabic catalog', () => {
    const names = /\b(macOS|iOS|Android|Windows|JavaScript|mDNS|Linux|PWA|API|CI|MB|Gatekeeper|JSON|APKs|v1)\b/g
    for (const suffix of suffixes()) {
      const words = ar[full(suffix)]
        .replace(/\{[^{}]*/g, '')
        .replace(/\}/g, '')
        .replace(/\b(zero|one|two|few|many|other)\b/g, '')
        .replace(names, '')
      expect(/[A-Za-z]{4,}/.test(words), `ar ${suffix}`).toBe(false)
    }
  })
})
