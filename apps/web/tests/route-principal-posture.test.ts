import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { PUBLIC_ROUTES } from '@learning-hub/core'

/**
 * Principal posture (L5c, PRM-080). Every handler file must establish who is asking, or be on the
 * public list. A handler counts as establishing a principal when it imports one of the modules
 * that resolve it. The names of handlers that do neither today are the baseline: the list can
 * only shrink, so a new unguarded route fails here the moment it is added, without touching any
 * existing suite. The full default-deny flip in withRoute is a separate follow-up.
 *
 * Regenerate after closing a route: UPDATE_POSTURE=1 npx vitest run tests/route-principal-posture.test.ts
 */
const here = dirname(fileURLToPath(import.meta.url))
const HANDLERS = resolve(here, '../src/server/handlers')
const BASELINE_FILE = resolve(here, 'fixtures/unguarded-handlers.json')

const ESTABLISHES = [
  /from '@\/lib\/auth'/,
  /from '@\/server\/curriculum-identity'/,
  /from '@\/server\/social\/(identity|write-guard)'/,
  /from '@\/server\/authority'/,
  /\brequirePrincipal\(/,
  /\bresolvePrincipal\(/,
  // The study surfaces (chunks, resurface) ask through requireLearner, which is requirePrincipal
  // with the member seat allowed and the study-state capability checked. The helper was always a
  // real principal check; this list simply did not name its module, so three guarded routes read
  // as unguarded.
  /from '@\/server\/study-state'/,
  // requireWorkspaceOwner is a call, not an import worth trusting: pages/route exports a dozen
  // helpers and only this one resolves the caller, so the call itself is the evidence.
  /\brequireWorkspaceOwner\(/,
  // The exam surfaces (22 routes) go through examRequest, which awaits requirePrincipal and hands
  // back the principal and its workspace; the classroom surfaces (5 routes) go through
  // classroomStaff, which resolves the course actor and then refuses a caller who is not staff.
  // examRequest is the call those 22 routes make; the module path alone misses the ones that import
  // it as './_shared'.
  /\bexamRequest\(/,
  /from '@\/server\/classroom'/,
  // databaseScope is requirePrincipal plus requireWorkspaceMember, and it is the call every database
  // route makes first. databaseAction is not evidence: it only maps DatabaseError to an ApiError.
  /\bdatabaseScope\(/,
  // pageScope is requirePrincipal(allowMember), requireWorkspaceMember and requirePageAccess in one
  // call, and it is what the page and collab handlers ask first. The module path it is imported from
  // ('@/server/handlers/pages/_collab') names no principal, so the call itself is the evidence.
  /\bpageScope\(/,
]

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p, out)
    else if (name === 'route.ts') out.push(relative(HANDLERS, dir).split('\\').join('/'))
  }
  return out.sort()
}

function offenders(): string[] {
  const publicPaths = new Set(Object.keys(PUBLIC_ROUTES).map((r) => r.replace(/^\/?api\//, '')))
  return walk(HANDLERS).filter((route) => {
    if (publicPaths.has(route)) return false
    const src = readFileSync(join(HANDLERS, route, 'route.ts'), 'utf8')
    return !ESTABLISHES.some((re) => re.test(src))
  })
}

describe('principal posture of handlers', () => {
  const now = offenders()
  if (process.env.UPDATE_POSTURE === '1') {
    writeFileSync(BASELINE_FILE, JSON.stringify(now, null, 2) + '\n')
  }
  const baseline = JSON.parse(readFileSync(BASELINE_FILE, 'utf8')) as string[]

  it('has no new handler without a principal that is not public', () => {
    expect(now.filter((r) => !baseline.includes(r))).toEqual([])
  })

  it('drops a handler from the baseline once it is guarded', () => {
    expect(baseline.filter((r) => !now.includes(r))).toEqual([])
  })

  it('keeps the four handlers closed in L5c guarded', () => {
    for (const r of [
      'images/[id]',
      'habits/reminders',
      'habits/session-time',
      'habits/[id]/insights',
    ]) {
      expect(now).not.toContain(r)
    }
  })
})
