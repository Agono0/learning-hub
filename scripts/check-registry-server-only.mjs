/**
 * The handler registry is server-only, and this keeps it that way.
 *
 * `apps/web/src/hub/handlers-registry.ts` maps every API path to its handler module, and every
 * handler it names touches the database. The client has no business importing it, so it is exempt
 * from the Node-only import rule that covers `apps/web/src/hub/**` (see the exemption in
 * `eslint.config.mjs`). An exemption is a hole unless something closes it, and this is the closer:
 * walk every module that says `use client` and fail if any of them can reach the registry, printing
 * the import path that gets there.
 *
 * Why a script and not a test: the property is about the whole app tree, not one module's behaviour,
 * and the failure message is the thing that helps (the path), which a test assertion cannot carry.
 *
 * Usage:
 *   node scripts/check-registry-server-only.mjs          # exit 1 if a client module reaches it
 *   node scripts/check-registry-server-only.mjs --json   # the same, machine-readable
 *
 * Follows relative and `@/` imports. A `@learning-hub/*` package never imports back into `apps/web`,
 * so crossing that boundary cannot reach the registry.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const WEB = resolve(root, 'apps/web')
const TARGET = resolve(WEB, 'src/hub/handlers-registry.ts')
const EXTS = ['.ts', '.tsx', '.mts', '.js', '.jsx']
const SKIP = new Set(['node_modules', '.next', '.git', 'dist', 'coverage'])

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue
    const path = join(dir, name)
    if (statSync(path).isDirectory()) walk(path, out)
    else if (/\.(ts|tsx)$/.test(name)) out.push(path)
  }
  return out
}

const SPECIFIER =
  /(?:^|\n)\s*(?:import|export)[^'"\n]*from\s*['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]\s*\)|(?:^|\n)\s*import\s*['"]([^'"]+)['"]/g

function resolveSpecifier(from, specifier) {
  let base
  if (specifier.startsWith('.')) base = resolve(dirname(from), specifier)
  else if (specifier.startsWith('@/')) base = resolve(WEB, 'src', specifier.slice(2))
  else return null
  for (const suffix of ['', ...EXTS, ...EXTS.map((e) => `/index${e}`)]) {
    try {
      if (statSync(base + suffix).isFile()) return base + suffix
    } catch {}
  }
  return null
}

const files = walk(WEB)
const sources = new Map()
const clientModules = []
for (const file of files) {
  const text = readFileSync(file, 'utf8')
  sources.set(file, text)
  if (/^\s*['"]use client['"]/m.test(text)) clientModules.push(file)
}

const seen = new Map()
const queue = clientModules.map((file) => [file, [file]])
for (const [file, path] of queue) seen.set(file, path)

for (let i = 0; i < queue.length; i += 1) {
  const [file, path] = queue[i]
  const text = sources.get(file) ?? readFileSync(file, 'utf8')
  sources.set(file, text)
  for (const match of text.matchAll(SPECIFIER)) {
    const specifier = match[1] ?? match[2] ?? match[3]
    if (!specifier) continue
    const resolved = resolveSpecifier(file, specifier)
    if (!resolved || seen.has(resolved)) continue
    const nextPath = [...path, resolved]
    seen.set(resolved, nextPath)
    if (resolved === TARGET) {
      const rendered = nextPath.map((p) => relative(root, p))
      if (process.argv.includes('--json')) {
        console.log(JSON.stringify({ reachable: true, path: rendered }, null, 2))
      } else {
        console.error('The handler registry is reachable from a client module:')
        for (const line of rendered) console.error(`  ${line}`)
        console.error(
          '\nA server-only registry cannot be in the browser graph. Move the import behind a',
        )
        console.error('server boundary, or make the client module import what it needs instead.')
      }
      process.exit(1)
    }
    queue.push([resolved, nextPath])
  }
}

if (process.argv.includes('--json')) {
  console.log(
    JSON.stringify({ reachable: false, clientModules: clientModules.length, reached: seen.size }),
  )
} else {
  console.log(
    `ok: the handler registry is not reachable from any client module (${clientModules.length} client modules, ${seen.size} modules walked)`,
  )
}
