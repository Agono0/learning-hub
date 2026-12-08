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
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const defaultRoot = resolve(here, '..')

/**
 * Who owns a finding. A finding with no owner becomes permanent, so every entry in the baseline carries one: the
 * unit whose module table names that area. The registry and the route shims are one unit's table (unit-t4); the
 * reading area is unit-c2's. A handler with no route is never a deletion candidate: the rule this repo works
 * under, as relayed on 2026-12-03, is wire or ship and never delete, so a handler with no route gets a route or a
 * written reason why it has none. This file records that rule; it is not the rule's source, and a comment cannot
 * stand in for the person who set it.
 */
const AREA_OWNERS = {
  reading: 'unit-c2',
}
const WIRING_OWNER = 'unit-t4'
const ownerOf = (path) => {
  const match = /server\/handlers\/([^/]+)\//.exec(path)
  const area = match?.[1]
  return (area && AREA_OWNERS[area]) || WIRING_OWNER
}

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
      const name = raw
        .trim()
        .split(/\s+as\s+/)[0]
        .trim()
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
        .map((name) =>
          name
            .trim()
            .split(/\s+as\s+/)[0]
            .trim(),
        )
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
    if (
      entries.length === 0 &&
      /export\s+(?:const|async\s+function|function)\s+(GET|POST|PUT|PATCH|DELETE)/.test(source)
    ) {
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
    unparsed: unparsed.map((item) => ({
      shim: rel(item.shim),
      handler: rel(item.handler),
      why: item.why,
    })),
  }
}

const BASELINE = join(defaultRoot, 'apps/web/tests/fixtures/route-wiring-baseline.json')

/** Which commit and branch the counts belong to. A count is only true of the tip it was measured on. */
export function tipOf(root = defaultRoot) {
  try {
    const run = (args) =>
      execFileSync('git', args, {
        cwd: root,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      }).trim()
    return { sha: run(['rev-parse', 'HEAD']), branch: run(['rev-parse', '--abbrev-ref', 'HEAD']) }
  } catch {
    return { sha: 'unknown', branch: 'unknown' }
  }
}

/** The findings that were already there when the check was written, so it guards against new ones without going red on old ones. */
export function baselineOf(report, tip = tipOf()) {
  return {
    measuredAt: tip.sha,
    measuredOn: tip.branch,
    entries: {
      withoutRoute: [...report.withoutRoute].sort().map((path) => ({ path, owner: ownerOf(path) })),
      notRegistered: [...report.notRegistered]
        .sort()
        .map((path) => ({ path, owner: ownerOf(path) })),
      methodMismatches: report.methodMismatches
        .map((item) => ({
          shim: item.shim,
          handler: item.handler,
          dropped: item.dropped,
          invented: item.invented,
          owner: ownerOf(item.handler),
        }))
        .sort((a, b) => a.shim.localeCompare(b.shim)),
    },
  }
}

const keyOf = (entry) =>
  'path' in entry
    ? entry.path
    : `${entry.shim} dropped ${entry.dropped.join(',')} invented ${entry.invented.join(',')}`

export function newFindings(report, baseline) {
  const current = baselineOf(report, { sha: baseline.measuredAt, branch: baseline.measuredOn })
  const compare = (key) => {
    const now = current.entries[key].map(keyOf)
    const then = baseline.entries[key].map(keyOf)
    return {
      added: now.filter((item) => !then.includes(item)),
      fixed: then.filter((item) => !now.includes(item)),
    }
  }
  const withoutRoute = compare('withoutRoute')
  const notRegistered = compare('notRegistered')
  const methodMismatches = compare('methodMismatches')
  return {
    added: {
      withoutRoute: withoutRoute.added,
      notRegistered: notRegistered.added,
      methodMismatches: methodMismatches.added,
    },
    fixed: {
      withoutRoute: withoutRoute.fixed,
      notRegistered: notRegistered.fixed,
      methodMismatches: methodMismatches.fixed,
    },
  }
}

/** Entries with no owner would become permanent, so they are counted and reported rather than silently kept. */
export function unownedEntries(baseline) {
  return Object.values(baseline.entries)
    .flat()
    .filter((entry) => !entry.owner || entry.owner === 'unassigned')
    .map(keyOf)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const report = checkRouteWiring()
  // A wiring check with nothing to wire is not a pass. The baseline holds the *findings*, not the
  // handler count, so a moved or renamed directory compared against an empty baseline reports
  // nothing added and nothing fixed, and used to exit 0 while printing "handlers 0".
  if (report.counts.handlers === 0 || report.counts.routes === 0) {
    console.error(
      `check-route-wiring could not run: ${report.counts.handlers} handler route.ts and ${report.counts.routes} app route.ts were found, so nothing was compared`,
    )
    process.exit(2)
  }
  const tip = tipOf()
  const baseline = baselineOf(report, tip)
  if (process.argv.includes('--write-baseline')) {
    writeFileSync(BASELINE, `${JSON.stringify(baseline, null, 2)}\n`)
    console.log(`wrote ${relative(defaultRoot, BASELINE)} measured on ${tip.branch} at ${tip.sha}`)
    process.exit(0)
  }

  const onDisk = JSON.parse(readFileSync(BASELINE, 'utf8'))
  const { added, fixed } = newFindings(report, onDisk)
  const unowned = unownedEntries(baseline)
  const findings =
    report.withoutRoute.length + report.notRegistered.length + report.methodMismatches.length
  const line = (list) => list.map((item) => `  ${item}`).join('\n')

  if (process.argv.includes('--all'))
    console.log(JSON.stringify({ ...report, tip, baseline }, null, 2))

  console.log(
    `measured on ${tip.branch} at ${tip.sha}: handlers ${report.counts.handlers}, routes ${report.counts.routes}, with a route ${report.counts.handlersWithRoute}, registered ${report.counts.handlersRegistered}, findings ${findings} (baseline measured on ${onDisk.measuredOn} at ${onDisk.measuredAt})`,
  )
  for (const key of ['withoutRoute', 'methodMismatches', 'notRegistered']) {
    if (added[key].length > 0) console.log(`new ${key}:\n${line(added[key])}`)
    if (fixed[key].length > 0)
      console.log(`fixed since the baseline (regenerate it):\n${line(fixed[key])}`)
  }
  if (unowned.length > 0) console.log(`baseline entries with no owner:\n${line(unowned)}`)

  const failed =
    added.withoutRoute.length +
    added.methodMismatches.length +
    added.notRegistered.length +
    fixed.withoutRoute.length +
    fixed.methodMismatches.length +
    fixed.notRegistered.length +
    unowned.length
  process.exitCode = failed > 0 ? 1 : 0
}
