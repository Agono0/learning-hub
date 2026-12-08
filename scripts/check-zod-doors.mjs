#!/usr/bin/env node
/**
 * check-zod-doors.mjs — which core modules in each route's graph import zod, and how many.
 *
 * Why this exists. `check-route-bytes.mjs` says a route carries zod's ~446 KB, but not
 * through which module it gets there. Removing one import from one module moves that
 * number by nothing unless it was the route's last door, so the work needs the door count,
 * not the byte total. This prints both: per route, the count and the modules.
 *
 * Measured shape (2026-12-06, 287 routes). On main: 6 routes at 0 doors, 121 at 20,
 * 70 at 145 - zod is reachable almost everywhere. On the branch carrying the schema
 * extraction (#3910): 25 routes at 0, 13 at 1-4, and a cliff at exactly 5, where 146
 * routes share the same five modules (blocks/specs, practice/grade, practice/schema,
 * blocks/text-schema.schema, permissions.schema). Those five validate at runtime on the
 * paths that import them, so closing them is an API change, not a codemod - which is why
 * the tail of this report goes flat. One of the five, blocks/text-schema.schema, was deleted
 * afterwards (it had no production reader); the measurement above is left as it was taken.
 *
 * It is a diagnostic, not a budget. It never fails a build and is not wired into CI; the
 * ratchet stays `check-route-bytes.mjs --strict`.
 *
 *   node scripts/check-zod-doors.mjs                 # every page route, door count + modules
 *   node scripts/check-zod-doors.mjs --top 10        # the ten routes with the fewest doors
 *   node scripts/check-zod-doors.mjs --json          # machine-readable
 *   node scripts/check-zod-doors.mjs --entry apps/web/app/settings/page.tsx
 *
 * Door = a module under packages/core/src or packages/db/src whose own imports include
 * zod. Reachability is esbuild's static graph for that page entry, the same upper bound
 * check-route-bytes measures, so a dynamic import below the entry does not count as a door.
 */
import { mkdtempSync, readdirSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, relative } from 'node:path'
import { build } from 'esbuild'
import { bundleOptions } from './check-route-bytes.mjs'

const WEB = join(process.cwd(), 'apps/web')
const APP = join(WEB, 'app')
const args = process.argv.slice(2)
const json = args.includes('--json')
const topIdx = args.indexOf('--top')
const top = topIdx >= 0 ? Number(args[topIdx + 1]) : null
const entryIdx = args.indexOf('--entry')
const onlyEntry = entryIdx >= 0 ? args[entryIdx + 1] : null

function pageEntries(dir) {
  const out = []
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) out.push(...pageEntries(p))
    else if (name === 'page.tsx') out.push(p)
  }
  return out
}

const entries = onlyEntry ? [onlyEntry] : pageEntries(APP).sort()
const outdir = mkdtempSync(join(tmpdir(), 'zod-doors-'))
let result
try {
  result = await build({ ...bundleOptions(entries, outdir), metafile: true, write: false })
} finally {
  rmSync(outdir, { recursive: true, force: true })
}

const inputs = result.metafile.inputs
const zodImporters = new Set()
for (const [file, info] of Object.entries(inputs)) {
  if (!file.includes('packages/core/src') && !file.includes('packages/db/src')) continue
  if ((info.imports ?? []).some((i) => i.original === 'zod' || i.path === 'zod'))
    zodImporters.add(file)
}

const rows = []
for (const entry of entries) {
  const key = relative(WEB, entry)
  if (!inputs[key]) continue
  const seen = new Set([key])
  const queue = [key]
  const doors = new Set()
  while (queue.length) {
    const cur = queue.shift()
    if (zodImporters.has(cur)) doors.add(cur.replace(/^\.\.\/\.\.\//, ''))
    for (const imp of inputs[cur].imports ?? []) {
      if (!imp.path || !inputs[imp.path] || seen.has(imp.path)) continue
      seen.add(imp.path)
      queue.push(imp.path)
    }
  }
  rows.push({
    route: key.replace(/\/page\.tsx$/, '') || '/',
    doors: doors.size,
    modules: [...doors].sort(),
  })
}

rows.sort((a, b) => a.doors - b.doors || a.route.localeCompare(b.route))
const shown = top ? rows.slice(0, top) : rows

if (json) {
  console.log(JSON.stringify({ routes: rows.length, rows: shown }, null, 2))
} else {
  const hist = new Map()
  for (const r of rows) hist.set(r.doors, (hist.get(r.doors) ?? 0) + 1)
  console.log(`${rows.length} routes · ${zodImporters.size} core modules import zod`)
  console.log(
    'doors: ' +
      [...hist]
        .sort((a, b) => a[0] - b[0])
        .map(([d, n]) => `${d}:${n}`)
        .join('  '),
  )
  console.log('')
  for (const r of shown) {
    console.log(`${String(r.doors).padStart(3)}  ${r.route}`)
    if (r.doors <= 6) for (const m of r.modules) console.log(`       ${m}`)
  }
}
