import { readFileSync } from 'node:fs'
import { dirname, join, resolve as pathResolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { LANE_FILES } from '@learning-hub/core/i18n/catalogs/lanes/files'

/**
 * Status messages (WCAG 2.2 SC 4.1.3). Three things in this app change without a page load and used
 * to change silently for a screen reader user: a card being graded, a bulk replace finishing, and a
 * save failing. Each one now goes through `useAnnounce`, and each one reads its words from the
 * catalog, so the spoken line is a shipped string in both locales rather than a literal in a page.
 */
const WEB = pathResolve(dirname(fileURLToPath(import.meta.url)), '..')
const read = (rel: string): string => readFileSync(join(WEB, rel), 'utf8')

const laneEn: Record<string, string> = Object.assign(
  {},
  ...Object.values(LANE_FILES).map((l) => l.en),
)
const laneAr: Record<string, string> = Object.assign(
  {},
  ...Object.values(LANE_FILES).map((l) => l.ar),
)

const REVIEW_KEYS = [
  'l7.review.announce.graded',
  'l7.review.announce.gradedAgain',
  'l7.review.announce.done',
  'l7.review.announce.failed',
]
const REPLACE_KEYS = [
  'l11b.replace.announce.ran',
  'l11b.replace.announce.undone',
  'l11b.replace.announce.failed',
  'l11b.replace.announce.undoFailed',
]

describe('live announcements (4.1.3)', () => {
  it('the review session speaks the grade, the finish and a failed save', () => {
    const src = read('app/review/page.tsx')
    expect(src).toContain('useAnnounce()')
    for (const key of REVIEW_KEYS) expect(src, key).toContain(key)
  })

  it('a bulk replace speaks the count, the undo and a failure', () => {
    const src = read('src/components/cards/BulkReplaceDialog.tsx')
    expect(src).toContain('useAnnounce()')
    for (const key of REPLACE_KEYS) expect(src, key).toContain(key)
  })

  it('every spoken line exists in both locales', () => {
    for (const key of [...REVIEW_KEYS, ...REPLACE_KEYS]) {
      expect(laneEn[key], `en ${key}`).toBeTruthy()
      expect(laneAr[key], `ar ${key}`).toBeTruthy()
      // The Arabic must carry the same placeholders as the English, or the line throws when spoken.
      // A simple `{count}` and an ICU plural `{count, plural, ...}` name the same argument, and
      // Arabic needs the plural form (six categories) where English can use one sentence, so the
      // extractor reads the argument name rather than the whole brace. Inside a plural branch ICU's
      // "#" is that same number, so a plural line that uses it carries the argument too: counting
      // only the braces would read a correct Arabic plural as a missing placeholder.
      const placeholders = (text: string) => {
        const names = [...text.matchAll(/\{([a-zA-Z]+)(?=[,}])/g)].map((m) => m[1]!)
        const plural = /\{\s*([a-zA-Z]+)\s*,\s*plural\s*,/.exec(text)?.[1]
        if (plural && text.includes('#')) names.push(plural)
        return [...new Set(names)].sort()
      }
      expect(placeholders(laneAr[key]!), `ar ${key}`).toEqual(placeholders(laneEn[key]!))
    }
  })

  it('a failed save is spoken wherever it is reported: the toast region is live, danger is an alert', () => {
    const src = read('src/ui/Toast.tsx')
    expect(src).toContain('aria-live="polite"')
    expect(src).toContain("role={item.tone === 'danger' ? 'alert' : 'status'}")
  })
})
