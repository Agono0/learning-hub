/**
 * One cache version, one place it is written.
 *
 * The worker cannot import `CACHE_PREFIX` (a service worker is a plain script
 * with no module graph), so the value is duplicated by necessity: the literal in
 * `apps/web/public/sw.js` and the constant in
 * `packages/core/src/platform/sw-update.ts`. This test is what keeps that
 * duplication honest - it reads the worker's own `VERSION` and asserts the two
 * agree. A bump to one without the other goes red here rather than becoming
 * `cachesToDelete()` quietly calling every live cache deletable.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CACHE_PREFIX } from '@learning-hub/core/platform/sw-update'

const worker = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8')

describe('service worker cache version', () => {
  it('is the version the worker runs', () => {
    const declared = /const VERSION = '([^']+)'/.exec(worker)?.[1]
    expect(declared, 'the worker must declare VERSION as a plain string').toBeTruthy()
    expect(declared).toBe(CACHE_PREFIX)
  })

  it('names its caches after that version, so the delete rule can work', () => {
    // cachesToDelete keeps what starts with the prefix and drops the rest; a
    // cache named without the prefix would be deleted on activate.
    for (const name of ['STATIC_CACHE', 'PAGE_CACHE', 'API_CACHE']) {
      expect(worker).toContain(`const ${name} = \`\${VERSION}-`)
    }
  })
})
