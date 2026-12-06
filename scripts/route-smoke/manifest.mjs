#!/usr/bin/env node
/**
 * The route manifest: every route the app actually serves, derived from the filesystem.
 *
 * The list is committed. That is the point of it: a reviewer reads the coverage off the diff, and a
 * new page shows up as a changed line in this file rather than as a route nobody knew to request.
 * `--check` regenerates in memory and exits non-zero when the committed file is stale, so a branch
 * that adds a page without regenerating fails a check instead of silently shrinking the sweep.
 *
 * Conventions it honours (Next App Router):
 *   - `page.tsx` (or page.ts/page.jsx/page.js) is a page route; `route.ts` is an API route.
 *   - `(group)` segments are route groups and do not appear in the URL.
 *   - `_folder` is private to the app and is not routed.
 *   - `@slot` is a parallel slot and is not routed on its own.
 *   - `(.)x`, `(..)x`, `(...)x` are intercepting routes and are not requestable paths.
 *   - `[id]`, `[...slug]` and `[[...slug]]` are dynamic: the manifest keeps the bracket form in
 *     `path` and carries a concrete `probe` path so a sweep can request something.
 *
 * Usage:
 *   node scripts/route-smoke/manifest.mjs            # write scripts/route-smoke/manifest.json
 *   node scripts/route-smoke/manifest.mjs --check    # exit 1 if the committed file is stale
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
export const repoRoot = resolve(here, '../..')
export const appDir = join(repoRoot, 'apps/web/app')
export const manifestPath = join(here, 'manifest.json')

const PAGE_FILES = new Set(['page.tsx', 'page.ts', 'page.jsx', 'page.js'])
const ROUTE_FILES = new Set(['route.ts', 'route.tsx', 'route.js'])

/** Why a directory under app/ is not a URL segment, or null when it is one. */
export function skippedDir(name) {
  if (name.startsWith('_')) return 'private folder'
  if (name.startsWith('@')) return 'parallel slot'
  if (name.startsWith('(') && name.endsWith(')')) return 'route group'
  if (/^\(\.+\)/.test(name)) return 'intercepting route'
  return null
}

/** The param kind a segment carries, or null when it is a literal. */
export function segmentKind(name) {
  // `[...]` and `[[...]]` carry no name and are not valid dynamic segments; treat them as literal
  // rather than inventing a param.
  if (/^\[(\[\.\.\.\]|\.\.\.)\]$/.test(name)) return null
  if (/^\[\[\.\.\..+\]\]$/.test(name)) return 'optional-catch-all'
  if (/^\[\.\.\..+\]$/.test(name)) return 'catch-all'
  if (/^\[.+\]$/.test(name)) return 'dynamic'
  return null
}

/** A concrete path to request for a dynamic segment. `1` reads as an id, and 999999 is what the
 *  anonymous sweep already uses; `1` keeps the probe short and stable. */
export function probeSegment(name) {
  const kind = segmentKind(name)
  if (!kind) return name
  return '1'
}

export function pathFromSegments(segments) {
  if (segments.length === 0) return '/'
  return '/' + segments.join('/')
}

export function probeFromSegments(segments) {
  if (segments.length === 0) return '/'
  return '/' + segments.map(probeSegment).join('/')
}

/**
 * Walk the app directory and return one entry per routable file.
 * Entries are sorted by path so the committed manifest is stable across machines.
 */
export function enumerateRoutes(root = appDir) {
  const out = []
  const walk = (dir, segments) => {
    for (const name of readdirSync(dir).sort()) {
      const full = join(dir, name)
      const stat = statSync(full)
      if (stat.isDirectory()) {
        const skip = skippedDir(name)
        // A route group is transparent: it organises files and adds no URL segment, so the walk
        // descends into it with the segments it already had.
        if (skip === 'route group') walk(full, segments)
        else if (skip) continue
        else walk(full, [...segments, name])
        continue
      }
      const kind = PAGE_FILES.has(name) ? 'page' : ROUTE_FILES.has(name) ? 'api' : null
      if (!kind) continue
      const dynamic = segments.some((s) => segmentKind(s) !== null)
      const entry = {
        path: pathFromSegments(segments),
        file: relative(repoRoot, full).split(sep).join('/'),
        kind,
      }
      if (dynamic) entry.probe = probeFromSegments(segments)
      out.push(entry)
    }
  }
  walk(root, [])
  out.sort((a, b) =>
    a.path === b.path ? a.kind.localeCompare(b.kind) : a.path.localeCompare(b.path),
  )
  return out
}

export function buildManifest(root = appDir) {
  const routes = enumerateRoutes(root)
  const pages = routes.filter((r) => r.kind === 'page')
  const api = routes.filter((r) => r.kind === 'api')
  return {
    generatedBy: 'scripts/route-smoke/manifest.mjs',
    appDir: relative(repoRoot, root).split(sep).join('/'),
    counts: {
      page: pages.length,
      api: api.length,
      total: routes.length,
      dynamicPages: pages.filter((r) => r.probe).length,
    },
    routes,
  }
}

export function serialiseManifest(manifest) {
  return JSON.stringify(manifest, null, 2) + '\n'
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isMain) {
  const manifest = buildManifest()
  const text = serialiseManifest(manifest)
  if (process.argv.includes('--check')) {
    let committed = ''
    try {
      committed = readFileSync(manifestPath, 'utf8')
    } catch {
      console.error(
        '[route-smoke] manifest.json is missing; run node scripts/route-smoke/manifest.mjs',
      )
      process.exit(1)
    }
    if (committed !== text) {
      console.error(
        '[route-smoke] manifest.json is stale: the app directory and the committed route list disagree. ' +
          'Run node scripts/route-smoke/manifest.mjs and commit the diff.',
      )
      process.exit(1)
    }
    console.log(
      `[route-smoke] manifest.json is current: ${manifest.counts.page} pages, ${manifest.counts.api} API routes`,
    )
    process.exit(0)
  }
  writeFileSync(manifestPath, text)
  console.log(
    `[route-smoke] wrote ${relative(repoRoot, manifestPath)}: ${manifest.counts.page} pages ` +
      `(${manifest.counts.dynamicPages} dynamic), ${manifest.counts.api} API routes`,
  )
}
