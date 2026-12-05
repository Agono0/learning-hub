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
 * The derivation is the test's own, so the two cannot disagree: scan every `.ts`/`.tsx` under
 * `apps/web/src` and `apps/web/app` (minus the skips below) for key-shaped string literals
 * (lowercase dotted identifiers), keep the ones a lane or the legacy catalog defines, map them to
 * their lanes through LANE_FILES, drop the eager lanes the shell always loads, sort. A key built at
 * runtime (`t(keyFor(x))`) or one with a camelCase segment is invisible to this scan; a lane whose
 * keys are all invisible can never be derived, and registering it stays the surface's
 * `*-lane-catalogs.ts`'s own business, named in the test's CATALOGS_EXTRAS list.
 *
 * Run with tsx, because the lane data lives in TypeScript sources:
 *
 *   npx tsx scripts/gen-surface-manifests.mjs          # write
 *   npx tsx scripts/gen-surface-manifests.mjs --check  # exit 1 when stale
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import * as prettier from 'prettier'
import { LANE_FILES } from '../packages/core/src/i18n/catalogs/lanes/files.ts'
import { LEGACY_EN } from '../packages/core/src/i18n/catalogs/legacy-en.ts'
import { EAGER_LANE_TAGS } from '../packages/core/src/i18n/catalogs/registry.ts'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const WEB = join(root, 'apps', 'web')
const ROOTS = [join(WEB, 'src'), join(WEB, 'app')]
const SOURCE = /\.(ts|tsx)$/
const MANIFEST = /-lanes\.ts$/
const SKIP = new Set(['node_modules', '.next', 'dist', '.git', 'coverage', '.render-preview'])
const KEY = /^[a-z][A-Za-z0-9]*(\.[A-Za-z0-9][A-Za-z0-9_-]*)+$/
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

const mentionedBySurface = new Map(manifests.map((file) => [dirname(file), new Set()]))
/** Keys a surface asks for through a `t('k')` call, which the gate reads as a use of the key's lane. */
const calledBySurface = new Map(manifests.map((file) => [dirname(file), new Set()]))
const CALLS = [/\bt\(\s*'([^'\\]{1,120})'\s*[,)]/g, /\bt\(\s*"([^"\\]{1,120})"\s*[,)]/g]
for (const file of files) {
  if (MANIFEST.test(file)) continue
  const surface = owner(file)
  if (!surface) continue
  const mentioned = mentionedBySurface.get(surface)
  const text = readFileSync(file, 'utf8')
  for (const pattern of CALLS) {
    for (const match of text.matchAll(pattern)) {
      if (KEY.test(match[1])) calledBySurface.get(surface).add(match[1])
    }
  }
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
  const calledLanes = new Set(
    [...calledBySurface.get(dir)].flatMap((key) => lanesOfKey.get(key) ?? []),
  )
  const derived = [
    ...new Set([...mentionedBySurface.get(dir)].flatMap((key) => lanesOfKey.get(key) ?? [])),
  ]
    .filter(
      (lane) =>
        !EAGER_LANE_TAGS.includes(lane) &&
        // `literalOnlyLanes` relaxes a lane the surface only names as a string. It never strips a
        // lane the manifest already lists or a lane a `t('k')` call in the surface needs: the gate
        // reads those as uses, and the manifest test keeps a listed lane in its own derivation.
        (calledLanes.has(lane) ||
          current.includes(lane) ||
          !(literalOnlyLanes[relative(WEB, dir) || '.'] ?? []).includes(lane)),
    )
    .sort()
  if (current.join('') === derived.join('')) continue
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
