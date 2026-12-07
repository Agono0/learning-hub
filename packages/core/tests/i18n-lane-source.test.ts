/**
 * The lane catalogs are object literals, and a key written twice is a defect the built object
 * cannot show: by the time the map exists, the duplicate has already collapsed onto the last copy.
 * Main shipped `shell.nav.tags` and `shell.navShort.tags` twice in l3-designer-settings, in both
 * locales, and `tests/i18n-lanes.test.ts` passed on it - it compares Object.keys, which is exactly
 * what the duplicate vanished from. tsc reported it as TS1117 and nothing in this suite did.
 *
 * So this reads the source text instead. Two shapes, because a key can be written twice in two
 * places and only one of them was ever checked:
 *
 * - twice in one object literal, which is what tsc calls TS1117;
 * - twice in two lane files, which no compiler sees at all. The second definition silently wins for
 *   every surface that reads the other lane, and the merged catalog cannot show it either, because
 *   one key is one entry whichever file it came from. `shell.nav.settings-platform-failures` shipped
 *   in both a16-shared-device and l3-designer-settings, and this file passed on it.
 *
 * Every key line in the directory has to belong to a literal this scan opened, so a file the scan
 * fails to parse is a failure here rather than a quiet pass.
 */
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const lanesDir = fileURLToPath(new URL('../src/i18n/catalogs/lanes/', import.meta.url))
const KEY_LINE = /^ {2}'([^']+)':/
const BLOCK_OPEN = /=\s*\{$/
// Which locale a literal holds, read from the line that opens it: `export const en: Record<...> = {`.
// A file is not one locale - a lane may hold both side by side - so the locale belongs to the block.
const BLOCK_LOCALE = /\bconst\s+(en|ar)\b/i

type Block = {
  file: string
  locale: string
  line: number
  keys: Array<{ key: string; line: number }>
}

/**
 * One pass over every `.ts` in the directory, returning each object literal it opened with the key
 * lines inside it. A key line outside a literal is a hole in the scan and comes back in `unparsed`.
 */
function scanLanes(): { blocks: Block[]; unparsed: string[] } {
  const files = readdirSync(lanesDir)
    .filter((name) => name.endsWith('.ts'))
    .sort()
  const blocks: Block[] = []
  const unparsed: string[] = []
  for (const file of files) {
    const lines = readFileSync(join(lanesDir, file), 'utf8').split('\n')
    let block: Block | undefined
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]
      const key = KEY_LINE.exec(line)?.[1]
      if (block === undefined) {
        // Every lane map in this directory is a top-level object literal that closes on a `}` in
        // column zero. A file may hold both locales (en and ar side by side), which is why the scan
        // is per block rather than per file.
        if (BLOCK_OPEN.test(line)) {
          block = {
            file,
            locale: (BLOCK_LOCALE.exec(line)?.[1] ?? 'other').toLowerCase(),
            line: i + 1,
            keys: [],
          }
          blocks.push(block)
        } else if (key !== undefined) {
          unparsed.push(`${file}:${i + 1}`)
        }
        continue
      }
      if (line === '}') {
        block = undefined
        continue
      }
      if (key === undefined) continue
      block.keys.push({ key, line: i + 1 })
    }
  }
  return { blocks, unparsed }
}

describe('per-lane catalog sources', () => {
  it('no key is written twice in one object literal, in either locale', () => {
    const { blocks, unparsed } = scanLanes()
    const dups: string[] = []
    const scanned = new Set<string>()
    for (const block of blocks) {
      const seen = new Map<string, number>()
      for (const { key, line } of block.keys) {
        scanned.add(key)
        const first = seen.get(key)
        if (first === undefined) seen.set(key, line)
        else dups.push(`${block.file}: '${key}' is at line ${first} and again at line ${line}`)
      }
    }

    expect(blocks.length).toBeGreaterThan(0)
    // A scan that parses nothing cannot fail: every key line outside a literal it opened is a hole
    // in the scan, and this is where a hole shows up.
    expect(unparsed).toEqual([])
    expect(scanned.size).toBeGreaterThan(1000)
    expect(dups).toEqual([])
  })

  it('no key is defined in two lane files, in the same locale', () => {
    const { blocks, unparsed } = scanLanes()
    // One map over every literal, keyed by locale and key, so the second file that defines a key is
    // the failure. A literal whose locale cannot be read from its opening line is skipped here: its
    // contents are not catalog keys, and the duplicate check above still covers it.
    const owner = new Map<string, string>()
    const dups: string[] = []
    let compared = 0
    for (const block of blocks) {
      if (block.locale !== 'en' && block.locale !== 'ar') continue
      for (const { key, line } of block.keys) {
        compared++
        const id = `${block.locale}:${key}`
        const first = owner.get(id)
        if (first === undefined) owner.set(id, `${block.file}:${line}`)
        else dups.push(`'${key}' (${block.locale}) in ${block.file}:${line} and ${first}`)
      }
    }

    expect(unparsed).toEqual([])
    // Same floor as the scan above, in this test's own terms: a map built from nothing finds no
    // duplicate, so the count of compared keys is asserted rather than assumed.
    expect(compared).toBeGreaterThan(1000)
    expect(dups).toEqual([])
  })
})
