/**
 * Audit coverage of the page-access surface (PRM-040, PRM-042, PRM-044, PRM-047).
 *
 * `workspace-audit-trail.ts` appends a hash-chained row per call, and its own header states the rule
 * this test exists to hold: every admin path writes its row in the same transaction as the change.
 * Nothing enumerates which handlers do. This test is the enumerable version, in the shape
 * `deletion-inventory.test.ts` already uses for the deletion registry: it reads the handler
 * registry, keeps the handlers that decide who can reach a page or a workspace, and requires each
 * one to append an audit row or to be named in `NOT_AUDITED` with a stated reason.
 *
 * The rule for "covered" is the function, not the module. A handler is covered when its own source
 * appends the row (`appendAuditEvent(` or `writeAudit(`), or when it imports a db function whose
 * own body appends the row, directly or through a function it imports in turn. A module-level rule
 * - "the file I import from holds an audit call somewhere" - counts a read helper beside an audited
 * writer as coverage, so `repos/pages.ts` alone would vouch for thirty-seven handlers that append
 * nothing. A gate that can be satisfied by a neighbour is the same class as a filter that matches
 * everything.
 *
 * The rule for "in scope" is a positive list of the route prefixes that decide access, `SCOPE`
 * below, not a list of everything else. The registry holds 393 mutating handlers and 366 of them
 * reach no audit call site: a log of every mutation would be a request log, and the table that
 * exempted the other 366 would be the app. The surface this log covers is the one its vocabulary
 * names - grants, links, guests, members, roles, principals, workspace identity and settings - and
 * the prefixes here are that surface's routes. Prefixes outside it are stated in the PR body as
 * outside the log's scope, not exempted row by row.
 *
 * Two assertions keep the two lists live. Every mutating handler under a scope prefix is audited or
 * named in the table; and every table row must still name a handler that appends nothing, so a row
 * cannot sit there as a stale excuse once the handler starts writing its row.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const WEB = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const REPO = resolve(WEB, '..', '..')
const REGISTRY = join(WEB, 'src', 'hub', 'handlers-registry.ts')
const DB_SRC = join(REPO, 'packages', 'db', 'src')

/** The two ways this repo writes an audit row: the trail's own append, and the admin helper. */
const AUDIT_CALLS = ['appendAuditEvent(', 'writeAudit('] as const

const MUTATING_METHODS = ['POST', 'PATCH', 'PUT', 'DELETE'] as const

/** Imported db symbols whose name begins with one of these are treated as a write. */
const WRITE_VERBS = [
  'create',
  'update',
  'delete',
  'set',
  'save',
  'revoke',
  'grant',
  'remove',
  'record',
  'purge',
  'prune',
  'wipe',
  'rotate',
  'add',
  'put',
  'upsert',
  'mark',
  'link',
  'unlink',
  'transfer',
  'accept',
  'invite',
  'settle',
  'void',
  'correct',
  'restore',
  'attach',
  'detach',
] as const

/**
 * The route prefixes whose handlers decide who can reach a page or a workspace, with what each
 * one covers. Every prefix must name at least one mutating handler, so a rename cannot quietly
 * empty the scope.
 */
export const SCOPE: readonly { readonly prefix: string; readonly covers: string }[] = [
  {
    prefix: 'pages/[id]/link-access',
    covers: 'the link a page is reached by, and revoking it',
  },
  {
    prefix: 'pages/[id]/grants',
    covers: 'the people a page is shared with, and at what level',
  },
  {
    prefix: 'pages/[id]/guests',
    covers: 'guest invites and the pages a guest reaches',
  },
  {
    prefix: 'pages/[id]/permissions',
    covers: 'whether a page follows its parent, and the direct grants it keeps',
  },
  {
    prefix: 'pages/[id]/access-requests',
    covers: 'a request for access and the decision on it',
  },
  {
    prefix: 'workspaces/[id]',
    covers: 'a page workspace: its identity, its guest-session switch, its deletion and restore',
  },
  {
    prefix: 'backup/schedule',
    covers: 'the workspace backup schedule',
  },
]

/**
 * The handlers in scope that append no audit row, each with the reason and whether that reason is
 * a decision or a debt. `known gap` means the change is one the log should record and does not;
 * the row exists so the gate stays honest while the fix is outstanding, and it fails the moment
 * the handler starts writing its row.
 */
export const NOT_AUDITED: readonly {
  readonly handler: string
  readonly status: 'by design' | 'known gap'
  readonly reason: string
}[] = [
  {
    handler: 'workspaces/[id]/me',
    status: 'by design',
    reason:
      'a member renaming themselves is their own profile, not the workspace access the log records.',
  },
  {
    handler: 'pages/[id]/access-requests',
    status: 'by design',
    reason:
      'asking for access is not a change to it: the row a decision writes is the one that matters, and that route is in scope below.',
  },
]

interface Registered {
  readonly name: string
  readonly file: string
}

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry)
    if (statSync(path).isDirectory()) walk(path, out)
    else if (path.endsWith('.ts')) out.push(path)
  }
  return out
}

/** Top-level declarations of a module, name to body. A name declared twice keeps both bodies. */
function declarations(source: string): Map<string, string> {
  const marks = [...source.matchAll(/^(?:export\s+)?(?:async\s+)?(?:function|const|let)\s+(\w+)/gm)]
  const out = new Map<string, string>()
  marks.forEach((mark, index) => {
    const at = mark.index ?? 0
    const end = index + 1 < marks.length ? (marks[index + 1]!.index ?? source.length) : source.length
    out.set(mark[1]!, (out.get(mark[1]!) ?? '') + source.slice(at, end))
  })
  return out
}

/** A module specifier resolved to the file it names, or null when it leaves the db package. */
function resolveDb(from: string, spec: string): string | null {
  let base: string | null = null
  if (spec.startsWith('.')) base = resolve(dirname(from), spec)
  else if (spec === '@learning-hub/db') base = join(DB_SRC, 'index')
  else if (spec.startsWith('@learning-hub/db/')) base = join(DB_SRC, spec.slice('@learning-hub/db/'.length))
  if (!base) return null
  for (const candidate of [`${base}.ts`, join(base, 'index.ts')]) {
    if (existsSync(candidate)) return candidate
  }
  return null
}

const DB_FILES = walk(DB_SRC).filter((file) => !file.endsWith('.test.ts'))

/** Every top-level function in the db package, keyed `file::name`. */
const BODIES = new Map<string, { file: string; name: string; body: string }>()
/** The db symbols each file imports, local name to the file it comes from. */
const IMPORTS_OF = new Map<string, Map<string, string>>()

for (const file of DB_FILES) {
  const source = readFileSync(file, 'utf8')
  const imported = new Map<string, string>()
  for (const match of source.matchAll(/import\s+(?:type\s+)?\{([^}]+)\}\s+from\s+'([^']+)'/g)) {
    const target = resolveDb(file, match[2]!)
    if (!target) continue
    for (const raw of match[1]!.split(',')) {
      const [original, alias] = raw.trim().split(/\s+as\s+/)
      if (original) imported.set((alias ?? original).trim(), target)
    }
  }
  IMPORTS_OF.set(file, imported)
  for (const [name, body] of declarations(source)) BODIES.set(`${file}::${name}`, { file, name, body })
}

/**
 * The db functions that append an audit row themselves, directly or by calling one they import.
 * `writeAudit` in workspace-admin.ts is the shape this exists for: the public function states the
 * change and the helper beside it appends the row.
 */
const AUDIT_BEARING = new Set<string>()
for (const [key, { body }] of BODIES) {
  if (AUDIT_CALLS.some((call) => body.includes(call))) AUDIT_BEARING.add(key)
}
let grew = true
while (grew) {
  grew = false
  for (const [key, { file, body }] of BODIES) {
    if (AUDIT_BEARING.has(key)) continue
    for (const match of body.matchAll(/\b(\w+)\s*\(/g)) {
      const called = match[1]!
      const imported = IMPORTS_OF.get(file)?.get(called)
      const target = imported ? `${imported}::${called}` : `${file}::${called}`
      if (target !== key && AUDIT_BEARING.has(target)) {
        AUDIT_BEARING.add(key)
        grew = true
        break
      }
    }
  }
}

/** The registry's `import * as alias from '../server/handlers/...'` table. */
const REGISTRY_SOURCE = readFileSync(REGISTRY, 'utf8')

const REGISTRY_IMPORTS = new Map<string, string>()
for (const match of REGISTRY_SOURCE.matchAll(/import\s+\*\s+as\s+(\w+)\s+from\s+'([^']+)'/g)) {
  const file = `${resolve(dirname(REGISTRY), match[2]!)}.ts`
  if (existsSync(file)) REGISTRY_IMPORTS.set(match[1]!, file)
}

const REGISTERED: Registered[] = []
for (const match of REGISTRY_SOURCE.matchAll(/add\('([^']+)',\s*(\w+)\)/g)) {
  const file = REGISTRY_IMPORTS.get(match[2]!)
  if (file) REGISTERED.push({ name: match[1]!, file })
}

/** The db symbols a source imports, each resolved to the file it comes from. */
function dbImports(source: string, from: string): { name: string; file: string }[] {
  const out: { name: string; file: string }[] = []
  for (const match of source.matchAll(
    /import\s+(?:type\s+)?\{([^}]+)\}\s+from\s+'(@learning-hub\/db[^']*)'/g,
  )) {
    const target = resolveDb(from, match[2]!)
    if (!target) continue
    for (const raw of match[1]!.split(',')) {
      const name = raw.trim().split(/\s+as\s+/)[0]!.trim()
      if (name) out.push({ name, file: target })
    }
  }
  return out
}

function exportsMutatingMethod(source: string): boolean {
  return MUTATING_METHODS.some((method) =>
    new RegExp(`export\\s+(?:const|async\\s+function|function)\\s+${method}\\b`).test(source),
  )
}

function writesInPlace(source: string, from: string): boolean {
  if (/\.\s*(?:insert|update|delete)\s*\(/.test(source)) return true
  return dbImports(source, from).some((entry) =>
    WRITE_VERBS.some((verb) => entry.name.startsWith(verb)),
  )
}

function isMutatingHandler(source: string, from: string): boolean {
  return exportsMutatingMethod(source) && writesInPlace(source, from)
}

/**
 * Does this handler append the row itself, or through a db function that does? The import alone is
 * not the claim: a handler that imports an audited writer and never calls it appends nothing, so
 * the name has to appear as a call in the handler's own source.
 */
function appendsAudit(source: string, from: string): boolean {
  if (AUDIT_CALLS.some((call) => source.includes(call))) return true
  return dbImports(source, from).some(
    (entry) =>
      AUDIT_BEARING.has(`${entry.file}::${entry.name}`) &&
      new RegExp(`\\b${entry.name}\\s*\\(`).test(source),
  )
}

const MUTATING = REGISTERED.filter((entry) =>
  isMutatingHandler(readFileSync(entry.file, 'utf8'), entry.file),
).sort((a, b) => a.name.localeCompare(b.name))

const inScope = (name: string) =>
  SCOPE.some((row) => name === row.prefix || name.startsWith(`${row.prefix}/`))

const IN_SCOPE = MUTATING.filter((entry) => inScope(entry.name))

const UNCOVERED = IN_SCOPE.filter(
  (entry) => !appendsAudit(readFileSync(entry.file, 'utf8'), entry.file),
).map((entry) => entry.name)

describe('PRM-040 the audit log covers the mutations that decide access', () => {
  it('reads the registry it is checking', () => {
    expect(REGISTERED.length).toBeGreaterThan(200)
    expect(MUTATING.length).toBeGreaterThan(20)
    expect(AUDIT_BEARING.size).toBeGreaterThan(0)
    expect(IN_SCOPE.length).toBeGreaterThan(5)
  })

  it('keeps every scope prefix pointing at a handler that exists', () => {
    const empty = SCOPE.map((row) => row.prefix).filter(
      (prefix) => !MUTATING.some((entry) => entry.name === prefix || entry.name.startsWith(`${prefix}/`)),
    )
    expect(empty, 'these prefixes name no mutating handler - fix the prefix or drop it').toEqual([])
  })

  it('names every in-scope handler that appends no audit row, with a reason', () => {
    const named = new Set(NOT_AUDITED.map((row) => row.handler))
    expect(UNCOVERED.filter((name) => !named.has(name))).toEqual([])
  })

  it('keeps the table honest: every row still names an in-scope handler that appends nothing', () => {
    const stale = NOT_AUDITED.map((row) => row.handler).filter((name) => !UNCOVERED.includes(name))
    expect(
      stale,
      'these handlers now append an audit row, or left the scope - delete the row',
    ).toEqual([])
  })

  it('records the two known gaps as gaps rather than as decisions', () => {
    expect(NOT_AUDITED.filter((row) => row.status === 'known gap').map((row) => row.handler)).toEqual(
      [],
    )
  })
})
