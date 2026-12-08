// Lets plain `node --import ./scripts/lib/workspace-packages.mjs <script>` resolve the repo's own
// workspace packages from a checkout with no `node_modules`. A landing box has none, so a gate that
// imports `@learning-hub/core` used to die before its own code ran: `Cannot find package
// '@learning-hub/core' imported from apps/web/src/lib/form-strings.ts`.
//
// The mapping is read from each package's own `package.json`, not written here: `name` and the `main`
// entry are the two facts the resolver needs, and a hand-written map goes stale the moment a package
// is renamed or added.
//
// **Return the URL and no `format`.** A resolve hook that short-circuits with `format: 'module'` tells
// node the target is plain JavaScript, so type stripping is skipped and the first `.ts` file dies on
// its own syntax: `export const NUMERAL_PREFERENCES = ['auto', 'latn', 'arab'] as const` ->
// `SyntaxError: Unexpected identifier 'as'`. With the URL alone, node strips by extension.
import { register } from 'node:module'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'

/** Every workspace package: name -> absolute source entry, read from `packages/<name>/package.json`. */
export function workspacePackages(root = process.cwd()) {
  const map = {}
  const dir = join(root, 'packages')
  if (!existsSync(dir)) return map
  for (const entry of readdirSync(dir)) {
    const manifest = join(dir, entry, 'package.json')
    if (!existsSync(manifest)) continue
    let parsed
    try {
      parsed = JSON.parse(readFileSync(manifest, 'utf8'))
    } catch {
      continue
    }
    const name = parsed?.name
    if (!name) continue
    const main = String(parsed?.main ?? './src/index.ts')
    const source = join(dir, entry, main.replace(/^\.\//, ''))
    // A subpath import lands beside the entry point, not at the package root: `@learning-hub/core/i18n`
    // is `packages/core/src/i18n.ts`, because the entry point is `packages/core/src/index.ts`.
    map[name] = { source, dir: dirname(source) }
  }
  return map
}

const PACKAGES = workspacePackages()

register(
  'data:text/javascript,' +
    encodeURIComponent(`
const PACKAGES = ${JSON.stringify(
      Object.fromEntries(
        Object.entries(PACKAGES).map(([name, p]) => [
          name,
          { source: pathToFileURL(p.source).href, dir: pathToFileURL(p.dir).href + '/' },
        ]),
      ),
    )}
export async function resolve(specifier, context, next) {
  const name = Object.keys(PACKAGES).find(
    (candidate) => specifier === candidate || specifier.startsWith(candidate + '/'),
  )
  if (name) {
    const pkg = PACKAGES[name]
    if (specifier === name) return { url: pkg.source, shortCircuit: true }
    const sub = specifier.slice(name.length + 1)
    return { url: new URL(sub + '.ts', pkg.dir).href, shortCircuit: true }
  }
  return next(specifier, context)
}`),
  import.meta.url,
)
