/**
 * Which routes answer an API key on identity alone, and which read the key's own scopes.
 *
 * `requirePrincipal` admits a key by resolving who is asking. Unless the call names a capability, or
 * the handler calls a helper that reads the key's scopes or refuses it, the key is then treated as
 * its owner: the owner's seat decides the rest, and the scopes the key was minted with bound nothing.
 * That is the finding these tests keep measured.
 *
 * The table is generated from the handlers (`scripts/gen-key-route-policy.mjs`), not kept by hand,
 * so a route added tomorrow is classified the moment it exists. This test regenerates it and
 * compares: a route whose policy changed without the file being rewritten fails here instead of
 * shipping. The classification is deliberately not a baseline of "known bad" routes to shrink: the
 * file records what each route's code does today, and the counts below are read from it.
 */
import { describe, expect, it } from 'vitest'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildKeyRoutePolicy } from '../../../scripts/gen-key-route-policy.mjs'
import policy from '@/lib/key-route-policy.json'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '../../..')
const committed = policy as unknown as {
  counts: Record<string, number>
  routes: Record<string, Record<string, string>>
}

describe('the generated key-route policy is current', () => {
  it('matches what the handlers say today', () => {
    const fresh = buildKeyRoutePolicy(root)
    expect(fresh.counts).toEqual(committed.counts)
    expect(Object.keys(fresh.routes).sort()).toEqual(Object.keys(committed.routes).sort())
    for (const [path, methods] of Object.entries(fresh.routes)) {
      expect(committed.routes[path], path).toEqual(methods)
    }
  })

  it('classifies every app route, and names the two that re-export no handler', () => {
    const fresh = buildKeyRoutePolicy(root)
    expect(fresh.unresolved.sort()).toEqual(['/capture/share-target', '/offline'])
    for (const [path, methods] of Object.entries(fresh.routes)) {
      expect(path.startsWith('/'), path).toBe(true)
      expect(Object.keys(methods).length, path).toBeGreaterThan(0)
      for (const verdict of Object.values(methods)) {
        expect(['capability', 'scopes', 'seat', 'refuse', 'none']).toContain(verdict.split(':')[0])
      }
    }
  })

  it('every /api route re-exports a handler, so the table covers the whole API surface', () => {
    const fresh = buildKeyRoutePolicy(root)
    expect(fresh.unresolved.filter((path) => path.startsWith('/api/'))).toEqual([])
  })
})

describe('the classification matches what the handlers do', () => {
  const verdict = (path: string, method: string) => committed.routes[path]?.[method]

  it('a route that names a capability is `capability`, and names which', () => {
    expect(verdict('/api/decks', 'GET')).toBe('capability:content.read')
    expect(verdict('/api/decks', 'POST')).toBe('capability:content.create')
  })

  it('a route that names its capability through `sourceFor` is `capability`, and names which', () => {
    // The reading family's per-row door (`server/handlers/reading/guard.ts`) takes the capability as
    // its last argument: it 404s a key pinned to another workspace, then asks `mayDo` ->
    // `hasCapability` for the name. The route requires that capability, so the table names it; it
    // must not read as `refuse`, which is the table's word for a key admitted on identity alone.
    expect(verdict('/api/reading/[id]', 'GET')).toBe('capability:content.read')
    expect(verdict('/api/reading/[id]', 'PATCH')).toBe('capability:content.edit')
    expect(verdict('/api/reading/[id]', 'DELETE')).toBe('capability:content.delete')
    expect(verdict('/api/reading', 'DELETE')).toBe('capability:content.delete')
    // The family's own reads and writes name their capability at the identity call now, so they are
    // `capability` for the same reason: the key's own capabilities are read, not only its identity.
    expect(verdict('/api/reading', 'GET')).toBe('capability:content.read')
    expect(verdict('/api/reading', 'POST')).toBe('capability:content.create')
    expect(verdict('/api/reading/[id]', 'PUT')).toBeUndefined()
    // The control: a route that names no capability and calls no capability-taking helper still
    // reads `refuse`, so recognising these calls does not turn a route into a capability check it
    // never made. `discussion/moderate` is refused by a role comparison, which the generator does
    // not read as a capability, and it stays `refuse` until it names one.
    expect(verdict('/api/achievements', 'GET')).toBe('refuse')
    expect(verdict('/api/curriculum/discussion/moderate', 'POST')).toBe('refuse')
  })

  it('a route that names its capability through a helper is `capability`, and names which', () => {
    // `requireKeyHolds(principal, capability)` returns for a session and calls
    // `hasCapability(principal, capability)` for a key (`apps/web/src/lib/auth.ts:175`), so a route
    // that gates through it names a capability. It read `scopes:requireKeyHolds` while the generator
    // classified a helper by its name instead of by the check inside it.
    expect(verdict('/api/access/links', 'POST')).toBe('capability:content.edit')
    expect(verdict('/api/access/links', 'GET')).toBe('capability:content.read')
    // The capability the call site hands the helper, not one baked into it: billing resolves the
    // workspace and asks for `billing.manage` on the routes that move money.
    expect(verdict('/api/billing/settlements', 'POST')).toBe('capability:billing.manage')
    expect(verdict('/api/billing/invoices', 'GET')).toBe('capability:billing.view')
    // A wrapper that reaches `requireKeyHolds` one level down is the same check.
    expect(verdict('/api/admin/restore-points', 'GET')).toBe('capability:audit.read')
    // A capability passed as a constant is followed to its name: `classroomStaff` asks for
    // `COURSE_STAFF_CAPABILITY`, which is `ROUTE_CAPABILITIES.coursesStaff`, which is `courses.staff`.
    expect(verdict('/api/curriculum/classroom/overview', 'GET')).toBe('capability:courses.staff')
    expect(verdict('/api/chunks', 'PUT')).toBe('capability:study.state')
  })

  it('a route whose bound is a page need plus an operation floor, or a refusal, is `scopes`', () => {
    // `pageScope` does read the key's capabilities, but the bound is the page need the call site
    // names and a `content.edit` floor the method decides, and one `capability:<name>` cannot say
    // both.
    expect(verdict('/api/pages', 'GET')).toBe('scopes:pageScope')
    // A key is refused outright here rather than asked for a capability it could hold.
    expect(verdict('/api/admin/audit/retention', 'GET')).toBe('scopes:requireSessionOnly')
  })

  it('a route that only checks a seat or a pin is `seat`, never `scopes`', () => {
    expect(verdict('/api/databases', 'GET')).toBe('seat:databaseScope')
  })

  it('a bare requirePrincipal is `refuse`: the key is admitted on identity alone', () => {
    // `/api/focus` was this control until its handler named `content.read` and `study.state` at the
    // identity call. The committed table already said so while these two assertions still expected
    // `refuse`, which made this file red on main; they point at routes that still name nothing.
    expect(verdict('/api/ambient/presets', 'GET')).toBe('refuse')
    expect(verdict('/api/ambient/presets', 'POST')).toBe('refuse')
  })
})
