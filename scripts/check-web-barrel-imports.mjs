#!/usr/bin/env node
/**
 * The web API layer cannot go back to a package barrel: no file under apps/web/app/api or
 * apps/web/src/server may import `@learning-hub/db`, `@learning-hub/core` or
 * `@learning-hub/ai-adapters` by its bare name.
 *
 * Why this exists, measured on a 1,993 MB / 1 CPU box with the native compiler (7.0.2) and the
 * config `scripts/typecheck-closure.mjs` builds. Every one of the 1,093 route handlers under
 * `apps/web/app/api` is a shim that re-exports from `@/server/handlers`, and not one of them names a
 * package barrel - the handler layer went onto core subpaths in #5099 and
 * `check-core-barrel-imports.mjs` keeps it there. What the route closures *did* still pay came from
 * barrels one layer down, reached from inside the packages: five inline type references to
 * `@learning-hub/core/databases/index` in one db schema file put the whole 503-module databases
 * domain in front of every route, and one `import type ... from '@learning-hub/db'` in a client
 * component put the whole db type graph in front of the app's two largest pages (2,702 and 2,704
 * modules, both 769 after the repoint). `docs/BUILD-MEMORY-CEILING.md` carries the numbers.
 *
 * The cost is the barrel, not the file: a barrel re-exports its package's whole surface, and no
 * bundler and no type checker can skip a re-export it has not read. A subpath
 * (`@learning-hub/db/client`, `@learning-hub/core/streaks`) is what this gate asks for instead;
 * `scripts/codemod-route-barrels.mjs` rewrites a bare import into one and already knows which
 * module declares each name.
 *
 * What it counts as an import: a static `from '...'`, a side-effect `import '...'`, a dynamic
 * `import('...')`, an inline `import('...').Type` in a type position, and a re-export
 * `export ... from '...'`. The inline form is included because it is the shape that cost the most
 * modules in this repo and it is invisible to a scan that only looks at import statements.
 *
 * What it does not see: a specifier built at run time from a variable, a barrel imported through a
 * relative path into another package, and a barrel imported outside the two roots. All three are out
 * of scope on purpose - the web API layer is where the measured cost is.
 *
 * A comment line that names a barrel in prose is not a finding. `packages/core/src/node/ai-settings.ts`
 * explains in a comment why it once imported the db barrel, and a gate that fired on that sentence
 * would be turned off within a day. That is also why the closure scanners that read raw text
 * over-count: they count comment prose as an edge.
 *
 * Usage:
 *   node scripts/check-web-barrel-imports.mjs [--quiet]
 *
 * Exit 1 when a file imports a barrel by name, exit 2 when the check itself cannot run.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
export const REPO = resolve(HERE, '..')
export const WEB_ROOTS = [join(REPO, 'apps/web/app/api'), join(REPO, 'apps/web/src/server')]
export const BARRELS = ['@learning-hub/db', '@learning-hub/core', '@learning-hub/ai-adapters']
const SOURCE = /\.(ts|tsx|mts|cts|mjs|js)$/
const SKIP_DIRS = new Set(['node_modules', 'dist', 'build', '.next', '.turbo'])

/** Every source file under one root, minus the directories that hold no shipped code. */
export function webFiles(root = WEB_ROOTS[0]) {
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

export function findings(roots = WEB_ROOTS) {
  const out = []
  for (const root of roots) {
    for (const path of webFiles(root)) {
      for (const hit of barrelImports(readFileSync(path, 'utf8')))
        out.push({ file: relative(REPO, path), ...hit })
    }
  }
  return out
}

function main(argv) {
  const quiet = argv.includes('--quiet')
  let found
  let read
  try {
    found = findings()
    read = WEB_ROOTS.reduce((n, root) => n + webFiles(root).length, 0)
  } catch (error) {
    console.error(`check-web-barrel-imports: could not read the web API layer: ${error.message}`)
    process.exit(2)
  }
  if (found.length === 0) {
    if (!quiet)
      console.log(
        `check-web-barrel-imports: no web API file imports a package barrel (${read} file(s) read)`,
      )
    process.exit(0)
  }
  const names = [...new Set(found.map((hit) => hit.barrel))].join(', ')
  console.error(
    `check-web-barrel-imports: ${found.length} import(s) of ${names} by bare name. ` +
      'Import the subpath the symbol lives on instead:',
  )
  for (const hit of found) console.error(`  ${hit.file}:${hit.line}  ${hit.text}`)
  console.error(
    'node scripts/codemod-route-barrels.mjs --scope apps/web/app/api,apps/web/src/server --write ' +
      'rewrites these to the module that declares each name.',
  )
  process.exit(1)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2))
}
