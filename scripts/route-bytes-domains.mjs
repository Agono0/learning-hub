#!/usr/bin/env node
/**
 * route-bytes-domains.mjs — where one route's `@learning-hub/core` bytes come from, by domain.
 *
 * Why this exists. `check-route-bytes.mjs` says a route loads N KB; it cannot say which part of
 * `@learning-hub/core` that is, and "core is 4.2 MB" is not actionable by itself. On the median
 * route roughly 2.4 MB of core is the translation catalogs and the other ~1.8 MB is a long tail of
 * domain modules, no one of them above 71 KB, so "narrow the barrel import" cannot recover it. This
 * splits that number by the domain folder each module lives in, and says which domains the route's
 * own code actually names.
 *
 * It is the instrument behind the price-tag table in PR #1643. Before this file existed those figures
 * came from a throwaway script outside the repo and could not be re-run by anyone, including the
 * person who wrote them. That is the gap this closes.
 *
 * Same model as the gate, deliberately: the esbuild config is imported from `check-route-bytes.mjs`
 * rather than copied, so a byte figure from one instrument is comparable with the other. A number
 * from here is "esbuild static eager-reach, an upper bound", never "first-load JS in the browser".
 *
 * The "named by" columns are a static import scan: named imports from the `@learning-hub/core` barrel
 * plus subpath imports, resolved through the route's own `@/`-relative closure. It does not follow
 * dynamic imports or values reached at runtime, so treat "never names" as "does not name in source",
 * which is the honest reading for a bundler's eager graph anyway.
 *
 *   node scripts/route-bytes-domains.mjs                      # median route, top 20 domains
 *   node scripts/route-bytes-domains.mjs --route /p           # one route
 *   node scripts/route-bytes-domains.mjs --top 40 --json
 *   node scripts/route-bytes-domains.mjs --samples /p,/review # which routes to ask "named by" about
 *
 * Failure, not silence. If the metafile carries core bytes this script cannot attribute to a domain,
 * or attributes none at all, it exits 1 and names what it saw. A broken fixture that quietly reports
 * a smaller total is the one failure mode that would make every number here worthless.
 */
import { mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { bundleOptions, firstLoadBytes, pageFiles, routePathOf } from './check-route-bytes.mjs'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const WEB = join(ROOT, 'apps/web')
const APP = join(WEB, 'app')
const SRC = join(WEB, 'src')
const CORE = join(ROOT, 'packages/core/src')
const ENTRY_DIR = join(WEB, '.next-route-bytes-domains')
const OUT_DIR = join(ENTRY_DIR, 'out')

/** The translation catalogs live under this core domain folder and are counted separately. */
export const CATALOG_DOMAIN = 'i18n'
const CORE_PREFIX = 'packages/core/src/'
const CORE_ROOT = '(core root)'

const kbf = (bytes) => `${(bytes / 1024).toFixed(0)} KB`

/**
 * Every byte a route pulls, bucketed by who owns the file: a workspace package, a node_modules
 * package, app-local code under apps/web, or anything else. The core breakdown above answers "which
 * part of core", which is the wrong question when the growth is outside core - 898 KB of a 1065 KB
 * route was not core at all, and this is the instrument that says which block it is.
 */
export function packageBuckets(outputs, startPath, { base = WEB } = {}) {
  const byPath = new Map(Object.entries(outputs).map(([key, value]) => [resolve(base, key), value]))
  const seen = new Set()
  const queue = [startPath]
  const buckets = {}
  while (queue.length) {
    const current = queue.shift()
    if (seen.has(current)) continue
    seen.add(current)
    const output = byPath.get(current)
    if (!output) continue
    for (const [input, meta] of Object.entries(output.inputs ?? {})) {
      const mod = input.match(/node_modules\/((?:@[^/]+\/)?[^/]+)/)
      const workspace = input.match(/(?:^|\/)packages\/([^/]+)\//)
      const key = mod
        ? `node_modules/${mod[1]}`
        : workspace
          ? `packages/${workspace[1]}`
          : /(?:^|\/)(apps\/web\/(?:src|app))\//.test(input)
            ? 'apps/web (app-local)'
            : 'other'
      const row = (buckets[key] ??= { bytes: 0, modules: 0 })
      row.bytes += meta.bytesInOutput
      row.modules += 1
    }
    for (const imported of output.imports ?? []) {
      if (imported.kind === 'import-statement') queue.push(resolve(base, imported.path))
    }
  }
  return Object.entries(buckets)
    .map(([name, row]) => ({ name, ...row }))
    .sort((a, b) => b.bytes - a.bytes)
}

/** Which core domain a metafile input path belongs to, or null when it is not core at all. */
export function coreDomainOf(inputPath, { corePrefix = CORE_PREFIX } = {}) {
  const clean = inputPath.replace(/^(\.\.\/)+/, '')
  if (!clean.startsWith(corePrefix)) return null
  const rest = clean.slice(corePrefix.length)
  if (!rest) return CORE_ROOT
  const first = rest.split('/')[0].replace(/\.tsx?$/, '')
  // A file directly under src/ has no domain folder: name it rather than letting it pass as one.
  return rest.includes('/') ? first : CORE_ROOT
}

/** Every output chunk reachable from a route's entry, each once. */
export function reachableOutputs(outputs, startPath, base = WEB) {
  const byPath = new Map(Object.entries(outputs).map(([key, value]) => [resolve(base, key), value]))
  const seen = new Set()
  const queue = [startPath]
  while (queue.length) {
    const current = queue.shift()
    if (seen.has(current)) continue
    seen.add(current)
    const output = byPath.get(current)
    if (!output) continue
    for (const imported of output.imports ?? []) {
      if (imported.kind === 'import-statement') queue.push(resolve(base, imported.path))
    }
  }
  return seen
}

/**
 * Core bytes on one route, split by domain.
 *
 * Throws rather than returning a smaller number when core bytes cannot be attributed: an
 * unattributed module is exactly the kind of quiet loss that makes a report look clean and be wrong.
 */
export function domainBreakdown(outputs, startPath, { base = WEB, corePrefix = CORE_PREFIX } = {}) {
  const byPath = new Map(Object.entries(outputs).map(([key, value]) => [resolve(base, key), value]))
  const seen = reachableOutputs(outputs, startPath, base)
  const domains = new Map()
  const unattributed = []
  let total = 0
  let core = 0
  for (const chunk of seen) {
    for (const [input, meta] of Object.entries(byPath.get(chunk)?.inputs ?? {})) {
      total += meta.bytesInOutput
      const clean = input.replace(/^(\.\.\/)+/, '')
      const domain = coreDomainOf(clean, { corePrefix })
      if (domain === null) {
        if (clean.startsWith('packages/core')) unattributed.push(clean)
        continue
      }
      core += meta.bytesInOutput
      domains.set(domain, (domains.get(domain) ?? 0) + meta.bytesInOutput)
    }
  }
  if (unattributed.length) {
    throw new Error(
      `core bytes with no domain: ${unattributed.slice(0, 5).join(', ')}${
        unattributed.length > 5 ? ` and ${unattributed.length - 5} more` : ''
      }. Refusing to report a total that silently drops them.`,
    )
  }
  if (core === 0) {
    throw new Error(
      `no core bytes attributed on ${startPath} from ${seen.size} chunk(s): the metafile paths did not match ${corePrefix}. Refusing to report 0 as a measurement.`,
    )
  }
  const ranked = [...domains.entries()].sort((a, b) => b[1] - a[1])
  const catalogs = domains.get(CATALOG_DOMAIN) ?? 0
  return {
    total,
    core,
    catalogs,
    nonCatalog: core - catalogs,
    domains: ranked,
    modules: seen.size,
  }
}

function walk(dir, match, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name.startsWith('.')) continue
    const path = join(dir, name)
    if (statSync(path).isDirectory()) walk(path, match, out)
    else if (match(name)) out.push(path)
  }
  return out
}

const EXPORT_RE =
  /^export\s+(?:declare\s+)?(?:async\s+)?(?:const|let|var|function|class|interface|type|enum|abstract class)\s+([A-Za-z0-9_$]+)/gm

/** Every name core exports, mapped to the domain of the module that declares it. */
export function symbolDomains(coreDir = CORE) {
  const map = new Map()
  const files = walk(
    coreDir,
    (name) => name.endsWith('.ts') && !name.endsWith('.test.ts') && !name.endsWith('.d.ts'),
  )
  for (const file of files) {
    const rel = relative(coreDir, file).replace(/\.tsx?$/, '')
    const domain = rel.includes('/') ? rel.split('/')[0] : CORE_ROOT
    const source = readFileSync(file, 'utf8')
    EXPORT_RE.lastIndex = 0
    let match
    while ((match = EXPORT_RE.exec(source))) {
      if (!map.has(match[1])) map.set(match[1], domain)
    }
  }
  return map
}

const EXTENSIONS = ['', '.tsx', '.ts', '/index.tsx', '/index.ts']
const resolveFile = (base) => {
  for (const extension of EXTENSIONS) {
    const candidate = base + extension
    if (statSync(candidate, { throwIfNoEntry: false })?.isFile()) return candidate
  }
  return null
}
const resolveSpecifier = (from, specifier) => {
  if (specifier.startsWith('@/')) return resolveFile(join(SRC, specifier.slice(2)))
  if (specifier.startsWith('.')) return resolveFile(resolve(dirname(from), specifier))
  return null
}

const IMPORT_RE = /import\s+([\s\S]{0,400}?)\s*from\s*['"]([^'"]+)['"]/g
const SUBPATH_RE = /from\s+['"]@learning-hub\/core\/([^'"]+)['"]/g

function closure(entry) {
  const seen = new Set()
  const queue = [entry]
  while (queue.length) {
    const file = queue.shift()
    if (seen.has(file)) continue
    seen.add(file)
    const source = readFileSync(file, 'utf8')
    IMPORT_RE.lastIndex = 0
    let match
    while ((match = IMPORT_RE.exec(source))) {
      const target = resolveSpecifier(file, match[2])
      if (target && !seen.has(target)) queue.push(target)
    }
  }
  return seen
}

/**
 * Which core domains a route's own code names, from the imports it writes.
 *
 * Two shapes count: a named import from the barrel (`import { x } from '@learning-hub/core'`) is
 * looked up in the symbol map, and a subpath import (`@learning-hub/core/i18n/index`) names its
 * domain directly. A symbol the map does not know is counted as unresolved, not silently dropped.
 */
export function namedDomains(pageFile, symbolMap, { appDir = APP, srcDir = SRC } = {}) {
  const files = closure(pageFile)
  const domains = new Set()
  let symbols = 0
  let unresolved = 0
  for (const file of files) {
    if (!file.startsWith(appDir) && !file.startsWith(srcDir)) continue
    const source = readFileSync(file, 'utf8')
    IMPORT_RE.lastIndex = 0
    let match
    while ((match = IMPORT_RE.exec(source))) {
      if (match[2] !== '@learning-hub/core') continue
      if (/^\s*type\b/.test(match[1])) continue
      const braces = match[1].match(/\{([^}]*)\}/)
      if (!braces) continue
      for (const raw of braces[1].split(',')) {
        const name = raw
          .trim()
          .replace(/^type\s+/, '')
          .split(/\s+as\s+/)[0]
          .trim()
        if (!name) continue
        symbols += 1
        const domain = symbolMap.get(name)
        if (domain) domains.add(domain)
        else unresolved += 1
      }
    }
    SUBPATH_RE.lastIndex = 0
    while ((match = SUBPATH_RE.exec(source))) {
      domains.add(match[1].split('/')[0].replace(/\.tsx?$/, ''))
    }
  }
  return { domains, symbols, unresolved }
}

async function measure() {
  const esbuild = await import('esbuild')
  const pages = pageFiles()
  rmSync(ENTRY_DIR, { recursive: true, force: true })
  mkdirSync(ENTRY_DIR, { recursive: true })
  const entryPoints = {}
  const routeOf = {}
  const pageOf = {}
  for (const page of pages) {
    const route = routePathOf(page)
    // Same entry naming as the gate, so a chunk here is the same chunk it budgets.
    const name = route === '/' ? '_root' : route.slice(1).replace(/[^a-zA-Z0-9]+/g, '_')
    const entry = join(ENTRY_DIR, `${name}.ts`)
    writeFileSync(entry, `import * as page from ${JSON.stringify(page)}\nconsole.log(page)\n`)
    entryPoints[name] = entry
    routeOf[name] = route
    pageOf[name] = page
  }
  const result = await esbuild.build(bundleOptions(entryPoints, OUT_DIR))
  const outputs = result.metafile.outputs
  const starts = new Map(Object.keys(outputs).map((key) => [resolve(WEB, key), resolve(WEB, key)]))
  const rows = []
  for (const [name, route] of Object.entries(routeOf)) {
    const start = [...starts.keys()].find((key) => key.endsWith(`/${name}.js`))
    if (!start) continue
    rows.push({ route, page: pageOf[name], start, bytes: firstLoadBytes(start, outputs) })
  }
  rows.sort((a, b) => b.bytes - a.bytes)
  return { rows, outputs, esbuildVersion: esbuild.version }
}

function parseArgs(argv) {
  const args = { route: null, top: 20, json: false, samples: null }
  for (let index = 0; index < argv.length; index += 1) {
    const flag = argv[index]
    if (flag === '--json') args.json = true
    else if (flag === '--route') args.route = argv[(index += 1)]
    else if (flag === '--top') args.top = Number(argv[(index += 1)])
    else if (flag === '--samples') args.samples = argv[(index += 1)].split(',').filter(Boolean)
  }
  return args
}

async function main(argv) {
  const args = parseArgs(argv)
  const { rows, outputs, esbuildVersion } = await measure()
  if (!rows.length) throw new Error('no routes measured')
  const median = rows[Math.floor(rows.length / 2)]
  let target = median
  if (args.route) {
    target = rows.find((row) => row.route === args.route)
    if (!target) {
      const near = rows
        .filter((row) => row.route.includes(args.route.replace(/^\//, '').split('/')[0]))
        .slice(0, 5)
        .map((row) => row.route)
      throw new Error(
        `route ${args.route} was not measured.${near.length ? ` Nearby: ${near.join(', ')}` : ''}`,
      )
    }
  }
  const breakdown = domainBreakdown(outputs, target.start)
  const packages = packageBuckets(outputs, target.start)
  if (!args.json) {
    console.log(`--- who owns the bytes on ${target.route} (top 20)`)
    for (const row of packages.slice(0, 20)) {
      console.log(`  ${kbf(row.bytes).padStart(9)}  ${row.name}  (${row.modules} module(s))`)
    }
  }
  const symbolMap = symbolDomains()
  const samples = (
    args.samples ?? ['/contrasting', '/review', '/settings/privacy', '/p', '/notes']
  ).filter((route) => rows.some((row) => row.route === route))
  if (!samples.includes(target.route)) samples.unshift(target.route)

  const namedBy = new Map()
  const perRoute = []
  for (const route of samples) {
    const row = rows.find((entry) => entry.route === route)
    const named = namedDomains(row.page, symbolMap)
    for (const domain of named.domains) {
      if (!namedBy.has(domain)) namedBy.set(domain, new Set())
      namedBy.get(domain).add(route)
    }
    let used = 0
    for (const [domain, bytes] of breakdown.domains) {
      if (named.domains.has(domain)) used += bytes
    }
    perRoute.push({
      route,
      bytes: row.bytes,
      symbols: named.symbols,
      unresolved: named.unresolved,
      domains: named.domains.size,
      namedBytes: used,
      unnamedBytes: breakdown.core - used,
    })
  }

  if (args.json) {
    console.log(
      JSON.stringify(
        {
          esbuild: esbuildVersion,
          route: target.route,
          routeBytes: target.bytes,
          core: breakdown.core,
          catalogs: breakdown.catalogs,
          nonCatalog: breakdown.nonCatalog,
          domains: breakdown.domains.map(([domain, bytes]) => ({
            domain,
            bytes,
            namedBy: [...(namedBy.get(domain) ?? [])],
          })),
          sampledRoutes: perRoute,
        },
        null,
        2,
      ),
    )
    return
  }

  console.log(
    `route ${target.route} ${kbf(target.bytes)} (${rows.length} routes measured, esbuild ${esbuildVersion})`,
  )
  console.log(
    `core on it ${kbf(breakdown.core)} across ${breakdown.domains.length} domains: catalogs ${kbf(
      breakdown.catalogs,
    )}, other domains ${kbf(breakdown.nonCatalog)}`,
  )
  console.log(`--- core domains by client bytes on ${target.route} (top ${args.top})`)
  for (const [domain, bytes] of breakdown.domains.slice(0, args.top)) {
    const named = namedBy.get(domain)?.size ?? 0
    console.log(
      `  ${kbf(bytes).padStart(9)}  ${domain}  named by ${named} of ${perRoute.length} sampled routes`,
    )
  }
  const tail = breakdown.domains.slice(args.top)
  if (tail.length) {
    const tailBytes = tail.reduce((sum, [, bytes]) => sum + bytes, 0)
    console.log(`  ${kbf(tailBytes).padStart(9)}  ${tail.length} further domains (tail)`)
  }
  console.log('--- how much of core each route actually names')
  for (const row of perRoute) {
    console.log(
      `  ${row.route}  route ${kbf(row.bytes)}; names ${row.symbols} core symbols from ${row.domains} of ${breakdown.domains.length} domains (${kbf(row.namedBytes)} of core); core it never names ${kbf(row.unnamedBytes)}${row.unresolved ? `; ${row.unresolved} symbols not found in the core source` : ''}`,
    )
  }
}

const invokedDirectly =
  process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (invokedDirectly) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(`route-bytes-domains: ${error.message}`)
    process.exit(1)
  })
}
