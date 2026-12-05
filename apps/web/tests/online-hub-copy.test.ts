/**
 * The /online hub's own copy (#2537).
 *
 * The page carried its five modes' headings, labels, placeholders and empty states as English
 * literals while the shell around them was translated, so an Arabic reader got Arabic chrome and an
 * English page. Three things hold that fix:
 *
 *  - the page's JSX carries no English text node of its own, so a new label added by hand fails here
 *    rather than shipping untranslated,
 *  - the `online-hub` lane defines the same keys in both languages, so a key added to one file and
 *    forgotten in the other fails here (the parity gate covers the whole catalog; this names the
 *    lane in the message),
 *  - the lane is named by the page's manifest, so the split loads it.
 *
 * A key resolved from a variable is not visible to a text scan, so this is a floor, not the whole
 * proof: the renders in `docs/renders` show the page in both languages.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/online-hub'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/online-hub.ar'

const WEB = join(dirname(fileURLToPath(import.meta.url)), '..')
const PAGE = join(WEB, 'app', 'online', 'page.tsx')
const MANIFEST = join(WEB, 'app', 'online', 'online-lanes.ts')

/** Bare identifiers a text node can hold without being copy. */
const CODE = new Set(['apiGet', 'apiSend'])

describe('the /online hub page copy', () => {
  it('has no English text node of its own', () => {
    const source = readFileSync(PAGE, 'utf8')
    const nodes = [...source.matchAll(/>\s*([A-Za-z][^<>{}]*?)\s*</g)]
      .map((match) => match[1].replace(/\s+/g, ' ').trim())
      .filter((text) => /[A-Za-z]{3,}/.test(text) && !CODE.has(text))
    expect(nodes).toEqual([])
  })

  it('defines the same keys in English and Arabic', () => {
    expect(Object.keys(ar).sort()).toEqual(Object.keys(en).sort())
  })

  it('is named by the page manifest, so the split loads it', () => {
    const manifest = readFileSync(MANIFEST, 'utf8')
    expect(manifest).toContain("'online-hub'")
  })
})
