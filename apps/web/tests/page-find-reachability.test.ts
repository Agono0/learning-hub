import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

/**
 * In-page find is only worth its tests if a page mounts it (spec 09 COL-124).
 *
 * `PageFindPanel` and `PageFindBar` shipped with a full suite and no importer: the bar, the
 * count line and the diacritics option were all covered, and no reader rendered any of it.
 * These assertions fail when the mount is removed, which is the shape a passing component test
 * cannot catch on its own.
 */
const WEB = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (path: string) => readFileSync(join(WEB, path), 'utf8')

const READER = 'src/components/public/Reader.tsx'
const PANEL = 'src/components/search/PageFindPanel.tsx'
const BAR = 'src/components/search/PageFindBar.tsx'
const SHARED_PAGE = 'app/p/[token]/page.tsx'

describe('in-page find is mounted, not only tested', () => {
  it('the shared page reader imports and renders the find panel', () => {
    const reader = read(READER)
    expect(reader).toContain("from '@/components/search/PageFindPanel'")
    expect(reader).toMatch(/<PageFindPanel[\s\S]*?blocks=/)
  })

  it('the find panel still renders the bar', () => {
    const panel = read(PANEL)
    expect(panel).toContain("from './PageFindBar'")
    expect(panel).toMatch(/<PageFindBar/)
  })

  it('the reader itself is reached from a route', () => {
    expect(read(SHARED_PAGE)).toContain('PublicReader')
  })

  it('something outside the component directory imports the panel', () => {
    const importers = [READER].filter((path) =>
      read(path).includes("from '@/components/search/PageFindPanel'"),
    )
    expect(importers.length).toBeGreaterThan(0)
  })

  it('every find key the bar renders exists in both catalogs', () => {
    const sources = read(BAR) + read(PANEL)
    const lanes = '../../packages/core/src/i18n/catalogs/lanes/'
    const english = read(`${lanes}l4c-page-find.ts`)
    const arabic = read(`${lanes}l4c-page-find.ar.ts`)
    const used = new Set([...sources.matchAll(/'(collab\.find\.[a-zA-Z]+)'/g)].map((m) => m[1]))
    expect(used.size).toBeGreaterThan(4)
    // The Arabic half lives in its own file, so each key is counted once per catalog.
    for (const key of used) {
      expect(english.split(`'${key}'`).length - 1, `${key} in the English catalog`).toBe(1)
      expect(arabic.split(`'${key}'`).length - 1, `${key} in the Arabic catalog`).toBe(1)
    }
  })
})
