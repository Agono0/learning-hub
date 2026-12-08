#!/usr/bin/env node
/**
 * The server app cannot go back to a package barrel: no file under apps/server/src may import
 * `@learning-hub/db` or `@learning-hub/core` by its bare name.
 *
 * Why this exists, measured on a 1993 MB / 1 CPU box with the native compiler (7.0.2) and the
 * config `scripts/typecheck-closure.mjs` builds. A program rooted at one route file imported the db
 * barrel and resolved 3,008 files; the compiler was killed for memory at 1,761 MB, so the whole
 * `apps/server/src/routes` layer had never been typechecked - not once, on any commit. With the
 * imports repointed at the modules that declare the names, the same file resolves 1,195 files and
 * completes in 8 s at 1,102 MB with no errors. `docs/BUILD-MEMORY-CEILING.md` carries the numbers.
 *
 * The cost is the barrel, not the file. `packages/db/src/index.ts` re-exports every service, repo
 * and table, and `packages/core/src/index.ts` re-exports 73 namespaces, so one bare import buys the
 * whole surface and the program dies before it can report a single type error. A subpath
 * (`@learning-hub/db/client`, `@learning-hub/core/streaks`) is what this gate asks for instead;
 * `scripts/codemod-route-barrels.mjs` is the tool that rewrites a bare import into one, and it
 * already knows which module declares each name.
 *
 * What it counts as an import: a static `from '...'`, a side-effect `import '...'`, a dynamic
 * `import('...')`, and a re-export `export ... from '...'`. A comment line that names a barrel in
 * prose is not a finding - `packages/core/src/node/ai-settings.ts` explains in a comment why it once
 * imported the db barrel, and a gate that fired on that sentence would be turned off within a day.
 *
 * What it does not see: a specifier built at run time from a variable, and a barrel imported by a
 * package outside apps/server. Both are out of scope on purpose - the server app is where the
 * measured cost is.
 *
 * Usage:
 *   node scripts/check-server-barrel-imports.mjs [--quiet]
 *
 * Exit 1 when a file imports a barrel by name, exit 2 when the check itself cannot run.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { requireScanned } from './lib/require-scanned.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
export const REPO = resolve(HERE, '..')
export const SERVER_ROOT = join(REPO, 'apps/server/src')
export const BARRELS = ['@learning-hub/db', '@learning-hub/core']
const SOURCE = /\.(ts|tsx|mts|cts|mjs|js)$/
const SKIP_DIRS = new Set(['node_modules', 'dist', 'build', '.next', '.turbo'])

/** Every source file under the server app, minus the directories that hold no shipped code. */
export function serverFiles(root = SERVER_ROOT) {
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

/** The line, and which barrel it names, for every bare-barrel import in one file. */
export function barrelImports(source) {
  const hits = []
  const lines = source.split('\n')
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i]
    // A comment line is prose about the barrel, not an import of it.
    if (/^\s*(\*|\/\/|\/\*)/.test(line)) continue
    for (const barrel of BARRELS) {
      const spec = barrel.replace('/', '\\/')
      const forms = [
        new RegExp(`\\bfrom\\s+['"]${spec}['"]`),
        new RegExp(`\\bimport\\s+['"]${spec}['"]`),
        new RegExp(`\\bimport\\(\\s*['"]${spec}['"]\\s*\\)`),
      ]
      if (forms.some((form) => form.test(line))) {
        hits.push({ line: i + 1, barrel, text: line.trim() })
        break
      }
    }
  }
  return hits
}

export function findings(root = SERVER_ROOT) {
  const out = []
  for (const path of serverFiles(root)) {
    for (const hit of barrelImports(readFileSync(path, 'utf8')))
      out.push({ file: relative(REPO, path), ...hit })
  }
  return out
}

function main(argv) {
  const quiet = argv.includes('--quiet')
  let found
  try {
    found = findings()
  } catch (error) {
    console.error(`check-server-barrel-imports: could not read apps/server/src: ${error.message}`)
    process.exit(2)
  }
  // No server file read is not the same as no server file importing a package barrel.
  requireScanned({ label: 'check-server-barrel-imports', roots: ['apps/server/src'], found: serverFiles().length })
  if (found.length === 0) {
    if (!quiet)
      console.log(
        `check-server-barrel-imports: no server file imports a package barrel (${serverFiles().length} file(s) read)`,
      )
    process.exit(0)
  }
  const names = [...new Set(found.map((hit) => hit.barrel))].join(', ')
  console.error(
    `check-server-barrel-imports: ${found.length} import(s) of ${names} by bare name. ` +
      'Import the subpath the symbol lives on instead:',
  )
  for (const hit of found) console.error(`  ${hit.file}:${hit.line}  ${hit.text}`)
  console.error(
    'node scripts/codemod-route-barrels.mjs --scope apps/server/src --write rewrites these to the ' +
      'module that declares each name.',
  )
  process.exit(1)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2))
}
