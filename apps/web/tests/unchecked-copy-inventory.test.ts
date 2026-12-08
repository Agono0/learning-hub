import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  UNCHECKED_COPY_SOURCES,
  type UncheckedCopyShape,
} from '@/components/diagnostics/unchecked-copy'

/**
 * `/diagnostics/translations` reports coverage from the lane catalogs, and this tree holds copy in
 * two more mechanisms the page does not read (#2587). The page lists them, and this test is what
 * keeps that list true: the same scan the page's claim rests on runs here against the real tree, in
 * both directions, so a file that gains a copy map or loses one cannot leave the page saying
 * something it did not check.
 *
 * The shapes are deliberately narrow - the two an `{ en, ar }` map is written in today. A shape they
 * cannot see is a gap in the inventory, not a claim that the file is covered: the page says which
 * mechanisms it does not read, so a missing shape reads as a blind spot rather than as coverage.
 */

const WEB = join(__dirname, '..')
const ROOTS = [join(WEB, 'src'), join(WEB, 'app')]
const SKIP = new Set([
  'node_modules',
  '.next',
  '.next-route-bytes',
  '.rbx',
  'dist',
  'coverage',
  // Generated per-surface subsets register catalogs rather than holding copy of their own.
  'subsets',
])
const SOURCE = /\.(ts|tsx)$/

function sources(dir: string): string[] {
  let entries: string[]
  try {
    entries = readdirSync(dir)
  } catch {
    return []
  }
  return entries.flatMap((name) => {
    if (SKIP.has(name) || name.startsWith('.')) return []
    const path = join(dir, name)
    return statSync(path).isDirectory() ? sources(path) : SOURCE.test(name) ? [path] : []
  })
}

/** Keep in step with `UncheckedCopyShape` in `unchecked-copy.ts`. */
const SHAPES: { shape: UncheckedCopyShape; matches: (text: string) => boolean }[] = [
  {
    shape: 'en-ar-properties',
    matches: (text) => /^ {2}en: \{$/m.test(text) && /^ {2}ar: \{$/m.test(text),
  },
  {
    shape: 'en-ar-consts',
    // Either case: two of the copy modules spell the pair `const EN` / `const AR`, and a scan that
    // only reads lowercase reports them as absent rather than as unchecked.
    matches: (text) => /^const (?:en|EN)[^=]*= \{$/m.test(text) && /^const (?:ar|AR)[^=]*= \{$/m.test(text),
  },
]

const found = ROOTS.flatMap(sources)
  .map((file) => ({ path: relative(WEB, file).split('\\').join('/'), text: readFileSync(file, 'utf8') }))
  .flatMap(({ path, text }) => {
    const shape = SHAPES.find((candidate) => candidate.matches(text))?.shape
    return shape === undefined ? [] : [{ path, shape }]
  })
  .sort((a, b) => a.path.localeCompare(b.path))

describe('the unchecked copy inventory', () => {
  it('scans a tree it can find copy in', () => {
    expect(ROOTS.every((root) => statSync(root).isDirectory())).toBe(true)
    expect(found.length).toBeGreaterThan(0)
  })

  it('lists every source the scan finds, and nothing it does not', () => {
    // One assertion over the whole list, so a file that moves fails with the path in the diff rather
    // than a count that hides which one changed.
    expect(found).toEqual([...UNCHECKED_COPY_SOURCES].sort((a, b) => a.path.localeCompare(b.path)))
  })

  it('names each source once, with a shape the scan knows', () => {
    const paths = UNCHECKED_COPY_SOURCES.map((source) => source.path)
    expect(new Set(paths).size).toBe(paths.length)
    const known = new Set<string>(SHAPES.map((candidate) => candidate.shape))
    expect(UNCHECKED_COPY_SOURCES.filter((source) => !known.has(source.shape))).toEqual([])
  })
})
