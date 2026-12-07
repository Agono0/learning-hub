/**
 * #5669: inline component copy is invisible to every gate. `check-copy-literals` says so in its own
 * header, and the catalog checks only see catalogs. This holds the inventory in
 * `src/components/diagnostics/inline-copy.ts` to the tree in both directions, the way
 * `unchecked-copy-inventory.test.ts` holds the `{ en, ar }` map list.
 *
 * It is a measurement, not a verdict: a match is a string that reads like copy. Whether a person
 * sees it, and whether it should become a catalog key, is a reading of the file.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  INLINE_COPY_SOURCES,
  inlineCopyInSource,
  looksLikeCopy,
} from '../src/components/diagnostics/inline-copy'

const ROOTS = ['app', 'src']

function scan(): { path: string; count: number }[] {
  const found: { path: string; count: number }[] = []
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === 'node_modules' || entry.name === '.next') continue
      const full = join(dir, entry.name)
      if (entry.isDirectory()) walk(full)
      else if (entry.name.endsWith('.tsx') && !entry.name.endsWith('.test.tsx')) {
        const count = inlineCopyInSource(readFileSync(full, 'utf8')).length
        if (count > 0) found.push({ path: relative(join(__dirname, '..'), full), count })
      }
    }
  }
  for (const root of ROOTS) walk(join(__dirname, '..', root))
  return found.sort((a, b) => a.path.localeCompare(b.path))
}

describe('inline copy inventory (#5669)', () => {
  it('matches the tree: no file added, none removed, no count drifted', () => {
    expect(scan()).toEqual([...INLINE_COPY_SOURCES])
  })

  it('counts copy and not code', () => {
    expect(looksLikeCopy('Nothing measured yet. State the two values above.')).toBe(true)
    expect(looksLikeCopy('Flow readiness')).toBe(true)
    // Code, keys, class lists and single words are not sentences.
    expect(looksLikeCopy('l7.sites.publish')).toBe(false)
    expect(looksLikeCopy('flex items-center gap-2')).toBe(false)
    expect(looksLikeCopy('Save')).toBe(false)
    expect(looksLikeCopy('{t("l7.sites.publish")}')).toBe(false)
  })
})
