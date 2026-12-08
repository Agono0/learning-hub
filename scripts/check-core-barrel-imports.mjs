#!/usr/bin/env node
/**
 * The core barrel cannot come back: no file under apps/web may import `@learning-hub/core` by its
 * bare name.
 *
 * Why this exists: `packages/core/src/index.ts` is 73 `export * as` namespace lines, and no bundler
 * can tree-shake a namespace object. Any route whose graph reaches one bare import pays for all 73
 * modules, so the cost of one reintroduced import is paid by every route that file serves. #5099
 * repointed all 39 importers at once because the bytes only move when the last one goes; this gate
 * is what keeps the 40th from arriving quietly in a later diff.
 *
 * What it counts as an import: a static `from '@learning-hub/core'`, a side-effect `import
 * '@learning-hub/core'`, and a dynamic `import('@learning-hub/core')`. A subpath
 * (`@learning-hub/core/exam-dates`) is the thing this gate wants instead, so it is not a finding.
 *
 * What it does not see: a re-export that names the barrel through a variable, or a package outside
 * apps/web. Both are out of scope on purpose - the app is where the measured cost is.
 *
 * Usage:
 *   node scripts/check-core-barrel-imports.mjs [--quiet]
 *
 * Exit 1 when a file imports the barrel by name, exit 2 when the check itself cannot run.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { requireScanned } from './lib/require-scanned.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
export const REPO = resolve(HERE, '..')
export const APP_ROOT = join(REPO, 'apps/web')
export const BARREL = '@learning-hub/core'
const SOURCE = /\.(ts|tsx|mjs|js)$/
const SKIP_DIRS = new Set(['node_modules', '.next', 'dist', 'tests', 'test-results', '.artifacts'])

/** Every source file under apps/web, minus the directories that hold no shipped code. */
export function appFiles(root = APP_ROOT) {
  const out = []
  const walk = (dir) => {
    let entries
    try {
      entries = readdirSync(dir, { withFileTypes: true })
    } catch {
      return
    }
    for (const entry of entries) {
      if (entry.isDirectory()) {
        if (SKIP_DIRS.has(entry.name)) continue
        walk(join(dir, entry.name))
        continue
      }
      if (!SOURCE.test(entry.name)) continue
      const path = join(dir, entry.name)
      if (statSync(path).isFile()) out.push(path)
    }
  }
  walk(root)
  return out.sort()
}

/**
 * The lines of one file that import the barrel by name. Exported so the test can plant a file
 * instead of describing one.
 */
export function barrelImports(source) {
  const hits = []
  const lines = source.split('\n')
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i]
    if (/^\s*(\*|\/\/)/.test(line)) continue
    const bare =
      new RegExp(`from\\s+['"]${BARREL.replace('/', '\\/')}['"]`).test(line) ||
      new RegExp(`^\\s*import\\s+['"]${BARREL.replace('/', '\\/')}['"]`).test(line) ||
      new RegExp(`import\\(\\s*['"]${BARREL.replace('/', '\\/')}['"]\\s*\\)`).test(line)
    if (bare) hits.push({ line: i + 1, text: line.trim() })
  }
  return hits
}

export function findings(root = APP_ROOT) {
  const out = []
  for (const path of appFiles(root)) {
    const hits = barrelImports(readFileSync(path, 'utf8'))
    for (const hit of hits) out.push({ file: relative(REPO, path), ...hit })
  }
  return out
}

function main(argv) {
  const quiet = argv.includes('--quiet')
  let found
  try {
    found = findings()
  } catch (error) {
    console.error(`check-core-barrel-imports: could not read apps/web: ${error.message}`)
    process.exit(2)
  }
  // No app file read is not the same as no app file importing the barrel.
  requireScanned({ label: 'check-core-barrel-imports', roots: ['apps/web'], found: appFiles().length })
  if (found.length === 0) {
    if (!quiet) console.log('check-core-barrel-imports: no app file imports the core barrel')
    process.exit(0)
  }
  console.error(
    `check-core-barrel-imports: ${found.length} import(s) of ${BARREL} by bare name. ` +
      'Import the subpath the symbol lives on instead:',
  )
  for (const hit of found) console.error(`  ${hit.file}:${hit.line}  ${hit.text}`)
  process.exit(1)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2))
}
