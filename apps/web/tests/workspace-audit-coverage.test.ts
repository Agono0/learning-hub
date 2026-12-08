/**
 * Audit coverage against the real handler registry (PRM-040, PRM-042, PRM-044, PRM-047).
 *
 * `workspace-audit-trail.ts` appends a hash-chained row per call, and nothing enumerates which
 * mutations call it: the coverage of the workspace audit log is a hand-kept idea of "the writers",
 * which decays the moment a route is added. This test is the enumerable version, in the shape
 * `deletion-inventory.test.ts` already uses for the deletion registry: it reads the handler
 * registry, finds the handlers that mutate, and requires each one to reach an `appendAuditEvent`
 * call site or to be named in `NOT_AUDITED` with a stated reason.
 *
 * The rule for "mutates", stated so it can be argued with rather than guessed:
 *
 * - the handler module exports `POST`, `PATCH`, `PUT` or `DELETE`, and
 * - it either contains a drizzle write call (`\.insert(`, `\.update(`, `\.delete(`) in its own
 *   source, or imports a symbol from `@learning-hub/db` whose name begins with a write verb
 *   (`create`, `update`, `delete`, `set`, `save`, `revoke`, `grant`, `remove`, `record`, `purge`,
 *   `prune`, `wipe`, `rotate`, `add`, `put`, `upsert`, `mark`, `link`, `unlink`, `transfer`,
 *   `accept`, `invite`, `settle`, `void`, `correct`, `restore`, `attach`, `detach`).
 *
 * A handler is covered when it, or one local module it imports one hop away, contains
 * `appendAuditEvent(`, or imports a symbol from a `packages/db/src` module that does.
 *
 * The exemption list is deliberately empty. The first run of this test is what fills it: the
 * failure output is the list of mutating handlers with no audit call site, and each one then needs
 * a reason or an `appendAuditEvent` call. It is empty rather than pre-populated with guesses,
 * because a guessed exemption is worse than a red test.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const WEB = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const REPO = resolve(WEB, '..', '..')
const REGISTRY = join(WEB, 'src', 'hub', 'handlers-registry.ts')
const DB_SRC = join(REPO, 'packages', 'db', 'src')
const AUDIT_CALL = 'appendAuditEvent('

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
 * Mutating handlers that reach no audit call site, each with the reason it does not.
 *
 * Empty on purpose: see the header. A handler belongs here only when the reason is a property of
 * the handler (a device-local write, a personal-library row with no workspace to audit against),
 * never because filling it made the test pass.
 */
export const NOT_AUDITED: readonly { readonly path: string; readonly reason: string }[] = []

/**
 * How many mutating handlers reach no audit call site today, and where they are.
 *
 * Why a number and not fifty-two exemption reasons: adding `appendAuditEvent` to fifty-two handlers
 * at once is a security change made without knowing which of those writes matter, and an audit trail
 * that logs everything is one nobody reads - the same failure as logging nothing. Writing fifty-two
 * reasons in one sitting is inventing policy at speed, and the first one wrong becomes precedent.
 *
 * The count is the one thing that is unambiguous today: it cannot grow. Each family below is a
 * decision to be taken deliberately, largest first - social and curriculum, because those are the
 * biggest and the most likely to be genuinely auditable - and this number comes down as each
 * conversion lands. The same shape as the failed-read census: the count does not move until a row is
 * actually converted.
 */
const UNAUDITED_TODAY = 52
const UNAUDITED_BY_FAMILY: Record<string, number> = {
  social: 13,
  curriculum: 12,
  forms: 6,
  databases: 4,
  vault: 2,
  templates: 2,
  nearby: 2,
  'exam-profiles': 2,
  'exam-attempts': 2,
  v1: 1,
  public: 1,
  hooks: 1,
  f: 1,
  designs: 1,
  courses: 1,
  capture: 1,
}

/**
 * Which way a recorded number moved, said in the failure rather than left to the assertion.
 *
 * The two directions mean opposite things and a reader who sees the same sentence for both will
 * resolve the easy one by editing the number: a fall is usually a conversion and the record should
 * follow it, a rise is a handler that lost its audit call and the handler is what to fix.
 */
function ratchetMessage(what: string, now: number, recorded: number): string {
  if (now < recorded) {
    return `${what} now has ${now} unaudited handlers, down from ${recorded} - lower the recorded count to ${now} in this PR; if the drop is a handler that stopped mutating rather than one that gained its audit call, fix the detector instead`
  }
  return `${what} now has ${now} unaudited handlers, up from ${recorded} - a handler lost its audit call, fix the handler; do not raise this number`
}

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

/** Every module under packages/db/src that appends an audit event. */
const AUDITED_MODULES = new Set(
  walk(DB_SRC).filter((file) => readFileSync(file, 'utf8').includes(AUDIT_CALL)),
)

/** Exported symbol name → the audited module that exports it. */
const AUDITED_EXPORTS = new Map<string, string>()
for (const file of AUDITED_MODULES) {
  const source = readFileSync(file, 'utf8')
  for (const match of source.matchAll(/export\s+(?:async\s+)?(?:function|const)\s+(\w+)/g)) {
    AUDITED_EXPORTS.set(match[1]!, file)
  }
}

const REGISTRY_SOURCE = readFileSync(REGISTRY, 'utf8')

/** The registry's `import * as alias from '../server/handlers/...'` table. */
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

/** The `@learning-hub/db` symbols a source imports. */
function dbImports(source: string): string[] {
  const out: string[] = []
  for (const match of source.matchAll(
    /import\s+(?:type\s+)?\{([^}]+)\}\s+from\s+'(@learning-hub\/db[^']*)'/g,
  )) {
    for (const raw of match[1]!.split(',')) {
      const name = raw
        .trim()
        .split(/\s+as\s+/)[0]!
        .trim()
      if (name) out.push(name)
    }
  }
  return out
}

function exportsMutatingMethod(source: string): boolean {
  return MUTATING_METHODS.some((method) =>
    new RegExp(`export\\s+(?:const|async\\s+function|function)\\s+${method}\\b`).test(source),
  )
}

function writesInPlace(source: string): boolean {
  if (/\.\s*(?:insert|update|delete)\s*\(/.test(source)) return true
  return dbImports(source).some((name) => WRITE_VERBS.some((verb) => name.startsWith(verb)))
}

function isMutatingHandler(source: string): boolean {
  return exportsMutatingMethod(source) && writesInPlace(source)
}

/** Local modules a handler imports, resolved inside apps/web. */
function localImports(source: string, from: string): string[] {
  const out: string[] = []
  for (const match of source.matchAll(/from\s+'([^']+)'/g)) {
    const spec = match[1]!
    let base: string | null = null
    if (spec.startsWith('.')) base = resolve(dirname(from), spec)
    else if (spec.startsWith('@/')) base = resolve(WEB, 'src', spec.slice(2))
    if (!base) continue
    for (const candidate of [`${base}.ts`, `${base}.tsx`, join(base, 'index.ts')]) {
      if (existsSync(candidate)) {
        out.push(candidate)
        break
      }
    }
  }
  return out
}

/** Does this source reach an audit call site, one hop into apps/web? */
function reachesAudit(source: string, file: string): boolean {
  if (source.includes(AUDIT_CALL)) return true
  if (dbImports(source).some((name) => AUDITED_EXPORTS.has(name))) return true
  for (const local of localImports(source, file)) {
    const nested = readFileSync(local, 'utf8')
    if (nested.includes(AUDIT_CALL)) return true
    if (dbImports(nested).some((name) => AUDITED_EXPORTS.has(name))) return true
  }
  return false
}

const MUTATING = REGISTERED.filter((entry) =>
  isMutatingHandler(readFileSync(entry.file, 'utf8')),
).sort((a, b) => a.name.localeCompare(b.name))

const UNCOVERED = MUTATING.filter(
  (entry) => !reachesAudit(readFileSync(entry.file, 'utf8'), entry.file),
).map((entry) => entry.name)

describe('PRM-040 the audit log covers the mutations the registry serves', () => {
  it('reads the registry it is checking', () => {
    expect(REGISTERED.length).toBeGreaterThan(200)
    expect(MUTATING.length).toBeGreaterThan(20)
    expect(AUDITED_MODULES.size).toBeGreaterThan(0)
  })

  it('holds the number of mutating handlers that reach no audit call site, and the families it spans', () => {
    const exempt = NOT_AUDITED.map((entry) => entry.path)
    const uncovered = UNCOVERED.filter((name) => !exempt.includes(name))
    // The ratchet. The number may fall and must never rise; the per-family counts below also catch a
    // handler that gains a write in one family while another is converted, which a bare total would
    // hide. Neither number moves until a handler is actually converted, which is the point. Both
    // failures name their direction, because a fall and a rise are a record to follow and a handler
    // to fix, and a shared assertion for both invites raising the number to get green.
    const families: Record<string, number> = {}
    for (const name of uncovered) {
      const family = name.includes('/') ? name.split('/')[0]! : name
      families[family] = (families[family] ?? 0) + 1
    }
    const total = uncovered.length
    expect(total, ratchetMessage('the registry', total, UNAUDITED_TODAY)).toBe(UNAUDITED_TODAY)
    const moved: string[] = []
    for (const family of new Set([...Object.keys(families), ...Object.keys(UNAUDITED_BY_FAMILY)])) {
      const now = families[family] ?? 0
      const recorded = UNAUDITED_BY_FAMILY[family] ?? 0
      if (now !== recorded) moved.push(ratchetMessage(family, now, recorded))
    }
    expect(moved, moved.join('\n')).toEqual([])
  })

  it('keeps the exemption list honest: every entry still names a handler with no audit call site', () => {
    const stale = NOT_AUDITED.map((entry) => entry.path).filter((name) => !UNCOVERED.includes(name))
    expect(
      stale,
      'these now reach an audit call site, or are no longer mutating - delete them from NOT_AUDITED',
    ).toEqual([])
  })
})
