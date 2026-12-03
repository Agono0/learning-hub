#!/usr/bin/env node
/**
 * Every handler module is reachable: a route file re-exports it, the route forwards exactly the methods the handler
 * exports, and the hub registry registers it.
 *
 * The three properties are checked by comparing the files to each other, never to a list someone keeps by hand: a
 * handler is reachable because some route imports it, not because a table says so. A hand-kept table is how an
 * inventory ends up naming a route that does not exist and missing one that does.
 *
 * Run it directly for the counts and the mismatches:
 *   node scripts/check-route-wiring.mjs
 * The test at apps/web/tests/route-wiring.test.ts imports the same function and asserts it finds nothing.
 */
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const defaultRoot = resolve(here, '..')

export const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS']

function walk(dir, name) {
  const out = []
  if (!existsSync(dir)) return out
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) out.push(...walk(full, name))
    else if (entry === name) out.push(full)
  }
  return out
}

function resolveSpecifier(spec, fromFile, webRoot) {
  const base = spec.startsWith('@/')
    ? join(webRoot, 'src', spec.slice(2))
    : spec.startsWith('.')
      ? resolve(dirname(fromFile), spec)
      : null
  if (!base) return null
  for (const candidate of [base, `${base}.ts`, `${base}.tsx`, join(base, 'index.ts')]) {
    if (existsSync(candidate) && statSync(candidate).isFile()) return candidate
  }
  return null
}

const exportedMethods = (source) => {
  const names = new Set()
  for (const method of METHODS) {
    if (new RegExp(`export\\s+(?:const|async\\s+function|function)\\s+${method}\\b`).test(source)) {
      names.add(method)
    }
  }
  // A handler may forward a method from another module rather than define it: `export { DELETE } from '...'`.
  const lists = /export\s*\{([^}]*)\}(?:\s*from\s*'[^']*')?/g
  let match
  while ((match = lists.exec(source)) !== null) {
    for (const raw of match[1].split(',')) {
      const name = raw.trim().split(/\s+as\s+/)[0].trim()
      if (METHODS.includes(name)) names.add(name)
    }
  }
  return METHODS.filter((method) => names.has(method))
}

const reExports = (source) => {
  const found = []
  const named = /export\s*\{([^}]*)\}\s*from\s*'([^']+)'/g
  let match
  while ((match = named.exec(source)) !== null) {
    found.push({
      names: match[1]
        .split(',')
        .map((name) => name.trim().split(/\s+as\s+/)[0].trim())
        .filter(Boolean),
      from: match[2],
    })
  }
  const star = /export\s*\*\s*from\s*'([^']+)'/g
  while ((match = star.exec(source)) !== null) found.push({ names: null, from: match[1] })
  return found
}

export function checkRouteWiring(options = {}) {
  const root = options.root ?? defaultRoot
  const webRoot = join(root, 'apps/web')
  const handlersDir = join(webRoot, 'src/server/handlers')
  const appApi = join(webRoot, 'app/api')
  const registryFile = join(webRoot, 'src/hub/handlers-registry.ts')

  const handlers = walk(handlersDir, 'route.ts')
  const shims = walk(appApi, 'route.ts')
  const registry = readFileSync(registryFile, 'utf8')

  const handlerSet = new Set(handlers)
  const importedBy = new Map()
  const methodMismatches = []
  const unparsed = []

  for (const shim of shims) {
    const source = readFileSync(shim, 'utf8')
    const entries = reExports(source)
    if (entries.length === 0 && /export\s+(?:const|async\s+function|function)\s+(GET|POST|PUT|PATCH|DELETE)/.test(source)) {
      // A route that implements its method inline is a route with no handler module: allowed, and not a finding.
      continue
    }
    const forwardedByTarget = new Map()
    for (const entry of entries) {
      const target = resolveSpecifier(entry.from, shim, webRoot)
      if (!target || !handlerSet.has(target)) continue
      if (!importedBy.has(target)) importedBy.set(target, [])
      importedBy.get(target).push(shim)
      if (entry.names === null) {
        unparsed.push({ shim, handler: target, why: 'export * from' })
        continue
      }
      const seen = forwardedByTarget.get(target) ?? new Set()
      for (const name of entry.names) seen.add(name)
      forwardedByTarget.set(target, seen)
    }
    for (const [target, names] of forwardedByTarget) {
      const exported = exportedMethods(readFileSync(target, 'utf8'))
      const forwarded = METHODS.filter((method) => names.has(method))
      const dropped = exported.filter((method) => !forwarded.includes(method))
      const invented = forwarded.filter((method) => !exported.includes(method))
      if (dropped.length > 0 || invented.length > 0) {
        methodMismatches.push({ shim, handler: target, dropped, invented })
      }
    }
  }

  const registryImports = new Map()
  const importPattern = /import\s+\*\s+as\s+(\w+)\s+from\s+'([^']+)'/g
  let match
  while ((match = importPattern.exec(registry)) !== null) {
    const target = resolveSpecifier(match[2], registryFile, webRoot)
    if (target) registryImports.set(match[1], target)
  }
  const registered = new Set()
  const addPattern = /\badd\(\s*'[^']*'\s*,\s*(\w+)\s*\)/g
  while ((match = addPattern.exec(registry)) !== null) {
    const target = registryImports.get(match[1])
    if (target) registered.add(target)
  }

  const rel = (path) => relative(root, path)
  const withoutRoute = handlers.filter((handler) => !importedBy.has(handler)).map(rel)
  const notRegistered = handlers.filter((handler) => !registered.has(handler)).map(rel)

  return {
    counts: {
      handlers: handlers.length,
      routes: shims.length,
      handlersWithRoute: importedBy.size,
      handlersRegistered: handlers.filter((handler) => registered.has(handler)).length,
    },
    withoutRoute,
    notRegistered,
    methodMismatches: methodMismatches.map((item) => ({
      shim: rel(item.shim),
      handler: rel(item.handler),
      dropped: item.dropped,
      invented: item.invented,
    })),
    unparsed: unparsed.map((item) => ({ shim: rel(item.shim), handler: rel(item.handler), why: item.why })),
  }
}

const BASELINE = join(defaultRoot, 'apps/web/tests/fixtures/route-wiring-baseline.json')

/** The findings that were already there when the check was written, so it guards against new ones without going red on old ones. */
export function baselineOf(report) {
  return {
    withoutRoute: [...report.withoutRoute].sort(),
    notRegistered: [...report.notRegistered].sort(),
    methodMismatches: report.methodMismatches
      .map((item) => `${item.shim} dropped ${item.dropped.join(',')} invented ${item.invented.join(',')}`)
      .sort(),
  }
}

export function newFindings(report, baseline) {
  const current = baselineOf(report)
  const added = (key) => current[key].filter((item) => !baseline[key].includes(item))
  const fixed = (key) => baseline[key].filter((item) => !current[key].includes(item))
  return {
    added: {
      withoutRoute: added('withoutRoute'),
      notRegistered: added('notRegistered'),
      methodMismatches: added('methodMismatches'),
    },
    fixed: {
      withoutRoute: fixed('withoutRoute'),
      notRegistered: fixed('notRegistered'),
      methodMismatches: fixed('methodMismatches'),
    },
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const report = checkRouteWiring()
  if (process.argv.includes('--write-baseline')) {
    writeFileSync(BASELINE, `${JSON.stringify(baselineOf(report), null, 2)}\n`)
    console.log(`wrote ${relative(defaultRoot, BASELINE)}`)
    process.exit(0)
  }
  console.log(JSON.stringify(report, null, 2))
  const failures =
    report.withoutRoute.length + report.notRegistered.length + report.methodMismatches.length
  console.log(
    `handlers ${report.counts.handlers}, routes ${report.counts.routes}, with a route ${report.counts.handlersWithRoute}, registered ${report.counts.handlersRegistered}, findings ${failures}`,
  )
  process.exitCode = failures > 0 ? 1 : 0
}
