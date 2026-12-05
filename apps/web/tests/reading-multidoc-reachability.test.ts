import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

/**
 * Side-by-side reading is only worth its modules if a reader can open it (spec 18/62, WDW-001 to WDW-006).
 *
 * The seven `multidoc` modules shipped with tests and no importer. Nothing here has a table or an API,
 * so the surface is a route that keeps its state on the device; these assertions fail when the route or
 * one of its mounts is removed, which a component test on its own cannot catch.
 */
const WEB = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (path: string) => readFileSync(join(WEB, path), 'utf8')

const PAGE = 'app/reading/split/page.tsx'
const SHELF = 'app/reading/page.tsx'
const HOOK = 'src/components/reading/multidoc/use-multidoc.ts'
const TEXT = 'src/components/reading/multidoc/use-document-text.ts'
const SPLIT = 'src/components/reading/multidoc/SplitPanel.tsx'
const TABS = 'src/components/reading/multidoc/TabsPanel.tsx'
const COMPARE = 'src/components/reading/multidoc/ComparePanel.tsx'
const COPY = 'src/components/reading/multidoc/CopyPanel.tsx'
const LANES = [
  '../../packages/core/src/i18n/catalogs/lanes/l6m-multidoc.ts',
  '../../packages/core/src/i18n/catalogs/lanes/l6m-multidoc.ar.ts',
]

describe('side-by-side reading is mounted, not only tested', () => {
  it('the route imports and renders every panel', () => {
    const page = read(PAGE)
    for (const [file, tag] of [
      ['SplitPanel', '<SplitPanel'],
      ['TabsPanel', '<TabsPanel'],
      ['ComparePanel', '<ComparePanel'],
      ['CopyPanel', '<CopyPanel'],
    ] as const) {
      expect(page, `${PAGE} must import ${file}`).toContain(
        `from '@/components/reading/multidoc/${file}'`,
      )
      expect(page, `${PAGE} must render ${tag}`).toMatch(new RegExp(`${tag}[\\s/>]`))
    }
  })

  it('the shelf the reader already uses links to the route', () => {
    expect(read(SHELF)).toContain('href="/reading/split"')
  })

  it('the barrel is what the device-storage hook reaches the rules through', () => {
    // index.ts is a module like any other: it counts as wired only when something imports it.
    expect(read(HOOK)).toContain("from '@learning-hub/core/multidoc'")
    expect(read(HOOK)).toContain('saveWindowState')
    expect(read(HOOK)).toContain('restoreWindow')
  })

  it('each panel reaches the module that owns its behaviour', () => {
    const split = read(SPLIT)
    expect(split).toContain("from '@learning-hub/core/multidoc'")
    expect(split).toContain('followerTarget')
    expect(split).toContain('dividerStep')

    expect(read(TABS)).toContain('TAB_LIMIT')
    const compare = read(COMPARE)
    expect(compare).toContain('diffWords')
    expect(compare).toContain('changesToText')
    expect(compare).toContain('navigateChange')

    const copy = read(COPY)
    expect(copy).toContain('copyQuote')
    expect(copy).toContain('undoCopy')
    expect(copy).toContain('quoteCitation')
  })

  it('the document text comes from the document endpoint, not from the shelf row', () => {
    expect(read(TEXT)).toContain('`/api/reading/${documentId}`')
    expect(read(SPLIT)).toContain('useDocumentText')
    expect(read(COMPARE)).toContain('useDocumentText')
  })

  it('nothing in the surface writes to a list or document table', () => {
    // Every area here is per-device state with no table behind it: a POST from this surface would be
    // a server the spec does not describe.
    for (const path of [HOOK, SPLIT, TABS, COMPARE, COPY, PAGE]) {
      const source = read(path)
      expect(source, `${path} must not send`).not.toMatch(/apiSend\(|useMutation\(/)
    }
  })

  it('the divider rules the spec numbers are implemented and clamped', () => {
    const hook = read(HOOK)
    // WDW-008 rule 2: 25 to 75 percent, five percent per arrow key, Home and End at the edges.
    expect(hook).toContain('Math.min(75, Math.max(25')
    expect(hook).toContain("key === 'ArrowLeft'")
    expect(hook).toContain("key === 'ArrowRight'")
    expect(hook).toContain("key === 'Home'")
    expect(hook).toContain("key === 'End'")
  })

  it('every key the surface renders exists in both catalogs', () => {
    const sources = [PAGE, SPLIT, TABS, COMPARE, COPY].map(read).join('')
    const catalogs = LANES.map(read)
    const used = new Set([...sources.matchAll(/'(l6m\.[a-zA-Z0-9._]+)'/g)].map((m) => m[1]))
    expect(used.size).toBeGreaterThan(40)
    for (const key of used) {
      for (const [index, catalog] of catalogs.entries()) {
        expect(
          catalog.includes(`'${key}'`),
          `${key} must be in the ${index === 0 ? 'English' : 'Arabic'} catalog`,
        ).toBe(true)
      }
    }
  })
})
