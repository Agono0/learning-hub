/**
 * The lane catalogs are object literals, and a key written twice in one literal is a defect the
 * built object cannot show: by the time the map exists, the duplicate has already collapsed onto
 * the last copy. Main shipped `shell.nav.tags` and `shell.navShort.tags` twice in
 * l3-designer-settings, in both locales, and `tests/i18n-lanes.test.ts` passed on it - it compares
 * Object.keys, which is exactly what the duplicate vanished from. tsc reported it as TS1117 and
 * nothing in this suite did.
 *
 * So this reads the source text instead: one object literal, one key, once. Every key line in the
 * directory has to belong to a literal this scan opened, so a file the scan fails to parse is a
 * failure here rather than a quiet pass.
 */
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const lanesDir = fileURLToPath(new URL('../src/i18n/catalogs/lanes/', import.meta.url))
const KEY_LINE = /^ {2}'([^']+)':/
const BLOCK_OPEN = /=\s*\{$/

describe('per-lane catalog sources', () => {
  it('no key is written twice in one object literal, in either locale', () => {
    const files = readdirSync(lanesDir)
      .filter((name) => name.endsWith('.ts'))
      .sort()
    const dups: string[] = []
    const unparsed: string[] = []
    const scanned = new Set<string>()
    let blocks = 0

    for (const file of files) {
      const lines = readFileSync(join(lanesDir, file), 'utf8').split('\n')
      let open = false
      const seen = new Map<string, number>()
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i]
        const key = KEY_LINE.exec(line)?.[1]
        if (!open) {
          // Every lane map in this directory is one top-level object literal that closes on a `}`
          // in column zero. A file may hold both locales (en and ar side by side), which is why
          // the scan is per block rather than per file.
          if (BLOCK_OPEN.test(line)) {
            open = true
            blocks++
            seen.clear()
          } else if (key !== undefined) {
            unparsed.push(`${file}:${i + 1}`)
          }
          continue
        }
        if (line === '}') {
          open = false
          continue
        }
        if (key === undefined) continue
        scanned.add(key)
        const first = seen.get(key)
        if (first === undefined) seen.set(key, i + 1)
        else dups.push(`${file}: '${key}' is at line ${first} and again at line ${i + 1}`)
      }
    }

    expect(blocks).toBeGreaterThan(0)
    // A scan that parses nothing cannot fail: every key line outside a literal it opened is a hole
    // in the scan, and this is where a hole shows up.
    expect(unparsed).toEqual([])
    expect(scanned.size).toBeGreaterThan(1000)
    expect(dups).toEqual([])
  })
})
