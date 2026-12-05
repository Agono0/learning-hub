#!/usr/bin/env node
/**
 * The hub worker runs in the browser: it is spawned as a Web Worker from `lib/transport.ts`. So
 * every module its import graph reaches is compiled for the browser, and a `node:` builtin anywhere
 * in that graph is a bundling failure, not a runtime one. This walk fails on the first one.
 *
 * The premise it enforces is the one `hub/handlers-registry.ts` states in a comment and nothing
 * checked: the handlers the worker loads are runtime-neutral. A handler that imports a builtin is
 * not neutral, and until this check existed the way you found out was a dev server that would not
 * start (`node:dgram` from the nearby transport, `node:dns` from the pinned fetch).
 *
 *   node scripts/check-hub-boundary.mjs            report and exit 1 on any builtin
 *   node scripts/check-hub-boundary.mjs --list     report the graph size, always exit 0
 */
import { readFileSync, existsSync, statSync } from 'node:fs'
import { dirname, join, resolve, relative } from 'node:path'

const repo = resolve(dirname(new URL(import.meta.url).pathname), '..')
const entry = join(repo, 'apps/web/src/hub/worker.ts')
const listOnly = process.argv.includes('--list')

const aliases = [
  [/^@\/(.*)$/, (m) => join(repo, 'apps/web/src', m[1])],
  [/^@learning-hub\/core\/(.*)$/, (m) => join(repo, 'packages/core/src', m[1])],
  [/^@learning-hub\/core$/, () => join(repo, 'packages/core/src/index.ts')],
  [/^@learning-hub\/db\/(.*)$/, (m) => join(repo, 'packages/db/src', m[1])],
  [/^@learning-hub\/db$/, () => join(repo, 'packages/db/src/index.ts')],
]

const EXTENSIONS = ['.ts', '.tsx', '.mts', '.js', '.jsx', '/index.ts', '/index.tsx']

function resolveSpecifier(spec, fromFile) {
  if (spec.startsWith('node:')) return { builtin: spec }
  if (spec.startsWith('.')) {
    const base = resolve(dirname(fromFile), spec)
    for (const ext of EXTENSIONS)
      if (existsSync(base + ext) && statSync(base + ext).isFile()) return { file: base + ext }
    if (existsSync(base) && statSync(base).isFile()) return { file: base }
    return { missing: spec }
  }
  for (const [pattern, build] of aliases) {
    const match = spec.match(pattern)
    if (match) {
      const base = build(match)
      for (const ext of EXTENSIONS)
        if (existsSync(base + ext) && statSync(base + ext).isFile()) return { file: base + ext }
      if (existsSync(base) && statSync(base).isFile()) return { file: base }
      return { missing: spec }
    }
  }
  return { external: spec }
}

const IMPORT =
  /(?:^|\n)\s*(?:import|export)[^'"\n]*?from\s*['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]\s*\)|(?:^|\n)\s*import\s*['"]([^'"]+)['"]/g

function importsOf(file) {
  const source = readFileSync(file, 'utf8')
  const found = []
  for (const match of source.matchAll(IMPORT)) {
    const spec = match[1] ?? match[2] ?? match[3]
    if (spec) found.push(spec)
  }
  return found
}

const seen = new Map()
const queue = [[entry, []]]
const builtins = []
let missing = 0
let externals = 0

while (queue.length > 0) {
  const [file, chain] = queue.pop()
  if (seen.has(file)) continue
  seen.set(file, chain)
  for (const spec of importsOf(file)) {
    const resolved = resolveSpecifier(spec, file)
    if (resolved.builtin) {
      builtins.push({ spec: resolved.builtin, file, chain: [...chain, file] })
      continue
    }
    if (resolved.missing) {
      missing++
      continue
    }
    if (resolved.external) {
      externals++
      continue
    }
    if (!seen.has(resolved.file)) queue.push([resolved.file, [...chain, file]])
  }
}

const rel = (p) => relative(repo, p)

if (builtins.length === 0) {
  console.log(`hub boundary: ${seen.size} files reachable from ${rel(entry)}, no node: builtins`)
  process.exit(0)
}

console.error(`hub boundary: ${builtins.length} node: builtin(s) reachable from ${rel(entry)}`)
for (const hit of builtins) {
  const chain = hit.chain.map(rel).join(' -> ')
  console.error(`  ${hit.spec}`)
  console.error(`    imported by ${rel(hit.file)}`)
  if (chain) console.error(`    chain ${chain}`)
}
if (listOnly) process.exit(0)
process.exit(1)
