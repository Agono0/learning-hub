/**
 * @file apps/web/tests/tutor-page-catalog.test.ts
 * @description The Socratic tutor page's words come from the catalog, in both locales, and the four
 * ladder prompts (model prompts, not UI text) stay English.
 */

import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { stripIsolates } from '@learning-hub/core/i18n/isolate'

const PAGE = readFileSync(
  join(fileURLToPath(new URL('..', import.meta.url)), 'app/tutor/page.tsx'),
  'utf8',
)
const KEYS = [...new Set([...PAGE.matchAll(/'(tutorChat\.[A-Za-z.]+)'/g)].map((m) => m[1]!))]

describe('tutor page catalog', () => {
  it('the page uses the catalog keys (anchor: the source names them)', () => {
    expect(KEYS.length).toBeGreaterThanOrEqual(38)
  })

  it('every key the page names resolves in English and in Arabic, and the Arabic is not the English', () => {
    const en = createTranslator('en').t
    const ar = createTranslator('ar').t
    const missing: string[] = []
    for (const k of KEYS) {
      const params = {
        title: 'T',
        id: 7,
        count: 3,
        keywords: 'K',
        logStep: 1,
        logWord: 'W',
        revealStep: 2,
      }
      const e = en(k, params)
      const a = ar(k, params)
      if (e === k || a === k || a === e) missing.push(k)
    }
    expect(missing).toEqual([])
  })

  it('the card count and save labels have a distinct Arabic form for each plural category', () => {
    const ar = createTranslator('ar').t
    // many and other share a sentence in Arabic, so five wordings cover six categories once the digits
    // are masked; dropping any other category folds two wordings into one.
    for (const key of ['tutorChat.summary.cards', 'tutorChat.summary.save']) {
      const forms = [0, 1, 2, 3, 11, 100].map((count) =>
        ar(key, { count }).replace(/[\d٠-٩]+/g, '#'),
      )
      expect(new Set(forms).size).toBe(5)
    }
  })

  it('the ladder prompts stay English and the page still compares them to the sent text', () => {
    for (const p of [
      "I'm stuck — give me a nudge in the right direction (no answer).",
      'Still stuck — give me a conceptual hint (still no answer).',
      'Please walk through an analogous example step by step, then hand the next step back to me.',
      'I have made a genuine attempt and the ladder has not worked — please show the full solution.',
    ]) {
      expect(PAGE).toContain(p)
    }
    expect(PAGE).toContain('l.prompt === content')
  })

  it('no ladder label is a typed English string any more', () => {
    expect(PAGE).not.toMatch(/label: '\d · /)
    expect(PAGE).toContain("labelKey: 'tutorChat.ladder.solution'")
    expect(PAGE).toContain('t(l.labelKey, { n: i + 1 })')
  })

  it('the ladder digit is a parameter: no digit is typed into either locale', () => {
    // Both halves: the English file and the Arabic file next to it.
    const lanes = join(
      fileURLToPath(new URL('../../..', import.meta.url)),
      'packages/core/src/i18n/catalogs/lanes',
    )
    const src = ['tutor-page.ts', 'tutor-page.ar.ts']
      .map((file) => readFileSync(join(lanes, file), 'utf8'))
      .join('\n')
    const ladder = src.split('\n').filter((l) => l.includes("'tutorChat.ladder."))
    expect(ladder).toHaveLength(8)
    for (const l of ladder) expect(l).toContain('{n} · ')
    const ar = createTranslator('ar', undefined, { numerals: 'latn' }).t
    expect(stripIsolates(ar('tutorChat.ladder.hint', { n: 2 }))).toContain('2 · ')
  })
})
