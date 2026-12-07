/**
 * The browser panel answers with decisions, not with restated rules, and it used to compose those
 * answers in English. The answers are catalog keys now, so these tests assert the key each case
 * selects, the values the sentence carries, and that every key the panel can paint exists in both
 * languages with exactly the parameters its sentence interpolates.
 */
import { describe, expect, it } from 'vitest'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/l8d-platform'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/l8d-platform.ar'
import {
  browserFactParts,
  defaultBrowserCase,
  installPromptReasonPart,
  type BrowserCase,
  type BrowserFactPart,
} from '@/lib/platform-browser-facts'

const base: BrowserCase = defaultBrowserCase()

const part = (input: BrowserCase, key: string): BrowserFactPart => {
  const found = browserFactParts(input).find((fact) => fact.key === key)
  if (!found) throw new Error(`no ${key} line`)
  return found
}

const full = (suffix: string): string => `platform.browser.${suffix}`

describe('the install prompt', () => {
  it('refuses before the visit count is met, and says how many visits it takes', () => {
    const reason = installPromptReasonPart({ ...base, visits: 0 })
    expect(reason.valueKey).toBe('reason.visits')
    expect(Number(reason.params.needed)).toBeGreaterThan(0)
  })

  it('refuses while a dismissal still holds, and says for how long', () => {
    const reason = installPromptReasonPart({ ...base, visits: 99, dismissedDaysAgo: 1 })
    expect(reason.valueKey).toBe('reason.dismissed')
    expect(reason.params.days).toBe(1)
    expect(Number(reason.params.hold)).toBeGreaterThan(1)
  })

  it('refuses when the app is already installed', () => {
    expect(installPromptReasonPart({ ...base, installed: true }).valueKey).toBe('reason.installed')
  })

  it('allows once the visits are met and nothing is pending', () => {
    expect(installPromptReasonPart({ ...base, visits: 99 }).valueKey).toBe('reason.allowed')
  })

  it('carries the reason into the line, with the words the rules return', () => {
    const line = part(base, 'install-prompt')
    expect(line.valueKey).toBe('fact.installPrompt.value')
    expect(line.params.reason).toBe('reason.visits')
    expect(line.params.visits).toBe(base.visits)
    expect(String(line.params.blocks)).toMatch(/^word\./)
    expect(Number(line.params.max)).toBeGreaterThan(0)
  })
})

describe('the build and the extension', () => {
  it('labels the worker line by the build the case names', () => {
    expect(part(base, 'worker').labelKey).toBe('fact.worker.label.prod')
    expect(part({ ...base, dev: true }, 'worker').labelKey).toBe('fact.worker.label.dev')
    expect(part({ ...base, dev: true }, 'worker').params.registers).toMatch(/^word\./)
  })

  it('answers the extension line differently when it is unpaired', () => {
    expect(part({ ...base, unpaired: true }, 'extension-blocking').valueKey).toBe(
      'fact.extensionBlocking.value.unpaired',
    )
    expect(part({ ...base, unpaired: false }, 'extension-blocking').valueKey).toBe(
      'fact.extensionBlocking.value.paired',
    )
    expect(part({ ...base, unpaired: true }, 'extension-blocking').labelKey).toBe(
      'fact.extensionBlocking.label.unpaired',
    )
  })
})

describe('the lines', () => {
  it('returns one line per question, with no duplicate ids and a rule on each', () => {
    const keys = browserFactParts(base).map((fact) => fact.key)
    expect(new Set(keys).size).toBe(keys.length)
    expect(keys.length).toBe(16)
    for (const fact of browserFactParts(base)) {
      expect(fact.rule.trim()).not.toBe('')
      expect(fact.labelKey).not.toBe('')
      expect(fact.valueKey).not.toBe('')
    }
  })
})

describe('the browser catalog', () => {
  const cases: BrowserCase[] = [
    base,
    { ...base, visits: 0 },
    { ...base, visits: 99 },
    { ...base, visits: 99, dismissedDaysAgo: 2 },
    { ...base, installed: true },
    { ...base, dev: true },
    { ...base, unpaired: false },
  ]

  const suffixes = (): string[] => {
    const out = new Set<string>([
      'title',
      'copy',
      'intro',
      'summaryTitle',
      'visits',
      'dismissed',
      'copied',
      'clipboard',
      'check.installed',
      'check.dev',
      'check.unpaired',
    ])
    for (const input of cases) {
      for (const fact of browserFactParts(input)) {
        out.add(fact.labelKey)
        out.add(fact.valueKey)
        for (const value of Object.values(fact.params)) {
          if (typeof value === 'string' && /^(word|fact|reason)\./.test(value)) out.add(value)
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
      for (const fact of browserFactParts(input)) {
        const names = new Set(Object.keys(fact.params))
        for (const suffix of [fact.labelKey, fact.valueKey]) {
          const holes = [...en[full(suffix)].matchAll(/\{(\w+)\}/g)].map((match) => match[1])
          for (const hole of holes) expect(names.has(hole), `${suffix} wants ${hole}`).toBe(true)
        }
      }
    }
  })

  it('leaves no English sentence in the Arabic catalog', () => {
    for (const suffix of suffixes()) {
      const words = ar[full(suffix)].replace(/\{\w+\}/g, '')
      expect(/[A-Za-z]{4,}/.test(words), `ar ${suffix}`).toBe(false)
    }
  })
})
