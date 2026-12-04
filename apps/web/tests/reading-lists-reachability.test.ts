import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

/**
 * Reading lists are only worth their modules if a reader can open them (spec 18/50, RLE-001 to RLE-007).
 *
 * The six `lists` modules shipped with tests and no importer: create, due, progress, queue, views and
 * export were all covered, and no surface in the app used any of them. A list has no table and no API
 * in the spec, so the surface is a route that keeps its state on the device; these assertions fail when
 * the route or one of its mounts is removed, which a component test on its own cannot catch.
 */
const WEB = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (path: string) => readFileSync(join(WEB, path), 'utf8')

const PAGE = 'app/reading/lists/page.tsx'
const SHELF = 'app/reading/page.tsx'
const HOOK = 'src/components/reading/lists/use-lists.ts'
const LISTS = 'src/components/reading/lists/ListsPanel.tsx'
const NEXT_UP = 'src/components/reading/lists/NextUpPanel.tsx'
const VIEWS = 'src/components/reading/lists/ListViewsPanel.tsx'
const EXPORT = 'src/components/reading/lists/ListExportPanel.tsx'
const LANES = [
  '../../packages/core/src/i18n/catalogs/lanes/l6u-reading-lists.ts',
  '../../packages/core/src/i18n/catalogs/lanes/l6u-reading-lists.ar.ts',
]

describe('reading lists are mounted, not only tested', () => {
  it('the route imports and renders all four panels', () => {
    const page = read(PAGE)
    for (const [file, tag] of [
      ['./ListsPanel', '<ListsPanel'],
      ['./NextUpPanel', '<NextUpPanel'],
      ['./ListViewsPanel', '<ListViewsPanel'],
      ['./ListExportPanel', '<ListExportPanel'],
    ] as const) {
      expect(page, `${PAGE} must import ${file}`).toContain(
        `from '@/components/reading/lists/${file.slice(2)}'`,
      )
      expect(page, `${PAGE} must render ${tag}`).toMatch(new RegExp(`${tag}[\\s/>]`))
    }
  })

  it('the shelf the reader already uses links to the lists route', () => {
    expect(read(SHELF)).toContain('href="/reading/lists"')
  })

  it('the device-storage hook is the only place the list state lives', () => {
    const hook = read(HOOK)
    expect(hook).toContain("from '@learning-hub/core/lists/create'")
    expect(hook).toContain("from '@learning-hub/core/lists/due'")
    expect(hook).toContain("from '@learning-hub/core/lists/views'")
    expect(hook).toContain("from '@/lib/device-storage'")
    expect(hook).toMatch(/readDeviceStorage\(|writeDeviceStorage\(/)
  })

  it('each panel reaches the module that owns its behaviour', () => {
    const lists = read(LISTS)
    expect(lists).toContain("from '@learning-hub/core/lists/create'")
    expect(lists).toContain("from '@learning-hub/core/lists/due'")
    expect(lists).toContain("from '@learning-hub/core/lists/progress'")

    expect(read(NEXT_UP)).toContain("from '@learning-hub/core/lists/queue'")
    expect(read(VIEWS)).toContain("from '@learning-hub/core/lists/views'")
    expect(read(EXPORT)).toContain("from '@learning-hub/core/lists/export'")
  })

  it('nothing in the lists surface writes to the network', () => {
    // The spec gives a list no table and no API: a fetch here would be a surface the spec does not have.
    for (const path of [HOOK, LISTS, NEXT_UP, VIEWS, EXPORT, PAGE]) {
      const source = read(path)
      expect(source, `${path} must not call the network`).not.toMatch(
        /\bfetch\(|\baxios\b|useMutation\(/,
      )
    }
  })

  it('every list key the surface renders exists in both catalogs', () => {
    const sources = [PAGE, LISTS, NEXT_UP, VIEWS, EXPORT].map(read).join('')
    const catalogs = LANES.map(read)
    const used = new Set([...sources.matchAll(/'((?:l6|l6u)\.[a-zA-Z0-9._]+)'/g)].map((m) => m[1]))
    expect(used.size).toBeGreaterThan(30)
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
