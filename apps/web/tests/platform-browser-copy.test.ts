/**
 * The browser panel reads in Arabic.
 *
 * The rules in `platform-browser-facts.ts` carry no copy any more: they answer with values, flags
 * and core tokens, and `platform-browser-copy.ts` turns those into sentences through one literal
 * catalog call each. This suite holds the two halves together, because the failure this fixes was
 * quiet - the panel painted English sentences from the rules while the Arabic catalog had nothing
 * for them, and a screen full of English in an Arabic interface looks like a missing translation
 * rather than a rule module that writes its own copy.
 */
import { describe, expect, it } from 'vitest'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/l8d-platform'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/l8d-platform.ar'
import { browserFacts, defaultBrowserCase } from '@/lib/platform-browser-facts'
import { browserFactLines, browserSummary } from '@/components/platform-browser-copy'

/** Keys whose value is punctuation, a separator or a substitution with no words of its own. */
const NO_WORDS = new Set([
  'platform.browser.summary.line',
  // A bare numeral in the reader's own digits: the plural block exists to format it, not to inflect.
  'platform.browser.phrase.size',
])

const browserKeys = Object.keys(en).filter((key) => key.startsWith('platform.browser.'))
const arabicKeys = new Set(Object.keys(ar).filter((key) => key.startsWith('platform.browser.')))

describe('the browser panel catalog', () => {
  it('has an Arabic value for every English key', () => {
    expect(browserKeys.filter((key) => !arabicKeys.has(key))).toEqual([])
  })

  it('writes every Arabic value in Arabic letters', () => {
    const withoutArabic = browserKeys.filter(
      (key) => !NO_WORDS.has(key) && !/[\u0600-\u06FF]/.test(ar[key] ?? ''),
    )
    expect(withoutArabic).toEqual([])
  })
})

describe('the browser rules carry no copy', () => {
  it('answers with a key, data and a rule, and no words', () => {
    const facts = browserFacts(defaultBrowserCase())
    expect(facts).toHaveLength(16)
    for (const fact of facts) {
      expect(Object.keys(fact).sort()).toEqual(['data', 'key', 'rule'])
      for (const value of Object.values(fact.data)) {
        if (typeof value !== 'string') continue
        // A token is one kebab-case word, a product name is at most two; a sentence is what this
        // file must not produce, and a sentence carries punctuation or runs long.
        expect(value).not.toMatch(/[.,;:!?]/)
        expect(value.split(' ').length).toBeLessThanOrEqual(2)
      }
    }
  })

  it('prints the core tokens through the catalog, not raw', () => {
    // A translator that records the keys it is asked for, so a raw token shows up as a value that
    // is not a catalog key.
    const asked: string[] = []
    const t = (key: string, params?: Record<string, string | number>) => {
      asked.push(key)
      return params ? Object.values(params).map(String).join(' ') : key
    }
    const lines = browserFactLines(defaultBrowserCase(), t)
    expect(lines).toHaveLength(16)
    // Every core token the rules answer with reaches the screen through a catalog key, so the
    // token itself is never painted: `unreachableShellMode()` used to print `passive-no-new-blocks`.
    expect(asked).toContain('platform.browser.phrase.mode.passive-no-new-blocks')
    expect(asked).toContain('platform.browser.phrase.update.reload-toast')
    expect(asked).toContain('platform.browser.phrase.critical.update-now-prompt')
    expect(asked).toContain('platform.browser.phrase.target.browser-tab')
    expect(asked).toContain('platform.browser.phrase.source.ci-artifacts')
    for (const line of lines) {
      expect(line.label).toMatch(/^platform\.browser\./)
    }
  })

  it('builds the copied summary through the same sentences', () => {
    const seen: string[] = []
    const t = (key: string, params?: Record<string, string | number>) => {
      seen.push(key)
      return params ? Object.values(params).map(String).join(' ') : key
    }
    const summary = browserSummary(defaultBrowserCase(), t)
    expect(summary.split('\n')).toHaveLength(17)
    expect(seen).toContain('platform.browser.summary.heading')
  })
})
