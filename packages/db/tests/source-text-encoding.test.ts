/**
 * No raw NUL byte in a text source file (spec 05.22 KNW-360 regression).
 *
 * `packages/db/src/repos/graph-facts.ts` carried a literal 0x00 inside a template literal where the
 * `\u0000` escape was meant. Git then classed the whole file as binary: `git diff` printed "Binary
 * files differ", so no reviewer could see a change to the node facts every graph filter reads, and
 * text search tools skipped it without a word. The fix escapes the byte; this test keeps a raw one
 * from landing again. Binary files keep their NULs, so only text extensions are read.
 */
import { readFileSync, readdirSync } from 'node:fs'
import { extname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'

const ROOT = fileURLToPath(new URL('../../..', import.meta.url))

const TEXT_EXTENSIONS = new Set([
  '.ts',
  '.tsx',
  '.js',
  '.jsx',
  '.mjs',
  '.cjs',
  '.json',
  '.md',
  '.css',
  '.scss',
  '.sql',
  '.yml',
  '.yaml',
  '.html',
  '.py',
  '.sh',
  '.toml',
])

/** Generated trees, dependencies and build output: never read. */
const SKIP_DIRS = new Set([
  'node_modules',
  '.git',
  '.next',
  '.turbo',
  '.claude',
  'dist',
  'build',
  'coverage',
  'target',
  'gen',
  '__pycache__',
])

function walk(dir: string, out: string[]): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue
      walk(join(dir, entry.name), out)
    } else if (entry.isFile() && TEXT_EXTENSIONS.has(extname(entry.name))) {
      out.push(join(dir, entry.name))
    }
  }
}

/** `path:line` for every text file holding a raw NUL byte. */
function rawNulOffenders(): string[] {
  const files: string[] = []
  walk(ROOT, files)
  const offenders: string[] = []
  for (const file of files) {
    const bytes = readFileSync(file)
    if (!bytes.includes(0)) continue
    const line = bytes.subarray(0, bytes.indexOf(0)).toString('utf8').split('\n').length
    offenders.push(`${relative(ROOT, file)}:${line}`)
  }
  return offenders
}

it('no text source file holds a raw NUL byte, so git diffs it as text', () => {
  expect(rawNulOffenders()).toEqual([])
})
