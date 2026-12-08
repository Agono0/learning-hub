#!/usr/bin/env node
/**
 * @file check-api-flows.mjs
 * @description Flow-connectivity check (audit backlog B4): every `/api/...`
 * path the web UI calls must resolve to a real Next route file under
 * `apps/web/app/api`. Template segments (`${id}`) match dynamic folders
 * (`[id]`, `[...slug]`). Exits non-zero and lists each dangling call.
 *
 * What it cannot read: a call assembled by concatenation. The extractor takes one quoted string
 * literal, so `'/api/share/' + encodeURIComponent(token)` is recorded as `/api/share/`, which has no
 * segment to match against the `[token]` folder and is reported as dangling although the route
 * exists and answers. That case is in apps/web/src/components/pages/ShareReader.tsx. Write such a
 * call as a template literal (`\`/api/share/${encodeURIComponent(token)}\``) and it reads it; a
 * scanner that parses concatenation is a larger job than this check is worth tonight, so the
 * limitation is stated here instead of being left to look like a finding.
 *
 * The count of unreadable constructions is recorded in `api-flows-unreadable-baseline.json` and
 * ratcheted: the check fails when the count grows past the recorded number, so a new call the
 * parser cannot read costs something the first time it is added. The backlog that exists is named
 * in the file rather than hidden behind the exit code. `--write-baseline` records today's count,
 * which is only the right move when the number went down or a PR says why it went up.
 *
 * Usage: node scripts/check-api-flows.mjs [--root <repo root>] [--write-baseline] [--list-unreadable]
 */
import { readdirSync, readFileSync, statSync, existsSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { missingBaselinePaths } from './lib/baseline-paths.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
export const UNREADABLE_BASELINE = join(HERE, 'api-flows-unreadable-baseline.json')

const SOURCE_EXT = /\.(ts|tsx|mts|js|jsx|mjs)$/
const SKIP_DIR = new Set(['node_modules', '.next', '.next-tauri', 'dist', 'out', 'tests', '.git'])
// Calls through the shared helpers or raw fetch, with a string/template literal.
const CALL_RE =
  /(?:api(?:Get|Send|Post|Put|Patch|Delete)|fetch)\s*(?:<[^>(]*>)?\s*\(\s*(['"`])(\/api\/[^'"`]*)\1/g

function walk(dir, visit) {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIR.has(name)) continue
    const full = join(dir, name)
    const st = statSync(full)
    if (st.isDirectory()) walk(full, visit)
    else visit(full)
  }
}

/** Route patterns from folders that contain a route file. */
export function collectRoutes(apiDir) {
  const routes = []
  walk(apiDir, (file) => {
    if (!/[\\/]route\.(ts|tsx|js|mjs)$/.test(file)) return
    const rel = relative(apiDir, file).split(sep).slice(0, -1)
    routes.push(rel)
  })
  return routes
}

/** Normalise a called path to segments; `${...}` becomes a wildcard marker. */
export function toSegments(raw) {
  // Cut at a query string, a hash, or an interpolation glued to a segment
  // (`/api/sync${x ? '?a=1' : ''}`), which is not a path segment on its own.
  let clean = raw
    .split('#')[0]
    .replace(/(?<=[^/])\$\{[\s\S]*$/, '')
    .split('?')[0]
  clean = clean.replace(/^\/api\/?/, '')
  return clean === '' ? [] : clean.split('/').filter(Boolean)
}

function segMatches(routeSeg, callSeg) {
  if (/^\[\[\.\.\..+\]\]$/.test(routeSeg) || /^\[\.\.\..+\]$/.test(routeSeg)) return 'rest'
  if (/^\[.+\]$/.test(routeSeg)) return callSeg !== ''
  return routeSeg === callSeg || (callSeg.includes('${') && callSeg.startsWith('${'))
}

export function routeResolves(routes, segments) {
  return routes.some((route) => {
    // Route groups like (group) do not add a URL segment.
    const parts = route.filter((s) => !/^\(.+\)$/.test(s))
    for (let i = 0; i < parts.length; i += 1) {
      const m = segMatches(parts[i], segments[i] ?? '')
      if (m === 'rest') return segments.length >= i
      if (!m) return false
    }
    return parts.length === segments.length
  })
}

export function collectCalls(webDir) {
  const calls = []
  for (const sub of ['app', 'src']) {
    const base = join(webDir, sub)
    if (!existsSync(base)) continue
    walk(base, (file) => {
      if (!SOURCE_EXT.test(file) || /[\\/]app[\\/]api[\\/]/.test(file)) return
      const text = readFileSync(file, 'utf8')
      for (const m of text.matchAll(CALL_RE)) {
        const line = text.slice(0, m.index).split('\n').length
        calls.push({ path: m[2], file: relative(webDir, file), line })
      }
    })
  }
  return calls
}

// Constructions the call matcher above cannot read, so they are never checked against a route:
//   concatenated: a literal '/api/...' continued with `+` (the share reader did this and showed up
//                 as dangling only by accident, because the trailing slash left the segment off)
//   dynamic:      an api helper called with something that is not a string or template literal
const CONCAT_RE = /(['"])(\/api\/[^'"]*)\1\s*\+/g
const DYNAMIC_RE =
  /\bapi(?:Get|Send|Post|Put|Patch|Delete)\s*(?:<[^>(]*>)?\s*\(\s*(?!['"`])[A-Za-z_$(]/g

export function collectUnreadable(webDir) {
  const found = []
  for (const sub of ['app', 'src']) {
    const base = join(webDir, sub)
    if (!existsSync(base)) continue
    walk(base, (file) => {
      if (!SOURCE_EXT.test(file) || /[\\/]app[\\/]api[\\/]/.test(file)) return
      const text = readFileSync(file, 'utf8')
      for (const [kind, re] of [
        ['concatenated', CONCAT_RE],
        ['dynamic', DYNAMIC_RE],
      ]) {
        for (const m of text.matchAll(re)) {
          const line = text.slice(0, m.index).split('\n').length
          found.push({ kind, file: relative(webDir, file), line })
        }
      }
    })
  }
  return found
}

export function findDangling(root) {
  const webDir = join(root, 'apps', 'web')
  const routes = collectRoutes(join(webDir, 'app', 'api'))
  const calls = collectCalls(webDir)
  const dangling = calls.filter((c) => !routeResolves(routes, toSegments(c.path)))
  const unreadable = collectUnreadable(webDir)
  return { routes: routes.length, calls: calls.length, dangling, unreadable }
}

/** Per-file counts, so the baseline says where the unreadable calls are and not only how many. */
export function countByFile(unreadable) {
  const byFile = {}
  for (const u of unreadable) byFile[u.file] = (byFile[u.file] ?? 0) + 1
  return Object.fromEntries(Object.entries(byFile).sort(([a], [b]) => (a < b ? -1 : 1)))
}

export function readUnreadableBaseline(path = UNREADABLE_BASELINE) {
  if (!existsSync(path)) return null
  const raw = JSON.parse(readFileSync(path, 'utf8'))
  return Number.isInteger(raw?.unreadable) ? raw : null
}

/**
 * How many unreadable constructions this tree adds past the recorded count. Zero or less is the
 * ratchet holding; anything above it is the finding.
 */
export function unreadableGrowth(unreadable, baseline) {
  if (!baseline)
    return {
      recorded: null,
      measured: unreadable.length,
      growth: 0,
      byFile: countByFile(unreadable),
    }
  return {
    recorded: baseline.unreadable,
    measured: unreadable.length,
    growth: unreadable.length - baseline.unreadable,
    byFile: countByFile(unreadable),
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const i = process.argv.indexOf('--root')
  const root = i > -1 ? process.argv[i + 1] : join(fileURLToPath(import.meta.url), '..', '..')
  const { routes, calls, dangling, unreadable } = findDangling(root)
  const by = (k) => unreadable.filter((u) => u.kind === k).length
  console.log(
    `api flow check: ${calls} calls, ${routes} route folders, ${dangling.length} dangling; ` +
      `${unreadable.length} URL constructions not readable by this check and so NOT verified ` +
      `(${by('concatenated')} concatenated, ${by('dynamic')} dynamic argument)`,
  )
  if (process.argv.includes('--list-unreadable'))
    for (const u of unreadable) console.log(`UNREAD ${u.kind} ${u.file}:${u.line}`)
  for (const d of dangling) console.error(`DANGLING ${d.path}  (${d.file}:${d.line})`)

  if (process.argv.includes('--write-baseline')) {
    writeFileSync(
      UNREADABLE_BASELINE,
      `${JSON.stringify(
        {
          generatedAt: new Date().toISOString(),
          note: 'URL constructions scripts/check-api-flows.mjs cannot read, so it never checks them against a route. The check fails when this count grows. Regenerate with --write-baseline when the number goes down, or when a PR says why it went up.',
          unreadable: unreadable.length,
          byFile: countByFile(unreadable),
        },
        null,
        2,
      )}\n`,
    )
    console.log(
      `wrote ${relative(root, UNREADABLE_BASELINE)} with ${unreadable.length} unreadable construction(s)`,
    )
    process.exit(dangling.length === 0 ? 0 : 1)
  }

  const baseline = readUnreadableBaseline()
  if (!baseline) {
    console.error(
      `api flow check: could not run the unreadable ratchet - ${UNREADABLE_BASELINE} is missing or carries no count. Run with --write-baseline to record one.`,
    )
    process.exit(2)
  }
  const goneFiles = missingBaselinePaths(root, Object.keys(baseline.byFile ?? {}), (file) =>
    join('apps/web', file),
  )
  if (goneFiles.length > 0) {
    for (const file of goneFiles) console.error(`  missing apps/web/${file}: in the baseline, not in the tree`)
    console.error(
      `api flow check: ${goneFiles.length} baseline row(s) name a file that is not in the tree. A row for a missing file absorbs any future unreadable construction created at that path again; run --write-baseline to drop it.`,
    )
    process.exit(1)
  }
  const growth = unreadableGrowth(unreadable, baseline)
  if (growth.growth > 0) {
    console.error(
      `UNREADABLE +${growth.growth}: ${growth.measured} URL constructions this check cannot read, ${growth.recorded} recorded. ` +
        `Write the call as a template literal so it can be checked, or record the new count with --write-baseline and say why in the PR.`,
    )
    for (const [file, count] of Object.entries(growth.byFile)) {
      const before = baseline.byFile?.[file] ?? 0
      if (count > before) console.error(`  ${file}: ${count} (recorded ${before})`)
    }
  }
  process.exit(dangling.length === 0 && growth.growth <= 0 ? 0 : 1)
}
