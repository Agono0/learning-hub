/**
 * The registry starts from the English core (catalogs/registry.ts). These tests hold the switch:
 * nothing a route reaches statically imports the lanes, the registry reads its lanes through the
 * on-demand table, and the whole-English helpers fill the live object instead of replacing it.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { CATALOGS, ensureAllLanes, isLaneLoaded } from '../src/i18n/index'
import { registerWholeEnglish } from '../src/i18n/catalogs/registry'
import { en } from '../src/i18n/catalogs/en'
import { EN_CORE } from '../src/i18n/catalogs/en-core'
import { LANE_FILES } from '../src/i18n/catalogs/lanes/files'

const DIR = join(dirname(fileURLToPath(import.meta.url)), '../src/i18n/catalogs')
const imports = (file: string): string[] =>
  [...readFileSync(join(DIR, file), 'utf8').matchAll(/^import[^'"]*['"]([^'"]+)['"]/gm)].map(
    (m) => m[1]!,
  )

describe('English registry switch', () => {
  it('has no static edge from the registry or the core to the whole catalog or the lane table', () => {
    // The English core and the locale manifest are the only static edges this file may have. The
    // manifest (`i18n/locales.ts`) is the list of language codes, not catalog text, so it carries no
    // keys into the graph; everything that does - the whole English catalog, the lane table and the
    // Arabic half - has to stay behind the dynamic import asserted below. Pinned by name rather than
    // as the exact import list, which failed on any legitimate addition without saying anything
    // about the bytes.
    const registryImports = imports('registry.ts')
    expect(registryImports).toContain('./en-core')
    expect(
      registryImports.filter((spec) => spec !== './en-core' && spec !== '../locales'),
      'catalogs/registry.ts may only import the English core and the locale manifest',
    ).toEqual([])
    for (const file of ['en-core.ts', 'legacy-en.ts']) {
      for (const spec of imports(file)) {
        expect(spec).not.toMatch(/(^\.\/en$|lanes$|lanes\/index|en-lanes|lane-loaders|\.ar)/)
      }
    }
    expect(readFileSync(join(DIR, 'registry.ts'), 'utf8')).toContain(
      "import('./lanes/lane-loaders')",
    )
  })

  it('keeps one live English object, fills it in place and covers every lane key', async () => {
    const identity = CATALOGS.en
    registerWholeEnglish(en)
    await ensureAllLanes()
    expect(CATALOGS.en).toBe(identity)
    for (const tag of Object.keys(LANE_FILES)) expect(isLaneLoaded(tag)).toBe(true)
    expect(Object.keys(CATALOGS.en!).length).toBeGreaterThanOrEqual(Object.keys(en).length)
    for (const key of Object.keys(EN_CORE)) expect(CATALOGS.en![key]).toBe(en[key])
  })
})
