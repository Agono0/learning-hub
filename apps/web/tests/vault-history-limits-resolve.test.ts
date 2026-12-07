import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { comparisonLimits, historyLimits } from '@learning-hub/core/private-vault/versions'

/**
 * A key the panel can paint must not be its own name.
 *
 * The version panel paints the limits with `t(key)` and no fallback, so a key that the English
 * catalog on that route does not carry reaches the reader as `vaultitems.history.limit.dropped`.
 * That shipped: the keys came from functions returning literals, `scripts/gen-surface-catalogs.mjs`
 * does not collect that shape, and the surface's subset was missing all thirteen. The English page
 * broke as well as the Arabic one, because unlike every other gap in this area there is no English
 * source string behind these keys to fall back to.
 *
 * Why this reads the generated subset instead of asking a translator. In a Node test the whole
 * English catalog is importable from disk, so a translator resolves every key whether the subset
 * carries it or not - a test written that way passes against the bug, which I checked. The artifact
 * that decides the shipped page is the subset module, so that is what this asserts: each key is in
 * it, and its value is a sentence rather than the key.
 */
const SUBSET = join(
  dirname(fileURLToPath(import.meta.url)),
  '..',
  'src/ui/lane-catalogs/subsets/src-components--vault-items.ts',
)

/** The subset the panel's own module graph registers, as text. */
const subsetText = readFileSync(SUBSET, 'utf8')

/** The value the subset gives a key, or undefined when it does not carry it. */
function valueInSubset(key: string): string | undefined {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const found = new RegExp(`"${escaped}"\\s*:\\s*"([^"]*)"`).exec(subsetText)
  return found?.[1]
}

describe('vault history limits', () => {
  it('carries every limit sentence in the subset the panel registers, as a sentence', () => {
    const keys = [...historyLimits(), ...comparisonLimits()]
    expect(keys.length).toBe(13)
    const missingOrRaw = keys.filter((key) => {
      const value = valueInSubset(key)
      return value === undefined || value === key
    })
    expect(missingOrRaw).toEqual([])
  })

  it('keeps the subset in the import graph of the panel itself', () => {
    // A subset nothing imports is a subset the route never registers, which is the same failure one
    // step earlier: the keys would be in the artifact and still not on the page.
    const panel = readFileSync(
      join(dirname(fileURLToPath(import.meta.url)), '../src/components/VaultHistoryPanel.tsx'),
      'utf8',
    )
    expect(panel).toContain("import '@/ui/lane-catalogs/subsets/src-components--vault-items'")
  })
})
