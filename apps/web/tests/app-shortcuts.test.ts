import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { KEYBOARD_MAP, KNOWN_DUPLICATE_CHORDS, mappedFiles } from '../src/lib/app-shortcuts'

/**
 * The keyboard map is only worth having if it is complete and true. Three checks keep it that way:
 * every file it names exists, every file that listens for keys is named by it, and every chord two
 * handlers answer is declared rather than hidden.
 */
const WEB = join(dirname(fileURLToPath(import.meta.url)), '..')

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === '.next') continue
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p, out)
    else if (p.endsWith('.ts') || p.endsWith('.tsx')) out.push(p)
  }
  return out
}

const rel = (file: string): string => relative(WEB, file).split('\\').join('/')

describe('the keyboard map (16.53)', () => {
  it('names only files that exist', () => {
    const missing = mappedFiles().filter((file) => !existsSync(join(WEB, file)))
    expect(missing).toEqual([])
  })

  it('covers every file that registers a keydown listener', () => {
    const listeners = [...walk(join(WEB, 'src')), ...walk(join(WEB, 'app'))]
      .filter((file) => readFileSync(file, 'utf8').includes("addEventListener('keydown'"))
      .map(rel)
      .sort()
    const unmapped = listeners.filter((file) => !mappedFiles().includes(file))
    expect(unmapped).toEqual([])
  })

  it('declares every chord that two handlers answer', () => {
    const counts = new Map<string, number>()
    for (const entry of KEYBOARD_MAP) {
      if (!entry.chord || entry.scope === 'surface') continue
      counts.set(entry.chord, (counts.get(entry.chord) ?? 0) + 1)
    }
    const duplicated = [...counts.entries()]
      .filter(([, count]) => count > 1)
      .map(([chord]) => chord)
      .sort()
    expect(duplicated).toEqual([...KNOWN_DUPLICATE_CHORDS].sort())
  })

  it('gives every entry an id and at least one owner file', () => {
    const ids = KEYBOARD_MAP.map((entry) => entry.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(KEYBOARD_MAP.filter((entry) => entry.handledIn.length === 0)).toEqual([])
  })
})
