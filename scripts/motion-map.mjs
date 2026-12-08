#!/usr/bin/env node
/**
 * The placement map (§6.2 of docs/motion-blueprint.md) is only true while it matches the router,
 * and hand-patching it is how it drifts: a page added without a row is a surface nobody decided
 * about. This script owns the mechanical half of that table.
 *
 * For every `page.tsx` under apps/web/app it measures what the route's page file actually reaches:
 * the registry surface ids named by a literal `MotionSurface id="…"` or `useSurfaceMotion('…')` in
 * the page and in the local components it imports (two levels deep), and whether the tree still
 * uses the legacy `ClayIn`/`Stagger` foundation. A route with no reachable surface gets the static
 * row the map's own convention uses.
 *
 *   node scripts/motion-map.mjs --write   add the missing rows, drop the stale ones
 *   node scripts/motion-map.mjs --check   exit 1 if the map and the router disagree
 *
 * What it cannot do is choose an archetype for a page that has no surface yet. That is the design
 * decision the row is for, and it stays a person's call.
 */
import { readFileSync, readdirSync, statSync, writeFileSync, existsSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const WEB = join(ROOT, 'apps/web')
const APP = join(WEB, 'app')
const DOC = join(ROOT, 'docs/motion-blueprint.md')

function pages(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name.startsWith('.')) continue
    const path = join(dir, name)
    if (statSync(path).isDirectory()) pages(path, out)
    else if (name === 'page.tsx') out.push(path)
  }
  return out
}

const routeOf = (file) => {
  const rel = relative(APP, file).replace(/(^|\/)page\.tsx$/, '')
  return rel === '' ? '/' : `/${rel}`
}

/**
 * What an extensionless import may resolve to. `.jsx`, `.js` and `.mjs` are here because TypeScript,
 * Next and the bundler all resolve them and this resolver did not: a page whose surface sits in a
 * `.mjs` module read as "no registry surface", the same blindness that darkened three bundling
 * instruments when a lane table became `.mjs` (#4531). Barrels still return null below, so this
 * changes nothing for an import that goes through an `index` file.
 */
const EXTENSIONS = [
  '.tsx',
  '.ts',
  '.jsx',
  '.js',
  '.mjs',
  '/index.tsx',
  '/index.ts',
  '/index.js',
  '/index.mjs',
]

function resolveImport(spec, fromFile) {
  let base
  if (spec.startsWith('@/')) base = join(WEB, 'src', spec.slice(2))
  else if (spec.startsWith('./') || spec.startsWith('../')) base = resolve(dirname(fromFile), spec)
  else return null
  for (const ext of ['', ...EXTENSIONS]) {
    const path = base + ext
    if (!existsSync(path) || !statSync(path).isFile()) continue
    // A barrel re-exports whatever its neighbours declare, so following one would credit a route
    // with every surface in the folder (`@/ui` alone carries the whole HUD family).
    if (/\/index\.tsx?$/.test(path)) return null
    return path
  }
  return null
}

function measure(file, depth, seen, found) {
  if (depth < 0 || seen.has(file)) return
  seen.add(file)
  const src = readFileSync(file, 'utf8')
  for (const match of src.matchAll(/MotionSurface\s+id=(?:"([^"]+)"|'([^']+)')/g))
    found.surfaces.add(match[1] ?? match[2])
  for (const match of src.matchAll(/useSurfaceMotion\(\s*['"]([^'"]+)['"]/g))
    found.surfaces.add(match[1])
  if (/\bClayIn\b|\bStagger\b/.test(src)) found.legacy = true
  for (const match of src.matchAll(/from\s+['"]([^'"]+)['"]/g)) {
    const next = resolveImport(match[1], file)
    if (next) measure(next, depth - 1, seen, found)
  }
}

const archetypeOf = new Map()
{
  const surfaces = readFileSync(join(WEB, 'src/motion/surfaces.ts'), 'utf8')
  for (const match of surfaces.matchAll(/'([a-z][a-z0-9]*(?:\.[a-z0-9-]+)+)':\s*\{([^}]*)\}/g)) {
    const archetype = /archetype:\s*'([a-z-]+)'/.exec(match[2])
    archetypeOf.set(match[1], archetype ? archetype[1] : 'registered')
  }
}

const STILL = 'static: no registry surface in the page or the components it names'

function motionFor(file) {
  const found = { surfaces: new Set(), legacy: false }
  measure(file, 2, new Set(), found)
  const parts = [...found.surfaces]
    .sort()
    .map((id) => `\`${id}\` (${archetypeOf.get(id) ?? 'unregistered'})`)
  if (found.legacy) parts.push('legacy `ClayIn` (unregistered)')
  return parts.length ? parts.join(', ') : STILL
}

const areaOf = (route) => (route === '/' ? 'root' : route.split('/')[1])

const routes = new Map(pages(APP).map((file) => [routeOf(file), file]))

const doc = readFileSync(DOC, 'utf8')
const lines = doc.split('\n')
const rowIndex = new Map()
lines.forEach((line, i) => {
  const match = /^\| `(\/[^`]*)`\s+\|/.exec(line)
  if (match) rowIndex.set(match[1].replace(/\/$/, '') || '/', i)
})

const missing = [...routes.keys()].filter((route) => !rowIndex.has(route)).sort()
const stale = [...rowIndex.keys()].filter((route) => !routes.has(route))

if (missing.length === 0 && stale.length === 0) {
  console.log('motion map: the map matches the router')
  process.exit(0)
}

console.log(
  `motion map: ${missing.length} route(s) with no row, ${stale.length} row(s) with no route`,
)
for (const route of missing) console.log(`  + ${route}`)
for (const route of stale) console.log(`  - ${route}`)

if (!process.argv.includes('--write')) process.exit(1)

// Column widths come from the table's own rows, so an inserted row lines up with the ones a
// person wrote instead of arriving as a ragged line.
const widths = [0, 0, 0]
{
  // Only the section 6.2 table: other tables in the document have cells far wider than these columns.
  const start = lines.findIndex((line) => /^\|\s*Route\s*\|/.test(line))
  for (let i = start; i >= 0 && i < lines.length && lines[i].startsWith('|'); i++) {
    const cells = lines[i].split('|').slice(1, -1)
    cells.forEach((cell, column) => {
      if (column < widths.length) widths[column] = Math.max(widths[column], cell.length)
    })
  }
}
const row = (route, area, motion) => {
  const cells = [` \`${route}\` `, ` ${area} `, ` ${motion} `]
  return `|${cells.map((cell, i) => cell.padEnd(widths[i] ?? cell.length)).join('|')}|`
}

const dropped = new Set(stale.map((route) => rowIndex.get(route)))
const kept = lines.filter((_, i) => !dropped.has(i))

const insertAt = (route) => {
  // Keep the table in route order: after the last row whose route sorts before this one.
  let last = -1
  for (const [existing, index] of rowIndex) {
    if (dropped.has(index)) continue
    if (existing < route) last = Math.max(last, index)
  }
  return last + 1
}

let out = kept.slice()
for (const route of missing) {
  const at = insertAt(route)
  out.splice(at, 0, row(route, areaOf(route), motionFor(routes.get(route))))
  for (const [existing, index] of rowIndex) if (index >= at) rowIndex.set(existing, index + 1)
  rowIndex.set(route, at)
}

writeFileSync(DOC, out.join('\n'))
console.log(`motion map: wrote ${missing.length} row(s), dropped ${stale.length}`)
