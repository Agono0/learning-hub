#!/usr/bin/env node
/**
 * Which mutating handlers write without a row, resolved per write rather than per import.
 *
 * `apps/web/tests/workspace-audit-coverage.test.ts` counts a handler as covered when it, or a module
 * one hop away, contains an `appendAuditEvent(` call. That is a count of imports, not of writes: a
 * handler is covered there because it imports `@/lib/api`, which audits something else entirely.
 *
 * This script asks the narrower question. For each mutating handler it resolves the `@learning-hub/db`
 * symbols whose names begin with a write verb, then asks of each symbol whether its own body appends a
 * row - or reaches a function that does, followed transitively inside `packages/db` and cycle-safe,
 * with `writeAudit(` counted because it is the wrapper every workspace writer goes through. A handler
 * whose write set has no audited member is a gap.
 *
 * It is a measurement, not a gate: it prints, and exits 0 whatever it finds. The static limits are
 * worth stating because they decide what the number means:
 *
 *   - an audit call made through an `apps/web` helper other than `writeAudit(` is not seen;
 *   - a call that crosses a package boundary is not followed;
 *   - a write made through a raw handle in a handler counts as unaudited unless that same file
 *     appends a row.
 *
 * So its number is an upper bound on gaps, and a family listed here is a question, not a verdict.
 *
 * Run: node scripts/audit-per-call-census.mjs [--json]
 */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const WEB = join(REPO, 'apps', 'web')
const REGISTRY = join(WEB, 'src', 'hub', 'handlers-registry.ts')
const DB_SRC = join(REPO, 'packages', 'db', 'src')

const MUTATING = ['POST', 'PATCH', 'PUT', 'DELETE']
const WRITE_VERBS = [
  'create', 'update', 'delete', 'set', 'save', 'revoke', 'grant', 'remove', 'record', 'purge',
  'prune', 'wipe', 'rotate', 'add', 'put', 'upsert', 'mark', 'link', 'unlink', 'transfer', 'accept',
  'invite', 'settle', 'void', 'correct', 'restore', 'attach', 'detach',
]

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry)
    if (statSync(path).isDirectory()) walk(path, out)
    else if (path.endsWith('.ts')) out.push(path)
  }
  return out
}

/** Every exported function or const in `packages/db/src`, with the body it owns. */
const SYMBOLS = new Map()
const SYMBOL_FILE = new Map()
for (const file of walk(DB_SRC)) {
  const source = readFileSync(file, 'utf8')
  for (const match of source.matchAll(/export\s+(?:async\s+)?(?:function|const)\s+(\w+)/g)) {
    const start = match.index ?? 0
    const next = source.indexOf('\nexport ', start + 1)
    if (!SYMBOLS.has(match[1])) {
      SYMBOLS.set(match[1], source.slice(start, next === -1 ? source.length : next))
      SYMBOL_FILE.set(match[1], relative(DB_SRC, file))
    }
  }
}

const auditedMemo = new Map()
function audited(name, seen = new Set()) {
  if (auditedMemo.has(name)) return auditedMemo.get(name)
  if (seen.has(name)) return false
  seen.add(name)
  const body = SYMBOLS.get(name)
  if (body === undefined) return false
  if (body.includes('appendAuditEvent(') || body.includes('writeAudit(')) {
    auditedMemo.set(name, true)
    return true
  }
  for (const call of body.matchAll(/(?<![\w.$])(\w+)\s*\(/g)) {
    const callee = call[1]
    if (callee !== name && SYMBOLS.has(callee) && audited(callee, seen)) {
      auditedMemo.set(name, true)
      return true
    }
  }
  auditedMemo.set(name, false)
  return false
}

/** The family a write belongs to: the db module that exports it, without the extension. */
function familyOf(symbol) {
  const file = SYMBOL_FILE.get(symbol)
  if (!file) return 'unknown'
  return file.replace(/^repos\//, '').replace(/\.ts$/, '')
}

const registrySource = readFileSync(REGISTRY, 'utf8')
const aliases = new Map()
for (const match of registrySource.matchAll(/import\s+\*\s+as\s+(\w+)\s+from\s+'([^']+)'/g)) {
  const base = resolve(dirname(REGISTRY), match[2])
  for (const candidate of [`${base}.ts`, join(base, 'index.ts')]) {
    if (statSync(candidate, { throwIfNoEntry: false })?.isFile()) {
      aliases.set(match[1], candidate)
      break
    }
  }
}
const handlers = []
for (const match of registrySource.matchAll(/add\('([^']+)',\s*(\w+)\)/g)) {
  const file = aliases.get(match[2])
  if (file) handlers.push({ name: match[1], file })
}

const gaps = []
for (const handler of handlers) {
  const source = readFileSync(handler.file, 'utf8')
  if (!MUTATING.some((m) => new RegExp(`export\\s+(?:const|async\\s+function|function)\\s+${m}\\b`).test(source)))
    continue
  const imported = []
  for (const match of source.matchAll(
    /import\s+(?:type\s+)?\{([^}]+)\}\s+from\s+'(@learning-hub\/db[^']*)'/g,
  )) {
    for (const raw of match[1].split(',')) {
      const name = raw.trim().split(/\s+as\s+/)[0].trim()
      if (name) imported.push(name)
    }
  }
  const writes = imported.filter((name) => WRITE_VERBS.some((verb) => name.startsWith(verb)))
  const rawWrite = /\.\s*(?:insert|update|delete)\s*\(/.test(source)
  if (writes.length === 0 && !rawWrite) continue
  const unaudited = writes.filter((name) => !audited(name))
  if (rawWrite && !source.includes('appendAuditEvent(') && !source.includes('writeAudit(')) {
    unaudited.push('<raw handle write>')
  }
  if (unaudited.length === 0) continue
  gaps.push({
    handler: handler.name,
    unaudited: [...new Set(unaudited)].sort(),
    families: [...new Set(unaudited.map((name) => (name.startsWith('<') ? 'raw' : familyOf(name))))].sort(),
  })
}

const byFamily = {}
for (const gap of gaps) for (const family of gap.families) byFamily[family] = (byFamily[family] ?? 0) + 1

if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ handlers: gaps.length, byFamily, gaps }, null, 2))
} else {
  console.log(`handlers whose writes append no row: ${gaps.length}`)
  console.log('by write family:')
  for (const [family, count] of Object.entries(byFamily).sort((a, b) => b[1] - a[1])) {
    console.log(`  ${String(count).padStart(3)}  ${family}`)
  }
}
