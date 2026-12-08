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
  // server/handlers/nearby/access.ts: every nearby route's first statement. requireOwnerPrincipal
  // forwards its options to requirePrincipal (it used to swallow them, so no nearby route had a
  // capability gate at all), and requireOwnerActorId refuses anything that is not a signed-in owner
  // session. Both were invisible to this file until the map named them, which is why nine nearby
  // routes read as unguarded while every one of them answered 401.
  requireOwnerPrincipal: {
    file: 'server/handlers/nearby/access.ts',
    // The session door is `requireSessionOnly` since the api-keys work: it is the one helper that
    // refuses a key, and it calls `requirePrincipal` itself, so the seam is two calls away rather
    // than one. The capability is still checked on the principal that survives that door.
    seam: /function requireOwnerPrincipal[\s\S]*?requireSessionOnly\([\s\S]*?requirePrincipal\(/,
  },
  requireOwnerActorId: {
    file: 'server/handlers/nearby/access.ts',
    // Reads the actor id off `requireOwnerPrincipal`, which is the owner's session or a refusal.
    seam: /function requireOwnerActorId[\s\S]*?requireOwnerPrincipal\(/,
  },
  requireSessionOnly: {
    file: 'server/handlers/api-keys/_session.ts',
    seam: /function requireSessionOnly[\s\S]*?requirePrincipal\(/,
  },
  requireSessionPrincipal: {
    file: 'server/handlers/api-keys/_session.ts',
    seam: /function requireSessionPrincipal(?:(?!\n(?:export|function|const)\s)[\s\S])*?requirePrincipal\(/,
  },
  // study-state.ts used to hold `requireLearner`; since #2848 the study routes call
  // `requirePrincipal` themselves, so there is no helper body here to check. The routes are still
  // covered: `route-principal-posture` credits their import, and `caller-doors` runs the same two
  // steps the route writes out.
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
  // forms/guard.ts: formInScope resolves the principal with the capability the route names, then
  // formScopeFor, which loads the row in the workspace the request names and refuses a caller with
  // no seat in the form's own workspace. Every forms route loads its form through it since the
  // family was rewritten to name the workspace it reads (5400bf85a).
  formInScope: {
    file: 'server/handlers/forms/guard.ts',
    seam: /function formInScope(?:(?!\n(?:export|function|const)\s)[\s\S])*?requirePrincipal\(/,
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
  const guards = new Set([...Object.keys(GUARD_CALLS), ...authGuardHelpers()])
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

/**
 * Every helper `lib/auth` exports that resolves the caller or refuses without one, derived from the
 * module rather than typed out.
 *
 * The map above is hand-written, so a wrapper nobody listed is invisible: `requireOwnerPrincipal` calls
 * `requirePrincipal` and, until it was named, nine nearby routes read as unguarded while every one of
 * them answered 401. The rule here is mechanical, so the next wrapper cannot be missed: an export whose
 * first parameter is a `Request` and whose body reaches a guard, directly or through another export that
 * does, is a guard. `requirePrincipal` and `principalRefusal` are the two seams, the throw and the
 * 401-as-a-Response, and `NOT_GUARDS` names the export the rule would otherwise include, with its reason.
 */
const NOT_GUARDS: Record<string, string> = {
  resolvePrincipal:
    'it resolves a caller and refuses nothing, so a route that only calls it is still open. That is what it is for: a public route may ask who is there without turning anyone away, and the form submit and the shared page both do. Counting it as a guard would have let those two routes pass as guarded while they answer anyone.',
}

function authGuardHelpers(): string[] {
  const auth = code(readFileSync(join(SRC, 'lib/auth.ts'), 'utf8'))
  const bodies = new Map<string, { firstParam: string; body: string }>()
  for (const m of auth.matchAll(
    /^export\s+(?:async\s+)?function\s+([A-Za-z0-9_]+)\s*\(\s*([A-Za-z0-9_]+)\s*[:,)]/gm,
  )) {
    const name = m[1]!
    const body = new RegExp(
      `export\\s+(?:async\\s+)?function\\s+${name}\\s*\\([\\s\\S]*?\\n\\}`,
      'm',
    ).exec(auth)?.[0]
    if (body) bodies.set(name, { firstParam: m[2]!, body })
  }
  const guards = new Set<string>()
  for (const seam of ['requirePrincipal', 'principalRefusal'])
    if (bodies.has(seam)) guards.add(seam)
  for (let grew = true; grew;) {
    grew = false
    for (const [name, { firstParam, body }] of bodies) {
      if (guards.has(name) || NOT_GUARDS[name] || firstParam !== 'req') continue
      // `resolvePrincipal` counts here as a candidate, not as a guard: a wrapper that asks and then
      // refuses is a guard, and one that only asks is not - which is why the resolver itself is the
      // exclusion above rather than a seed.
      if (
        /\b(requirePrincipal|principalRefusal|resolvePrincipal)\(/.test(body) ||
        [...guards].some((g) => new RegExp(`\\b${g}\\(`).test(body))
      ) {
        guards.add(name)
        grew = true
      }
    }
  }
  return [...guards]
}

const publicHandlers = new Map(
  Object.entries(PUBLIC_ROUTES).map(([route, why]) => [handlerKey(route), why]),
)

/**
 * A declared route names the URL, and the two files it can land in name it differently: the handler drops
 * `api/` and the `v1/` version segment (`api/v1/telemetry/crash` is `handlers/telemetry/crash/route.ts`),
 * while the app route keeps both (`app/api/v1/telemetry/crash/route.ts`). Dropping only `api/` produced a
 * key that matched neither file, so a declared route was reported as "declared public but neither a
 * handler nor an app route" and the handler it should have excused was then checked as if it were
 * unguarded. One key per route, computed the same way both checks read it.
 */
function handlerKey(route: string): string {
  return `${route.replace(/^api\//, '').replace(/^v1\//, '')}/route.ts`
}

/**
 * A declared public route is not always a handler: `capture/share-target` is a standalone app route
 * (the installed app's OS share target) that re-exports no handler, so it has no entry under
 * `src/server/handlers` and no handler method to be guarded. The declaration is still right - it
 * answers without a principal, and it says why - so the existence check accepts either place, and
 * the "public means public" check only applies where there is a handler to look at.
 */
const APP = resolve(SRC, '../app')
const isStandaloneRoute = (file: string) => {
  // A declared route keeps its `api/` segment on disk: `api/v1/telemetry/crash` is
  // `app/api/v1/telemetry/crash/route.ts`, while the handler key drops that segment. Looking only at
  // `app/<key>` made every `PUBLIC_BY_DESIGN` declaration invisible and reported the route as
  // "declared public but neither a handler nor an app route".
  for (const candidate of [
    join(APP, 'api', 'v1', file),
    join(APP, 'v1', file),
    join(APP, 'api', file),
    join(APP, file),
  ]) {
    try {
      if (statSync(candidate).isFile()) return true
    } catch {
      // keep looking
    }
  }
  return false
}

const FILES = walk(ROOT)
  .map((p) => relative(ROOT, p).split('\\').join('/'))
  .sort()

describe('route guard enumeration, whole tree', () => {
  it('walks every handler, not a list of families', () => {
    expect(FILES.length).toBeGreaterThan(600)
  })

  it('every declared public route exists and says why', () => {
    for (const [f, why] of publicHandlers) {
      expect(
        FILES.includes(f) || isStandaloneRoute(f),
        `${f} is declared public but is neither a handler nor an app route`,
      ).toBe(true)
      expect(why.length, `${f} needs a reason`).toBeGreaterThan(40)
    }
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

  it('the declaration check and the guard check resolve a declared route to the same file', () => {
    // One route that is served by an app route rather than a handler: the guard test must find it (so
    // it can skip it as declared) and the declaration test must find it too (so the reason is checked
    // against a real file). They used to disagree, and the disagreement is what reported this route as
    // unguarded.
    const key = 'telemetry/crash/route.ts'
    expect(publicHandlers.has(key), `${key} is not excused by its declaration`).toBe(true)
    expect(FILES.includes(key), `${key} is not a handler either`).toBe(true)
    expect(isStandaloneRoute(key), `${key} is declared but no app route answers it`).toBe(true)
  })

  it('a public route has no guard to hide behind: public means public', () => {
    const both = [...publicHandlers.keys()].filter((f) => {
      if (!FILES.includes(f)) return false
      const methods = methodsOf(join(ROOT, f))
      return Object.keys(methods).length > 0 && Object.values(methods).every(Boolean)
    })
    console.error('BOTH=' + JSON.stringify(both))
    expect(both, 'declared public but every method is guarded; drop the public entry').toEqual([])
  })
})
