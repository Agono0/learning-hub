/**
 * Route guard enumeration over the whole tree.
 *
 * This used to walk a hand-maintained FAMILIES list, so a family nobody listed (capture, reading,
 * sessions) was never checked and the test reported coverage it did not have. It now walks every
 * `route.ts` under src/server/handlers, and for every exported HTTP method requires one of:
 *
 *   - a guard call in the method itself, or in a function in the same file that the method calls;
 *   - the route being declared public in PUBLIC_ROUTES (packages/core/src/permissions/guard.ts),
 *     the one list of public routes, each with its reason;
 *   - for a re-export shim, the same two rules applied to the module it re-exports.
 *
 * It is a static check on source. The behavioural 401 is proven on the real handlers in
 * every-route-requires-a-principal.test.ts, which calls each method with no credentials.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { PUBLIC_ROUTES } from '@learning-hub/core/permissions/guard'

const SRC = resolve(__dirname, '../src')
const ROOT = join(SRC, 'server/handlers')
const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'] as const

/**
 * Calls that resolve the caller or refuse without one. Each name is a function whose own source
 * reaches requirePrincipal or resolvePrincipal; the 'helpers reach the identity seam' test below
 * reads each defining file, so a helper that stops guarding cannot stay on this list.
 */
const GUARD_CALLS: Record<string, { file: string; seam: RegExp }> = {
  requirePrincipal: { file: 'lib/auth.ts', seam: /export function requirePrincipal/ },
  // pages/route.ts: pageScope calls requirePrincipal, then the workspace seat and page access.
  pageScope: {
    file: 'server/handlers/pages/route.ts',
    seam: /function pageScope[\s\S]*?requirePrincipal\(/,
  },
  databaseScope: {
    file: 'server/handlers/databases/route.ts',
    seam: /function databaseScope[\s\S]*?requirePrincipal\(/,
  },
  // social/identity.ts: callerOf calls requirePrincipal; the other three call callerOf first.
  callerOf: {
    file: 'server/social/identity.ts',
    seam: /function callerOf[\s\S]*?requirePrincipal\(/,
  },
  callerAlias: {
    file: 'server/social/identity.ts',
    seam: /function callerAlias[\s\S]*?callerOf\(/,
  },
  bindCaller: { file: 'server/social/identity.ts', seam: /function bindCaller[\s\S]*?callerOf\(/ },
  withSessionAlias: {
    file: 'server/social/identity.ts',
    seam: /function withSessionAlias[\s\S]*?callerOf\(/,
  },
  // curriculum-identity.ts: courseActor calls requirePrincipal; the other two call courseActor.
  courseActor: {
    file: 'server/curriculum-identity.ts',
    seam: /function courseActor[\s\S]*?requirePrincipal\(/,
  },
  bindCourseActor: {
    file: 'server/curriculum-identity.ts',
    seam: /function bindCourseActor[\s\S]*?courseActor\(/,
  },
  readCourseJson: {
    file: 'server/curriculum-identity.ts',
    seam: /function readCourseJson[\s\S]*?courseActor\(/,
  },
  // authority.ts: a 401 with no credential, a 403 without the course-staff capability.
  callerRefusal: {
    file: 'server/authority.ts',
    seam: /function callerRefusal[\s\S]*?resolvePrincipal\(/,
  },
  // course-delete.ts: the guarded delete starts with callerRefusal.
  courseDeleteResponse: {
    file: 'server/course-delete.ts',
    seam: /function courseDeleteResponse[\s\S]*?callerRefusal\(/,
  },
  // Each seam below stops at the next top-level declaration, so a helper that stopped calling
  // requirePrincipal cannot be satisfied by the call in the function that follows it.
  //
  // api-keys/_session.ts: requireSessionPrincipal calls requirePrincipal, then refuses a key (403
  // session_required). The key-management routes call it instead of requirePrincipal on purpose.
  // api-keys/_session.ts: requireSessionOnly calls requirePrincipal and then refuses a key (403
  // session_required), for an own-data route that names no capability to bound a key with. The
  // reader's bookmarks DELETE and preferences/route.ts are its callers.
  requireSessionOnly: {
    file: 'server/handlers/api-keys/_session.ts',
    seam: /function requireSessionOnly[\s\S]*?requirePrincipal\(/,
  },
  requireSessionPrincipal: {
    file: 'server/handlers/api-keys/_session.ts',
    seam: /function requireSessionPrincipal(?:(?!\n(?:export|function|const)\s)[\s\S])*?requirePrincipal\(/,
  },
  // study-state.ts: requireLearner calls requirePrincipal with allowMember, then checks a key's
  // study.state capability. chunks and resurface call it.
  requireLearner: {
    file: 'server/study-state.ts',
    seam: /function requireLearner(?:(?!\n(?:export|function|const)\s)[\s\S])*?requirePrincipal\(/,
  },
  // classroom.ts: classroomStaff calls courseActor (a 401 with no principal), then refuses anyone who
  // is not staff on the course (403 not_staff) or whose role lacks the power (403 role_power). The
  // curriculum/classroom routes call it.
  classroomStaff: {
    file: 'server/classroom.ts',
    seam: /function classroomStaff(?:(?!\n(?:export|function|const)\s)[\s\S])*?courseActor\(/,
  },
  // exam-profiles/_shared.ts: examRequest awaits requirePrincipal and derives the workspace from
  // it. Every exam-attempts, exam-packs and exam-profiles route calls it.
  examRequest: {
    file: 'server/handlers/exam-profiles/_shared.ts',
    seam: /function examRequest(?:(?!\n(?:export|function|const)\s)[\s\S])*?requirePrincipal\(/,
  },
  // nearby/access.ts: requireOwnerPrincipal forwards the route's capability to requirePrincipal,
  // which that file imports as requireSessionPrincipal. Every nearby route is guarded by it, and
  // the map did not know the name, so ten guarded routes read as unguarded for a day.
  requireOwnerPrincipal: {
    file: 'server/handlers/nearby/access.ts',
    seam: /function requireOwnerPrincipal[\s\S]*?requireSessionPrincipal\(/,
  },
  // vault/history/_shared.ts: requireVaultHistoryScope resolves the principal and then the seat it
  // answers for. Same omission as the nearby one, found by the derived check below.
  requireVaultHistoryScope: {
    file: 'server/handlers/vault/history/_shared.ts',
    seam: /function requireVaultHistoryScope[\s\S]*?requirePrincipal\(/,
  },
}

function walk(dir: string, out: string[] = []): string[] {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n)
    if (statSync(p).isDirectory()) walk(p, out)
    else if (n === 'route.ts') out.push(p)
  }
  return out
}

/** Source with comments removed, so a guard named only in a comment does not count. */
function code(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
}

/** Top-level chunks of a module: one per declaration that starts in column 0. */
function chunks(source: string): { name: string; text: string }[] {
  const parts = code(source).split(
    /^(?=(?:export\s+)?(?:async\s+)?(?:function|const|let|class)\s)/m,
  )
  return parts.map((text) => ({
    name: /^(?:export\s+)?(?:async\s+)?(?:function|const|let|class)\s+(\w+)/.exec(text)?.[1] ?? '',
    text,
  }))
}

const callsGuard = (text: string, names: Iterable<string>): boolean =>
  [...names].some((n) => new RegExp(`\\b${n}\\(`).test(text))

/** Methods of a route module with whether each reaches a guard. Follows re-export shims. */
function methodsOf(file: string, seen = new Set<string>()): Record<string, boolean> {
  if (seen.has(file)) return {}
  seen.add(file)
  const source = readFileSync(file, 'utf8')
  const parts = chunks(source)
  // A function in this file counts as a guard when it calls a guard, directly or through another.
  const guards = new Set(Object.keys(GUARD_CALLS))
  for (let grew = true; grew;) {
    grew = false
    for (const c of parts) {
      if (
        c.name &&
        !guards.has(c.name) &&
        !/^(?:export\s+)?const\s+(GET|POST|PUT|PATCH|DELETE)\b/.test(c.text) &&
        callsGuard(c.text, guards)
      ) {
        guards.add(c.name)
        grew = true
      }
    }
  }
  const out: Record<string, boolean> = {}
  for (const c of parts) {
    const m =
      /^export\s+(?:const|(?:async\s+)?function)\s+(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\b/.exec(
        c.text,
      )
    if (m) out[m[1]!] = callsGuard(c.text, guards)
  }
  for (const m of code(source).matchAll(/^export\s*\{([^}]*)\}\s*from\s*'([^']+)'/gm)) {
    const names = m[1]!
      .split(',')
      .map((s) =>
        s
          .trim()
          .split(/\s+as\s+/)
          .pop()!,
      )
      .filter(Boolean)
    const spec = m[2]!
    const target = spec.startsWith('@/') ? join(SRC, spec.slice(2)) : resolve(dirname(file), spec)
    const resolved = [target, `${target}.ts`, join(target, 'route.ts')].find((p) => {
      try {
        return statSync(p).isFile()
      } catch {
        return false
      }
    })
    expect(resolved, `${relative(ROOT, file)} re-exports ${spec}, which must resolve`).toBeTruthy()
    const inner = methodsOf(resolved!, seen)
    for (const n of names)
      if ((METHODS as readonly string[]).includes(n)) out[n] = inner[n] ?? false
  }
  return out
}

const FILES = walk(ROOT)
  .map((p) => relative(ROOT, p).split('\\').join('/'))
  .sort()

/**
 * A declared public route is not always a handler: `capture/share-target` is a standalone app route
 * (the installed app's OS share target) that re-exports no handler, so it has no entry under
 * `src/server/handlers` and no handler method to be guarded. The declaration is still right - it
 * answers without a principal, and it says why - so the existence check accepts either place, and
 * the "public means public" check only applies where there is a handler to look at.
 */
const APP = resolve(SRC, '../app')
const isStandaloneRoute = (file: string) => {
  try {
    return statSync(join(APP, file)).isFile()
  } catch {
    return false
  }
}

/**
 * The handler a public declaration names, resolved rather than string-mangled.
 *
 * A declaration names the URL, and a URL carries segments the handler tree does not:
 * `api/v1/telemetry/crash` is `src/server/handlers/telemetry/crash/route.ts`. The old mapping only
 * dropped the leading `api/`, so every versioned declaration kept its `v1/` segment, matched no
 * handler, and its route was then enumerated as unguarded - a PUBLIC_BY_DESIGN route reported as a
 * hole. A suffix match is accepted only when exactly one handler ends with the declared path, so an
 * invented or ambiguous declaration still fails instead of quietly attaching to a neighbour.
 */
function resolvePublic(route: string): { file: string; how: 'handler' | 'app' } | undefined {
  const direct = `${route.replace(/^api\//, '')}/route.ts`
  if (FILES.includes(direct)) return { file: direct, how: 'handler' }
  const suffix = FILES.filter((f) => direct.endsWith(`/${f}`))
  if (suffix.length === 1) return { file: suffix[0]!, how: 'handler' }
  if (isStandaloneRoute(direct)) return { file: direct, how: 'app' }
  return undefined
}

const declaredPublic = Object.entries(PUBLIC_ROUTES).map(([route, why]) => ({
  route,
  why,
  resolved: resolvePublic(route),
}))
const publicHandlers = new Map(
  declaredPublic.flatMap((d) => (d.resolved ? [[d.resolved.file, d.why] as const] : [])),
)
const unresolvedPublic = declaredPublic.filter((d) => !d.resolved).map((d) => d.route)

/** Every name a file imports `requirePrincipal` under, so an alias is followed, not missed. */
function principalAliases(source: string): string[] {
  const names = ['requirePrincipal']
  for (const m of code(source).matchAll(/import\s*\{([^}]*)\}\s*from\s*'@\/lib\/auth'/g)) {
    for (const part of m[1]!.split(',')) {
      const [orig, alias] = part.trim().split(/\s+as\s+/)
      if (orig?.trim() === 'requirePrincipal' && alias) names.push(alias.trim())
    }
  }
  return names
}

/**
 * Exported helpers outside a route module whose own body reaches the identity seam. A route module
 * is covered by the walk; a shared helper is the thing the hand-written map kept missing.
 */
function helpersReachingTheSeam(): string[] {
  const found: string[] = []
  // Only a helper a route actually calls is a guard the map has to know. A helper nothing calls is
  // not a hole; listing it would grow the map with names that guard nothing.
  const routeSources = walk(ROOT).map((p) => readFileSync(p, 'utf8'))
  const walkServer = (dir: string) => {
    for (const n of readdirSync(dir)) {
      const p = join(dir, n)
      if (statSync(p).isDirectory()) {
        walkServer(p)
        continue
      }
      if (!n.endsWith('.ts') || n === 'route.ts') continue
      const source = readFileSync(p, 'utf8')
      const aliases = principalAliases(source)
      for (const c of chunks(source)) {
        if (!c.name) continue
        if (!/^export\s+(?:async\s+)?(?:function|const)\s/.test(c.text)) continue
        if (callsGuard(c.text, aliases)) found.push(c.name)
      }
    }
  }
  walkServer(SRC)
  const called = (name: string) => routeSources.some((src) => new RegExp(`\\b${name}\\(`).test(src))
  return found.filter(called).sort()
}

describe('route guard enumeration, whole tree', () => {
  it('walks every handler, not a list of families', () => {
    expect(FILES.length).toBeGreaterThan(600)
  })

  it('every declared public route resolves to a handler or an app route, and says why', () => {
    expect(
      unresolvedPublic,
      'declared public, but the declaration resolves to no handler and no app route - a route the enumerator cannot see',
    ).toEqual([])
    for (const [f, why] of publicHandlers) {
      expect(why.length, `${f} needs a reason`).toBeGreaterThan(40)
    }
  })

  it('a versioned public route resolves to the handler the tree holds', () => {
    // api/v1/telemetry/crash is src/server/handlers/telemetry/crash/route.ts. While the mapping kept
    // the v1 segment, this declaration was invisible to the enumerator and its route was reported as
    // having methods with no guard, which was the opposite of the truth.
    expect(resolvePublic('api/v1/telemetry/crash')).toEqual({
      file: 'telemetry/crash/route.ts',
      how: 'handler',
    })
  })

  it('a guard helper the map does not list is a finding, not a silent hole', () => {
    // The map was hand-written, so a helper nobody listed made every route it guards read as
    // unguarded - and the enumerator cannot tell that apart from a real hole. The list is now
    // checked against what the tree actually has: every exported helper outside a route module that
    // reaches the identity seam has to be named here, with its seam.
    const unlisted = helpersReachingTheSeam().filter((name) => !(name in GUARD_CALLS))
    expect(unlisted, 'a helper that resolves the principal must be named in GUARD_CALLS').toEqual(
      [],
    )
  })

  it('every guard helper still reaches the identity seam', () => {
    for (const [name, { file, seam }] of Object.entries(GUARD_CALLS)) {
      expect(seam.test(code(readFileSync(join(SRC, file), 'utf8'))), `${name} in ${file}`).toBe(
        true,
      )
    }
    const auth = code(readFileSync(join(SRC, 'lib/auth.ts'), 'utf8'))
    expect(/function requirePrincipal[\s\S]*?resolvePrincipal\(/.test(auth)).toBe(true)
  })

  it.each(FILES.filter((f) => !publicHandlers.has(f)))('%s guards every method', (f) => {
    const methods = methodsOf(join(ROOT, f))
    expect(Object.keys(methods).length, `${f} exports no HTTP method`).toBeGreaterThan(0)
    const open = Object.entries(methods)
      .filter(([, guarded]) => !guarded)
      .map(([m]) => m)
    expect(open, `${f} has methods with no guard`).toEqual([])
  })

  it('a public route has no guard to hide behind: public means public', () => {
    const both = [...publicHandlers.keys()].filter((f) => {
      if (!FILES.includes(f)) return false
      const methods = methodsOf(join(ROOT, f))
      return Object.keys(methods).length > 0 && Object.values(methods).every(Boolean)
    })
    expect(both, 'declared public but every method is guarded; drop the public entry').toEqual([])
  })
})
