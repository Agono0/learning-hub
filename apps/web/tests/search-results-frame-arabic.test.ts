/**
 * The /search results frame, in Arabic.
 *
 * The frame painted English literals: a digit glued to a scope label that was read
 * without a translator (`searchScopeLabel(activeScope)`), the capped-overview
 * sentence, the group heading, the done badge, the untitled fallback and the
 * browsing-limit sentence. In Arabic those stayed English inside an Arabic shell,
 * and the count put the digit at the wrong end of an RTL line.
 *
 * The frame now calls `t()` on a lane that ships both locales, and the route
 * manifest names that lane so the surface loads it. This test holds the three
 * things that can quietly break: the lane is in the surface subset, the Arabic is
 * Arabic, and no English literal came back.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/s6b-search-page.ar'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/s6b-search-page'

const WEB = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const read = (path: string) => readFileSync(join(WEB, '..', '..', path), 'utf8')

const PAGE = 'apps/web/app/search/page.tsx'
const SUBSET = 'apps/web/src/ui/lane-catalogs/subsets/app-search--s6b-search-page.ts'

const KEYS = [
  'srch.results.count',
  'srch.results.fallback',
  'srch.results.loading',
  'srch.results.capped',
  'srch.results.limit',
  'srch.tasks.heading',
  'srch.hit.done',
  'srch.hit.untitled',
]

const ARABIC = /[\u0600-\u06FF]/

describe('the /search results frame', () => {
  it('is in the lane subset the surface imports', () => {
    const subset = read(SUBSET)
    for (const key of KEYS) expect(subset, key).toContain(`"${key}"`)
  })

  it('has Arabic for every key, and it is not the English', () => {
    for (const key of KEYS) {
      expect(ar[key], key).toBeTruthy()
      expect(en[key], key).toBeTruthy()
      expect(ar[key], key).not.toBe(en[key])
      expect(ar[key], key).toMatch(ARABIC)
    }
  })

  it('keeps every number a placeholder, in both locales', () => {
    expect(en['srch.results.count']).toContain('{count, plural,')
    expect(ar['srch.results.count']).toContain('{count, plural,')
    for (const key of ['srch.results.capped']) {
      expect(en[key], key).toContain('{hits}')
      expect(en[key], key).toContain('{tasks}')
      expect(ar[key], key).toContain('{hits}')
      expect(ar[key], key).toContain('{tasks}')
    }
  })

  it('names the lane in the route manifest', () => {
    expect(read('apps/web/app/search/search-lanes.ts')).toContain("'s6b-search-page'")
  })

  it('reads the frame through t(), not English literals', () => {
    const page = read(PAGE)
    for (const key of KEYS) expect(page, key).toContain(`t('${key}'`)
    for (const literal of [
      'loaded result',
      'Capped overview',
      'substring fallback (FTS',
      'browsing limit',
      "'(untitled)'",
      '>done<',
    ]) {
      expect(page, literal).not.toContain(literal)
    }
  })
})
