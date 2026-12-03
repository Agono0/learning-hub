/**
 * The three counted lines #1790 did not reach, in apps/web/src/components/NearbyPanel.tsx.
 *
 * #1790 fixed seven sites that passed `String(count)` into a message carrying a plural block. Three
 * more in the same file still did at its tip: `nearby.history.done` (the history row), `nearby.devices
 * .lastResult` (the devices list) and `nearby.sync.resumed` (the sync notice). Their keys are flat in
 * both locales today, so nothing throws - which is exactly why this is a coincidence holding up a merge
 * order rather than a live bug: the branch that fixes the other seven is also the branch adding plural
 * blocks to Arabic, and the moment any of these three gains one, a stringified count throws at render in
 * Arabic and only in Arabic.
 *
 * Two halves, because neither alone is enough. The source half is the guard: it fails if any of the
 * three goes back to String(), and it fails if the call disappears, so a deletion cannot pass for a fix.
 * The translator half proves a number is safe to pass today, so the guard is not enforcing a shape the
 * messages reject.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core'

// jsdom gives no file: URL for import.meta.url, so the path is resolved from the workspace root.
const source = readFileSync(resolve(process.cwd(), 'src/components/NearbyPanel.tsx'), 'utf8')

/** Comments mention the pattern on purpose; only real calls count. */
function withoutComments(text: string): string {
  return text
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/(^|[^:])\/\/[^\n]*/g, '$1 ')
}

const KEYS = ['nearby.history.done', 'nearby.devices.lastResult', 'nearby.sync.resumed']

describe('the counted lines #1790 did not reach', () => {
  it('passes a number as the count, not a stringified one', () => {
    const code = withoutComments(source)
    const offenders = [...code.matchAll(/count:\s*String\s*\(/g)].map((m) =>
      code.slice(0, m.index).split('\n').length,
    )
    expect(offenders, 'count: String(...) still present at these lines').toEqual([])
  })

  it('still passes a count to each of the three keys, so removing the call is not a fix', () => {
    const code = withoutComments(source)
    for (const key of KEYS) {
      expect(code.includes(`t('${key}'`), `${key} is no longer rendered`).toBe(true)
    }
    // Each of the three carries a count argument somewhere after its own key.
    const withCount = KEYS.filter((key) => {
      const at = code.indexOf(`t('${key}'`)
      const slice = code.slice(at, at + 400)
      return /count:/.test(slice)
    })
    expect(withCount).toEqual(KEYS)
  })

  it('the three messages accept a number today, in both locales', () => {
    for (const locale of ['en', 'ar']) {
      const { t } = createTranslator(locale)
      expect(() => t('nearby.history.done', { count: 3 })).not.toThrow()
      expect(() => t('nearby.devices.lastResult', { count: 3 })).not.toThrow()
      expect(() => t('nearby.sync.resumed', { count: 3, inserted: 1, updated: 1, tombstoned: 1 })).not.toThrow()
      expect(t('nearby.history.done', { count: 3 })).toContain('3')
    }
  })
})
