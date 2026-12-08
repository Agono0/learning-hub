/**
 * The browser rules answer with values, flags and core tokens - never with sentences.
 *
 * The words moved to `platform-browser-copy.ts` in #2743: this file hands the panel a key, the
 * values to interpolate and the rule that decided it, and the copy layer turns those into
 * sentences from the catalog. Two suites hold the other halves: `platform-browser-copy.test.ts`
 * for the catalog and the sentence builder, and `dom/platform-browser-panel-sentences.test.tsx`
 * for the panel that puts a sentence in front of a reader. This one holds the rules.
 */
import { describe, expect, it } from 'vitest'
import { INSTALL_PROMPT_DISMISS_DAYS, INSTALL_PROMPT_MIN_VISITS } from '@learning-hub/core/platform-pwa-edge'
import {
  browserFacts,
  defaultBrowserCase,
  installPromptReason,
  type BrowserCase,
} from '@/lib/platform-browser-facts'

const base: BrowserCase = defaultBrowserCase()

const fact = (input: BrowserCase, key: string) => {
  const found = browserFacts(input).find((entry) => entry.key === key)
  if (!found) throw new Error(`no fact named ${key}`)
  return found
}

describe('installPromptReason', () => {
  it('waits for the third visit', () => {
    expect(installPromptReason({ ...base, visits: 2 })).toBe('visits')
    expect(installPromptReason({ ...base, visits: INSTALL_PROMPT_MIN_VISITS })).toBe('allowed')
  })

  it('refuses once the app is installed', () => {
    expect(installPromptReason({ ...base, visits: 9, installed: true })).toBe('installed')
  })

  it('holds a dismissal for ninety days and releases it after that', () => {
    expect(installPromptReason({ ...base, visits: 9, dismissedDaysAgo: 10 })).toBe('dismissed')
    expect(installPromptReason({ ...base, visits: 9, dismissedDaysAgo: INSTALL_PROMPT_DISMISS_DAYS })).toBe(
      'allowed',
    )
  })

  it('answers with one of four tokens, never with an empty string', () => {
    const answers = [
      installPromptReason(base),
      installPromptReason({ ...base, visits: 3 }),
      installPromptReason({ ...base, installed: true }),
      installPromptReason({ ...base, dismissedDaysAgo: 1 }),
    ]
    expect(new Set(answers)).toEqual(new Set(['allowed', 'installed', 'dismissed', 'visits']))
    for (const answer of answers) expect(answer.trim()).not.toBe('')
  })
})

describe('browserFacts', () => {
  it('carries sixteen facts, each a key, its data and the rule that decided it', () => {
    const facts = browserFacts(base)
    expect(facts).toHaveLength(16)
    for (const entry of facts) {
      expect(Object.keys(entry).sort()).toEqual(['data', 'key', 'rule'])
      expect(entry.key.trim()).not.toBe('')
      expect(entry.rule.trim()).not.toBe('')
    }
    const keys = facts.map((entry) => entry.key)
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('hands every fact data the copy layer can interpolate, with no empty value', () => {
    for (const entry of browserFacts(base)) {
      const names = Object.keys(entry.data)
      expect(names.length).toBeGreaterThan(0)
      for (const name of names) {
        expect(name.trim()).not.toBe('')
        expect(entry.data[name]).not.toBe('')
      }
    }
  })

  it('gives the install prompt the answer and the counts its sentence interpolates', () => {
    const prompt = fact({ ...base, visits: 2 }, 'install-prompt')
    expect(prompt.data).toMatchObject({
      visits: 2,
      reason: 'visits',
      min: INSTALL_PROMPT_MIN_VISITS,
      hold: INSTALL_PROMPT_DISMISS_DAYS,
    })
    expect(prompt.data.blocks).toBe(false)
    expect(fact({ ...base, visits: 3 }, 'install-prompt').data.reason).toBe('allowed')
    expect(fact({ ...base, visits: 9, installed: true }, 'install-prompt').data.reason).toBe('installed')
    expect(fact({ ...base, visits: 9, dismissedDaysAgo: 10 }, 'install-prompt').data.reason).toBe(
      'dismissed',
    )
    expect(fact({ ...base, visits: 9, dismissedDaysAgo: 90 }, 'install-prompt').data.reason).toBe(
      'allowed',
    )
  })

  it('records the dismissal the case carries, and zero when nothing was dismissed', () => {
    expect(fact(base, 'install-prompt').data.days).toBe(0)
    expect(fact({ ...base, dismissedDaysAgo: 10 }, 'install-prompt').data.days).toBe(10)
  })

  it('answers the rest with tokens and flags rather than words', () => {
    // The unreachable shell answers with a rule's name, which is exactly the token the panel used
    // to print straight into a sentence: it must stay a token here.
    expect(fact(base, 'extension-unreachable').data.mode).toBe('passive-no-new-blocks')
    expect(typeof fact(base, 'extension-history').data.records).toBe('boolean')
    expect(typeof fact(base, 'tooling').data.forks).toBe('boolean')
    expect(fact(base, 'extension-blocking').data.unpaired).toBe(base.unpaired)
  })
})
