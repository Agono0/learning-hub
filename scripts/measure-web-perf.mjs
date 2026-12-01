#!/usr/bin/env node
/**
 * Measure the route JavaScript a production build ships (spec 22/01 REL-107).
 *
 * The measurement is the bytes of the JS files the app-router manifest lists
 * for a route, summed and rounded to 0.1 kB. It is a real measurement of what
 * the browser downloads for that route, not a synthetic score, and it is
 * comparable between runs because it does not depend on the runner's speed.
 *
 * What it does not measure: paint timing or interaction cost. Those need a
 * browser on a fixed profile and are listed as unmeasured in the budget file
 * rather than guessed.
 *
 * Usage: node scripts/measure-web-perf.mjs [--next-dir apps/web/.next] [--out perf/measurements.json]
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

/** Sum the sizes of the files a manifest lists for one route. */
export function routeBytes(nextDir, files) {
  let bytes = 0
  for (const file of files ?? []) {
    const full = join(nextDir, file)
    if (!existsSync(full)) continue
    bytes += statSync(full).size
  }
  return bytes
}

/** Route name for a directory under `server/app`, with route groups removed. */
export function routeFromDir(relDir) {
  const parts = relDir
    .split('/')
    .filter(
      (part) =>
        part &&
        part !== '.' &&
        !(part.startsWith('(') && part.endsWith(')')) &&
        !part.startsWith('@'),
    )
  return `/${parts.join('/')}`
}

/** Client JS files a `page_client-reference-manifest.js` lists as entry files. */
export function entryFilesFromClientManifest(text) {
  const marker = text.indexOf('"entryJSFiles"')
  if (marker < 0) return []
  const open = text.indexOf('{', marker)
  if (open < 0) return []
  let depth = 0
  let end = -1
  for (let i = open; i < text.length; i += 1) {
    if (text[i] === '{') depth += 1
    else if (text[i] === '}') {
      depth -= 1
      if (depth === 0) {
        end = i
        break
      }
    }
  }
  if (end < 0) return []
  try {
    const entries = JSON.parse(text.slice(open, end + 1))
    return [...new Set(Object.values(entries).flat())].filter(
      (f) => typeof f === 'string' && f.endsWith('.js'),
    )
  } catch {
    return []
  }
}

function walk(dir, found = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) walk(full, found)
    else if (name === 'page_client-reference-manifest.js') found.push(full)
  }
  return found
}

/**
 * Build the measurements object from a production build directory.
 *
 * Two sources, tried in order: the older `app-build-manifest.json`, then the
 * per-route client reference manifests that the current Next.js writes. When
 * neither lists anything the routes object is empty and `note` says so: the
 * budget check then prints every screen as unmeasured instead of passing it.
 */
export function measureBuild(nextDir) {
  if (!existsSync(nextDir))
    throw new Error(`No build in ${nextDir}: build the web app first (npm run build)`)
  const routes = {}
  let source = 'none'
  const legacy = join(nextDir, 'app-build-manifest.json')
  if (existsSync(legacy)) {
    source = 'app-build-manifest.json'
    const manifest = JSON.parse(readFileSync(legacy, 'utf8'))
    for (const [route, files] of Object.entries(manifest.pages ?? {})) {
      const bytes = routeBytes(nextDir, files)
      routes[route] = {
        routeJsKb: Math.round((bytes / 1024) * 10) / 10,
        files: (files ?? []).length,
      }
    }
  } else {
    const appDir = join(nextDir, 'server', 'app')
    if (existsSync(appDir)) {
      source = 'page_client-reference-manifest.js'
      for (const file of walk(appDir)) {
        const files = entryFilesFromClientManifest(readFileSync(file, 'utf8'))
        if (files.length === 0) continue
        const rel = file.slice(appDir.length + 1).replace(/\\/g, '/')
        const route = routeFromDir(dirname(rel))
        const bytes = routeBytes(nextDir, files)
        routes[route] = { routeJsKb: Math.round((bytes / 1024) * 10) / 10, files: files.length }
      }
    }
  }
  const note =
    Object.keys(routes).length === 0
      ? 'No route JavaScript could be read from this build; every screen is unmeasured.'
      : undefined
  return {
    build: 'production',
    measuredAt: new Date().toISOString(),
    nextDir,
    source,
    ...(note ? { note } : {}),
    routes,
  }
}

function main(argv) {
  const root = fileURLToPath(new URL('..', import.meta.url))
  const arg = (name, fallback) => {
    const index = argv.indexOf(name)
    return index >= 0 ? argv[index + 1] : fallback
  }
  const nextDir = join(root, arg('--next-dir', 'apps/web/.next'))
  const out = join(root, arg('--out', 'perf/measurements.json'))
  try {
    const measurements = measureBuild(nextDir)
    mkdirSync(dirname(out), { recursive: true })
    writeFileSync(out, `${JSON.stringify(measurements, null, 2)}\n`)
    const count = Object.keys(measurements.routes).length
    console.log(`Measured ${count} routes from ${nextDir} (${measurements.source}); wrote ${out}`)
    if (measurements.note) console.log(measurements.note)
    return 0
  } catch (error) {
    console.error(error.message)
    return 2
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  process.exit(main(process.argv.slice(2)))
}
