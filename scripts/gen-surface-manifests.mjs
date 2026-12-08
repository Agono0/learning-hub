#!/usr/bin/env node
/**
 * Derives every surface lane manifest (`apps/web/** /*-lanes.ts`) from the surface's own files and
 * rewrites the exported array, so the manifest is regenerated from what the files render instead of
 * drifting from it by hand.
 *
 * Why: a manifest is a list of the catalog lanes a surface's files mention. Files change and the
 * hand-written list does not, and the drift used to be found one red test at a time
 * (apps/web/tests/surface-lane-manifests.test.ts, "is derived from its files"). This script is the
 * write half of that assertion; the test stays the gate.
 *
 * Scan source literals, map known keys to lanes, and drop the eager lanes the shell loads.
 * A current literal t() call takes priority over historical literal-only lane exclusions.
 * The gate shares that call scanner. Dynamic keys remain outside this text scan.
 *
 * It runs under plain node as well as under tsx. The lane data lives in TypeScript sources, and
 * those modules import their siblings without an extension, which node's resolver refuses; the
 * script registers the hook in `scripts/lib/ts-extensionless.mjs` and imports the catalogs
 * dynamically, because a static import is resolved before the hook could be installed (#5973,
 * the same shape gen-surface-catalogs.mjs uses). Before this, plain node died in the resolver
 * with a raw `ERR_MODULE_NOT_FOUND` stack, which reached land-ready as a failure it could not
 * attribute to anything (#6450's family: a gate that cannot start looks like coverage).
 *
 *   node scripts/gen-surface-manifests.mjs --check      # exit 1 when stale
 *   npx tsx scripts/gen-surface-manifests.mjs --check   # the same verdict, through tsx
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import * as prettier from 'prettier'
// Installed before the catalogs are imported: the hook retries an extensionless sibling with `.ts`.
import './lib/ts-extensionless.mjs'
import {
  SURFACE_KEY as KEY,
  calledSurfaceKeys,
  deriveSurfaceLanes,
} from './lib/surface-lane-keys.mjs'
import { resolveSurfaceRegistrations } from './lib/surface-lane-registrations.mjs'

const COMMAND = 'check:surface-manifests'

/**
 * A catalog module, imported after the hook above is installed.
 *
 * A resolution failure here means the gate could not start, which is not a verdict on the tree.
 * Say what could not be resolved, name the command that runs it, and exit 2 - the repo's code for
 * "the check could not run" - instead of letting a resolver stack reach land-ready as an
 * unattributable failure.
 */
async function loadCatalog(specifier) {
  try {
    return await import(specifier)
  } catch (error) {
    const code = error?.code
    const unresolvable = [
      'ERR_MODULE_NOT_FOUND',
      'ERR_UNSUPPORTED_DIR_IMPORT',
      'ERR_UNKNOWN_FILE_EXTENSION',
    ]
    if (!unresolvable.includes(code)) throw error
    console.error(`${COMMAND}: could not start - ${error.message}`)
    console.error(`  run it through tsx:  npm run ${COMMAND}`)
    process.exit(2)
  }
}

const { LANE_FILES } = await loadCatalog('../packages/core/src/i18n/catalogs/lanes/files.ts')
const { LEGACY_EN } = await loadCatalog('../packages/core/src/i18n/catalogs/legacy-en.ts')
const { EAGER_LANE_TAGS } = await loadCatalog('../packages/core/src/i18n/catalogs/registry.ts')

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const WEB = join(root, 'apps', 'web')
const ROOTS = [join(WEB, 'src'), join(WEB, 'app')]
const SOURCE = /\.(ts|tsx)$/
const MANIFEST = /-lanes\.ts$/
const SKIP = new Set([
  'node_modules',
  '.next',
  'dist',
  '.git',
  'coverage',
  '.render-preview',
  // The generated per-surface subsets live under `src/ui/lane-catalogs/subsets` and register catalogs
  // rather than paint keys. Scanning them credits every lane in the repo to `src/ui`.
  'subsets',
])
const LITERALS = [/'([^'\\\n]{1,120})'/g, /"([^"\\\n]{1,120})"/g]
const check = process.argv.includes('--check')

function sources(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (SKIP.has(entry.name)) return []
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return sources(path)
    return SOURCE.test(entry.name) ? [path] : []
  })
}

const files = ROOTS.flatMap((root) => sources(root))
const manifests = files.filter((file) => MANIFEST.test(file))
const manifestDirs = new Set(manifests.map((file) => dirname(file)))

/** The nearest manifest directory at or above a file, so a nested manifest owns its subtree. */
function owner(file) {
  for (let dir = dirname(file); ; dir = dirname(dir)) {
    if (manifestDirs.has(dir)) return dir
    if (dir === dirname(dir) || dir === WEB) return undefined
  }
}

const lanesOfKey = new Map()
for (const [lane, maps] of Object.entries(LANE_FILES)) {
  for (const key of Object.keys(maps.en)) {
    lanesOfKey.set(key, [...(lanesOfKey.get(key) ?? []), lane])
  }
}
const legacy = new Set(Object.keys(LEGACY_EN))
/**
 * Lanes a surface mentions only as a literal string, never through `t()` in a file it owns
 * (`literalOnlyLanes` in scripts/surface-lane-baseline.json, which the manifest test also reads).
 * The derivation counts literal mentions, so without this a route-title map or a `what` argument
 * would make the manifest name a lane the surface never paints.
 */
const literalOnlyLanes = JSON.parse(
  readFileSync(join(root, 'scripts', 'surface-lane-baseline.json'), 'utf8'),
).literalOnlyLanes
const registrationRoots = new Map(
  [...manifestDirs].map((dir) => [
    dir,
    files.filter((file) => owner(file) === dir && !MANIFEST.test(file)),
  ]),
)
const registrationCoverage = resolveSurfaceRegistrations({
  surfaces: registrationRoots,
  readFile: (file) => readFileSync(file, 'utf8'),
  isFile: existsSync,
  aliases: [join(WEB, 'src')],
})
for (const [dir, result] of registrationCoverage) {
  console.log(`registration coverage ${relative(WEB, dir)}: ${result.lanes.size} reachable lane(s)`)
  for (const fallback of result.fallbacks)
    console.log(`FALLBACK ${relative(WEB, dir)}: ${fallback}`)
}

const calledBySurface = new Map(manifests.map((file) => [dirname(file), new Set()]))
const mentionedBySurface = new Map(manifests.map((file) => [dirname(file), new Set()]))
for (const file of files) {
  if (MANIFEST.test(file)) continue
  const surface = owner(file)
  if (!surface) continue
  const mentioned = mentionedBySurface.get(surface)
  const text = readFileSync(file, 'utf8')
  for (const key of calledSurfaceKeys(text)) calledBySurface.get(surface).add(key)
  for (const pattern of LITERALS) {
    for (const match of text.matchAll(pattern)) {
      const key = match[1]
      if (KEY.test(key) && (lanesOfKey.has(key) || legacy.has(key))) mentioned.add(key)
    }
  }
}

let stale = 0
let written = 0
for (const file of manifests.sort()) {
  const dir = dirname(file)
  const text = readFileSync(file, 'utf8')
  const declaration = /export\s+const\s+(\w+)\s*(?::[^=]+)?=\s*\[[^\]]*\]\s*(as const)?/.exec(text)
  if (!declaration) throw new Error(`${file}: no exported lane array`)
  const current = [...declaration[0].matchAll(/['"]([^'"]+)['"]/g)].map((m) => m[1])
  const derived = deriveSurfaceLanes(
    mentionedBySurface.get(dir),
    calledBySurface.get(dir),
    lanesOfKey,
    EAGER_LANE_TAGS,
    literalOnlyLanes[relative(WEB, dir) || '.'] ?? [],
    current,
  )
  if (JSON.stringify(current) === JSON.stringify(derived)) continue
  stale++
  if (check) {
    console.log(
      `${file.slice(root.length + 1)}: [${current.join(', ')}] -> [${derived.join(', ')}]`,
    )
    continue
  }
  const array = derived.length ? `[\n${derived.map((lane) => `  '${lane}',\n`).join('')}]` : `[]`
  const next = text.replace(/(export\s+const\s+\w+\s*(?::[^=]+)?=\s*)\[[^\]]*\]/, `$1${array}`)
  // `prettier.format` does not load the repo's config on its own, so without this the script
  // rewrites every manifest in double quotes and semicolons: a diff on every line of every file.
  const config = await prettier.resolveConfig(file)
  const formatted = await prettier.format(next, { ...config, filepath: file })
  writeFileSync(file, formatted)
  written++
  console.log(`${file.slice(root.length + 1)}: ${current.length} -> ${derived.length} lanes`)
}
if (check) {
  if (stale > 0) {
    console.error(`${stale} surface manifest(s) are stale; run scripts/gen-surface-manifests.mjs`)
    process.exit(1)
  }
  console.log('every surface manifest is current')
} else {
  console.log(
    `rewrote ${written} surface manifest(s); ${manifests.length - written} already current`,
  )
}
