/**
 * The knowledge-space studio's copy lives in one lane, in both languages (#6244).
 *
 * The studio rendered English for an Arabic reader because every heading, tab and status line was a
 * literal in the component. The keys now live in the `s4-ar-studios` lane, and the surface subset
 * the component imports is generated from the `t('...')` calls it makes - so a key that is used but
 * not defined, or defined but not registered for this surface, is invisible until someone reads the
 * screen in Arabic. This reads the files instead: the component, the lane's two catalogs, and the
 * subset module the component registers.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..')
const read = (path: string) => readFileSync(join(root, path), 'utf8')

const studio = read('apps/web/src/components/KnowledgeSpaceStudio.tsx')
const en = read('packages/core/src/i18n/catalogs/lanes/s4-ar-studios.ts')
const ar = read('packages/core/src/i18n/catalogs/lanes/s4-ar-studios.ar.ts')
const subset = read('apps/web/src/ui/lane-catalogs/subsets/src-components--s4-ar-studios.ts')

const used = [...new Set([...studio.matchAll(/t\('(s4m\.knownspace\.\d\d)'/g)].map((m) => m[1]))].sort()

describe('the knowledge-space studio copy', () => {
  it('paints its words through the lane, not as literals', () => {
    // Every heading, tab label, table header and status line goes through the translator. The count
    // is the studio's inventory, not a target: adding a string adds a key.
    expect(used.length).toBeGreaterThan(30)
  })

  it('defines every key it paints, in both catalogs', () => {
    const missing = (catalog: string) => used.filter((k) => !catalog.includes(`'${k}':`))
    expect(missing(en)).toEqual([])
    expect(missing(ar)).toEqual([])
  })

  it('gives every Arabic value Arabic letters', () => {
    const values = [...ar.matchAll(/'s4m\.knownspace\.\d\d':\s*'([^']*)'/g)].map((m) => m[1])
    expect(values.length).toBeGreaterThan(30)
    expect(values.filter((v) => !/[\u0600-\u06FF]/.test(v))).toEqual([])
  })

  it('leaves no English sentence in the component itself', () => {
    const sentences = [...studio.matchAll(/>\s*([A-Z][A-Za-z]+(?: [A-Za-z]+)+[.:!]?)\s*</g)].map(
      (m) => m[1],
    )
    expect(sentences).toEqual([])
  })

  it('registers the surface subset that carries those keys', () => {
    expect(studio).toMatch(/lane-catalogs\/subsets\/src-components--s4-ar-studios/)
    expect(used.filter((k) => !subset.includes(`"${k}"`))).toEqual([])
  })
})
