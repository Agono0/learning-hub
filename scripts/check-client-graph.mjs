/**
 * Client-graph guard — run via `npm run check:client-graph`.
 *
 * The core barrel (`packages/core/src/index.ts`) is imported by every web page
 * and by `apps/web` client components, so anything reachable from it through a
 * *static* `import`/`export` is part of the browser graph. This walks that graph
 * and reports the Node-only edges it finds, with the path that reaches them:
 *
 *   1. `@learning-hub/db` — the SQLite/better-sqlite3 package (Node-only).
 *   2. `better-sqlite3` — the native driver itself.
 *   3. `node:*` built-ins — no browser runtime provides them.
 *
 * Static edges fail the run (exit 1). Lazy edges (`await import('…')` inside a
 * function) are printed as a separate list because they ship as async chunks and
 * only load when that path runs — pass `--strict` to fail on those too.
 *
 * Why a script and not a test: this asserts a property we intend to remove
 * (see docs/tech-debt.md TD-14). A test would have to be deleted along with the
 * fix, and the finding would leave with it. The script stays, and the deferred
 * refactor's acceptance criterion is that it exits 0.
 *
 * Usage:
 *   node scripts/check-client-graph.mjs                 # core barrel, static edges fail
 *   node scripts/check-client-graph.mjs --strict        # lazy edges fail unless they are allowed
 *   node scripts/check-client-graph.mjs --entry packages/core/src/media.ts
 *   node scripts/check-client-graph.mjs --json
 *
 * `--strict` is what the runner passes (`check:client-graph`), so a lazy edge is a failure in the
 * place the gate runs (#6289). A deliberate lazy import is not a defect, though: it is a module
 * that has to reach a Node-only package at call time and nowhere earlier. Those are named, one per
 * edge with a reason each, in `scripts/client-graph-lazy-allowlist.json`, and `--strict` fails on
 * a lazy edge the allowlist does not name. An entry the walk no longer finds is printed as stale
 * and does not fail: the reachable set is only known from a run, and a red gate on a line that is
 * merely old is how a baseline stops being read.
 */
import { readFileSync, existsSync, statSync } from 'node:fs'
import { join, dirname, resolve, relative, extname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))

/** Node-only package specifiers (a browser bundle cannot provide these). */
const NODE_ONLY_PACKAGES = new Set(['@learning-hub/db', 'better-sqlite3', 'node:sqlite'])

/** The edges that are allowed to be lazy, each with the reason it is. */
const LAZY_ALLOWLIST = join(root, 'scripts', 'client-graph-lazy-allowlist.json')

/** Import forms we follow. Type-only forms are skipped (they are erased). */
const STATIC_IMPORT_RE = /(?:^|\n)\s*(?:import|export)\s+(?:[^'"()]*?\s+from\s+)?['"]([^'"]+)['"]/g
const DYNAMIC_IMPORT_RE = /(?:^|[^.\w])(?:await\s+)?import\s*\(\s*['"]([^'"]+)['"]\s*\)/g
const TYPE_ONLY_RE = /^\s*(?:import|export)\s+type\b/

/**
 * Remove block and line comments so specifiers quoted inside prose (docs,
 * "imported lazily", example snippets) are not read as edges. `//` preceded by
 * `:` is left alone so `https://` inside a string survives.
 */
export function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1')
}

/** All specifiers a file pulls in, split into static and lazy. */
export function edgesOf(source) {
  const text = stripComments(source)
  const staticSpecs = []
  const dynamicSpecs = []
  for (const m of text.matchAll(STATIC_IMPORT_RE)) {
    // Skip `import type …` / `export type …` statements.
    const lineStart = text.lastIndexOf('\n', m.index ?? 0) + 1
    const statement = text.slice(lineStart, lineStart + 200)
    if (TYPE_ONLY_RE.test(statement)) continue
    // Skip `import { type A, type B } from 'x'` — fully erased by the compiler.
    const clause = statement.slice(0, statement.indexOf('from'))
    const braces = clause.match(/\{([\s\S]*)\}/)
    if (braces && braces[1].split(',').every((p) => p.trim() === '' || /^type\s/.test(p.trim())))
      continue
    staticSpecs.push(m[1])
  }
  for (const m of text.matchAll(DYNAMIC_IMPORT_RE)) {
    // `let fs: typeof import('node:fs')` is a type position, not a runtime edge.
    const before = text.slice(Math.max(0, (m.index ?? 0) - 12), m.index ?? 0)
    if (/typeof\s*$/.test(before)) continue
    dynamicSpecs.push(m[1])
  }
  return { static: staticSpecs, dynamic: dynamicSpecs }
}

/** Resolve a relative specifier to a file on disk, TypeScript-style. */
export function resolveRelative(fromFile, spec) {
  const base = resolve(dirname(fromFile), spec)
  const candidates = extname(base)
    ? [base, base.replace(/\.js$/, '.ts'), base.replace(/\.js$/, '.tsx')]
    : [
        `${base}.ts`,
        `${base}.tsx`,
        `${base}.js`,
        `${base}.mjs`,
        join(base, 'index.ts'),
        join(base, 'index.tsx'),
      ]
  for (const c of candidates) {
    if (existsSync(c) && statSync(c).isFile()) return c
  }
  return null
}

/** True when a bare specifier has no browser runtime. */
export function isNodeOnly(spec) {
  return spec.startsWith('node:') || NODE_ONLY_PACKAGES.has(spec)
}

/**
 * Walk the graph from `entry`. Returns the Node-only edges found, each with the
 * chain of files that reaches it and whether the edge is static or lazy.
 */
export function walk(entryFile) {
  const findings = []
  const found = new Set()
  const seen = new Set()
  const record = (finding) => {
    const key = `${finding.kind}:${finding.chain.join('>')}`
    if (found.has(key)) return
    found.add(key)
    findings.push(finding)
  }
  const queue = [[entryFile]]

  while (queue.length > 0) {
    const chain = queue.shift()
    const file = chain[chain.length - 1]
    if (seen.has(file)) continue
    seen.add(file)

    let source
    try {
      source = readFileSync(file, 'utf8')
    } catch (err) {
      // Dropping the module would drop every finding whose chain runs through it, and the
      // run would then report "no findings" for a graph it never finished walking.
      throw new Error(`check-client-graph: could not read ${file}: ${err.message}`)
    }
    const { static: staticSpecs, dynamic: dynamicSpecs } = edgesOf(source)

    for (const spec of staticSpecs) {
      if (isNodeOnly(spec)) {
        record({ spec, kind: 'static', chain: [...chain, spec] })
        continue
      }
      if (!spec.startsWith('.')) continue
      const next = resolveRelative(file, spec)
      if (next && !seen.has(next)) queue.push([...chain, next])
    }
    for (const spec of dynamicSpecs) {
      if (isNodeOnly(spec)) record({ spec, kind: 'lazy', chain: [...chain, spec] })
    }
  }
  return findings
}

/** Render one finding as a repo-relative `a -> b -> node:fs` line. */
export function formatFinding(finding) {
  return finding.chain
    .map((hop) => (hop.startsWith('.') || hop.startsWith('/') ? relative(root, hop) : hop))
    .join(' -> ')
}

/**
 * The stable identity of a lazy edge: the file that imports, and what it imports. The chain that
 * reaches it is not part of the identity - an intermediate re-export moving is not a new edge.
 */
export function lazyEdgeKey(finding) {
  const from = finding.chain[finding.chain.length - 2]
  if (!from) return `? -> ${finding.spec}`
  const rel = from.startsWith('/') ? relative(root, from) : from
  // A path outside the repo (a fixture) keeps its absolute form, so a test can name it.
  return `${rel.startsWith('..') ? from : rel} -> ${finding.spec}`
}

/** Read the allowlist. A missing file means no lazy edge is allowed. */
export function readLazyAllowlist(path = LAZY_ALLOWLIST) {
  if (!existsSync(path)) return []
  let parsed
  try {
    parsed = JSON.parse(readFileSync(path, 'utf8'))
  } catch (err) {
    console.error(`check-client-graph: could not read ${path}: ${err.message}`)
    process.exit(2)
  }
  return Array.isArray(parsed.entries) ? parsed.entries : []
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2)
  const entryArg = argv.includes('--entry') ? argv[argv.indexOf('--entry') + 1] : null
  const entry = entryArg
    ? resolve(root, entryArg)
    : join(root, 'packages', 'core', 'src', 'index.ts')
  if (!existsSync(entry)) {
    console.error(`check-client-graph: entry not found: ${entry}`)
    process.exit(2)
  }

  const findings = walk(entry)
  const staticFindings = findings.filter((f) => f.kind === 'static')
  const lazyFindings = findings.filter((f) => f.kind === 'lazy')

  const allowlistPath = argv.includes('--allowlist')
    ? resolve(root, argv[argv.indexOf('--allowlist') + 1])
    : LAZY_ALLOWLIST
  const allowed = new Map(
    readLazyAllowlist(allowlistPath).map((e) => [`${e.file} -> ${e.spec}`, e.why ?? '']),
  )
  const allowedLazy = lazyFindings.filter((f) => allowed.has(lazyEdgeKey(f)))
  const unallowedLazy = lazyFindings.filter((f) => !allowed.has(lazyEdgeKey(f)))
  const foundKeys = new Set(lazyFindings.map(lazyEdgeKey))
  const staleEntries = [...allowed.keys()].filter((k) => !foundKeys.has(k))

  if (argv.includes('--json')) {
    console.log(
      JSON.stringify(
        {
          entry: relative(root, entry),
          static: staticFindings.map(formatFinding),
          lazy: lazyFindings.map(formatFinding),
          allowedLazy: allowedLazy.map(lazyEdgeKey),
          unallowedLazy: unallowedLazy.map(lazyEdgeKey),
          staleAllowlistEntries: staleEntries,
        },
        null,
        2,
      ),
    )
  } else {
    console.log(`client graph from ${relative(root, entry)}`)
    if (staticFindings.length === 0) {
      console.log('  static Node-only edges: none')
    } else {
      console.log(`  static Node-only edges (${staticFindings.length}):`)
      for (const f of staticFindings) console.log(`    ${formatFinding(f)}`)
    }
    if (allowedLazy.length > 0) {
      console.log(`  lazy Node-only edges allowed (${allowedLazy.length}):`)
      for (const f of allowedLazy) {
        const key = lazyEdgeKey(f)
        const why = allowed.get(key)
        console.log(`    ${key}${why ? `  - ${why}` : '  - no reason given'}`)
      }
    }
    if (unallowedLazy.length > 0) {
      console.log(
        `  lazy Node-only edges with no allowance (${unallowedLazy.length}, shipped as async chunks):`,
      )
      for (const f of unallowedLazy) console.log(`    ${formatFinding(f)}`)
      console.log(
        `\nName each deliberate lazy edge in ${relative(root, allowlistPath)} with the reason it is\n` +
          'deliberate, or import the package at call time somewhere this walk does not reach.',
      )
    }
    if (staleEntries.length > 0) {
      console.log(
        `  stale allowlist entries (${staleEntries.length}) - the walk no longer finds them, delete:`,
      )
      for (const k of staleEntries) console.log(`    ${k}`)
    }
    if (staticFindings.length > 0)
      console.log(
        '\nA static edge above pulls a Node-only module into the browser graph.\n' +
          'See docs/tech-debt.md TD-14 for the deferred fix and its trigger.',
      )
  }

  const failing =
    staticFindings.length > 0 || (argv.includes('--strict') && unallowedLazy.length > 0)
  process.exit(failing ? 1 : 0)
}
