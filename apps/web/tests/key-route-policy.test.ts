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
 *
 * A page bound is the one classification that cannot fit in one word, because a key is judged on the
 * page need and on a write floor at once. `bounds` carries that pair per method, keyed
 * `GET /api/pages`, so `scopes:pageScope` says what the key must hold and not only that something
 * reads it.
 */
import { describe, expect, it } from 'vitest'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildKeyRoutePolicy } from '../../../scripts/gen-key-route-policy.mjs'
import policy from '@/lib/key-route-policy.json'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '../../..')
const committed = policy as unknown as {
  counts: Record<string, number>
  sessionCounts: Record<string, number>
  routes: Record<string, Record<string, { key: string; session: string }>>
  bounds: Record<string, { need: string | null; write: boolean; keyNeeds: string[] | null }>
}

describe('the generated key-route policy is current', () => {
  it('matches what the handlers say today', () => {
    const fresh = buildKeyRoutePolicy(root)
    expect(fresh.counts).toEqual(committed.counts)
    expect(fresh.sessionCounts).toEqual(committed.sessionCounts)
    expect(fresh.bounds).toEqual(committed.bounds)
    expect(Object.keys(fresh.routes).sort()).toEqual(Object.keys(committed.routes).sort())
    for (const [path, methods] of Object.entries(fresh.routes)) {
      expect(committed.routes[path], path).toEqual(methods)
    }
  })

  it('classifies every app route, and names the three that re-export no handler', () => {
    const fresh = buildKeyRoutePolicy(root)
    // `/share/channels/[channelId]/manifest` joined the list after this test was written: it is a
    // route file whose methods the generator cannot trace to a handler body, so the table does not
    // guess a policy for it. Naming it here keeps the exception visible instead of silently
    // widening the table.
    expect(fresh.unresolved.sort()).toEqual([
      '/capture/share-target',
      '/offline',
      '/share/channels/[channelId]/manifest',
    ])
    for (const [path, methods] of Object.entries(fresh.routes)) {
      expect(path.startsWith('/'), path).toBe(true)
      expect(Object.keys(methods).length, path).toBeGreaterThan(0)
      for (const entry of Object.values(methods)) {
        for (const verdict of [entry.key, entry.session]) {
          expect(['capability', 'scopes', 'seat', 'refuse', 'public', 'none']).toContain(
            verdict.split(':')[0],
          )
        }
      }
    }
  })

  it('every /api route re-exports a handler, so the table covers the whole API surface', () => {
    const fresh = buildKeyRoutePolicy(root)
    expect(fresh.unresolved.filter((path) => path.startsWith('/api/'))).toEqual([])
  })
})

describe('the classification matches what the handlers do', () => {
  // Most assertions below are about the older question - what judges a SESSION on that method -
  // because that is what the table said before it split its subject. The key column has its own
  // block after this one, since the two differ on exactly the routes that forced the split.
  const session = (path: string, method: string) => committed.routes[path]?.[method]?.session
  const key = (path: string, method: string) => committed.routes[path]?.[method]?.key

  it('a route that names a capability is `capability`, and names which', () => {
    expect(session('/api/decks', 'GET')).toBe('capability:content.read')
    expect(session('/api/decks', 'POST')).toBe('capability:content.create')
  })

  it('a route that names its capability through `sourceFor` names it, and the key column agrees', () => {
    // The reading family's per-row door (`server/handlers/reading/guard.ts`) takes the capability as
    // its last argument: it 404s a key pinned to another workspace, then asks `mayDo` ->
    // `hasCapability` for the name. These routes also name the capability at the identity call, so
    // both columns agree. The guard alone does not settle the key column: it reads the capability and
    // never marks the key, so a route that calls only the guard is `capability` for a session and
    // `refuse` for a key (`/api/reading/[id]/literature-note`, asserted in the key block below).
    expect(session('/api/reading/[id]', 'GET')).toBe('capability:content.read')
    expect(session('/api/reading/[id]', 'PATCH')).toBe('capability:content.edit')
    expect(session('/api/reading/[id]', 'DELETE')).toBe('capability:content.delete')
    expect(session('/api/reading', 'DELETE')).toBe('capability:content.delete')
    // The family's own reads and writes name their capability at the identity call now, so they are
    // `capability` for the same reason: the key's own capabilities are read, not only its identity.
    expect(session('/api/reading', 'GET')).toBe('capability:content.read')
    expect(session('/api/reading', 'POST')).toBe('capability:content.create')
    expect(session('/api/reading/[id]', 'PUT')).toBeUndefined()
    // The control: a route that names no capability and calls no capability-taking helper still
    // reads `refuse`, so recognising these calls does not turn a route into a capability check it
    // never made. `/api/achievements` and `curriculum/discussion/moderate` were these two controls
    // until their handlers named `content.read` and `courses.staff` at the identity call, and the
    // `/api/settings/*` routes took the place of those two until they named `settings.read`; the
    // control moves with them, because a control that stops being `refuse` is the change working.
    // It moved once more when `/api/share/plan/view` left `refuse` for `public`: the share token is
    // that route's credential, so it was never the finding this control stands for.
    // The reader's page-order route named nothing until it was given a capability (#5718): it read
    // `refuse` here while a page:read key could reorder a reader's pages on identity alone.
    expect(session('/api/reader/documents/[id]/pages/[page]/order', 'GET')).toBe(
      'capability:content.read',
    )
  })

  it('a route whose credential is in the request is `public`, not `refuse`', () => {
    // `GET /api/share/plan/view` calls `resolvePrincipal`, which is why the generator read it as
    // `refuse` - the table's word for a key admitted on identity alone. It needs no identity at all:
    // the token in the address is the whole credential, and a signed-out reader and a key read the
    // same payload (#3478). `public` says that instead, and the seed it comes from is checked
    // against `PUBLIC_ROUTES` in `packages/core/src/permissions/guard.ts`, so the table cannot call a
    // route public that core does not.
    expect(session('/api/share/plan/view', 'GET')).toBe('public')
    // The key column is the other half of the same fact, and it is not `public`: a request that
    // carries a key is refused at the end of the request like any other key nothing marked, while
    // the same request with no credential is served (#6772).
    expect(key('/api/share/plan/view', 'GET')).toBe('refuse')
  })

  it('a route that names its capability through a helper is `capability`, and names which', () => {
    // `requireKeyHolds(principal, capability)` returns for a session and calls
    // `hasCapability(principal, capability)` for a key (`apps/web/src/lib/auth.ts:175`), so a route
    // that gates through it names a capability. It read `scopes:requireKeyHolds` while the generator
    // classified a helper by its name instead of by the check inside it.
    expect(session('/api/access/links', 'POST')).toBe('capability:content.edit')
    expect(session('/api/access/links', 'GET')).toBe('capability:content.read')
    // The capability the call site hands the helper, not one baked into it: billing resolves the
    // workspace and asks for `billing.manage` on the routes that move money.
    expect(session('/api/billing/settlements', 'POST')).toBe('capability:billing.manage')
    expect(session('/api/billing/invoices', 'GET')).toBe('capability:billing.view')
    // A wrapper that reaches `requireKeyHolds` one level down is the same check.
    expect(session('/api/admin/restore-points', 'GET')).toBe('capability:audit.read')
    // A capability passed as a constant is followed to its name: `classroomStaff` asks for
    // `COURSE_STAFF_CAPABILITY`, which is `ROUTE_CAPABILITIES.coursesStaff`, which is `courses.staff`.
    expect(session('/api/curriculum/classroom/overview', 'GET')).toBe('capability:courses.staff')
    expect(session('/api/chunks', 'PUT')).toBe('capability:study.state')
  })

  it('a route whose bound is a page need plus an operation floor, or a refusal, is `scopes`', () => {
    // `pageScope` does read the key's capabilities, but the bound is the page need the call site
    // names and a `content.edit` floor the method decides, and one `capability:<name>` cannot say
    // both. The pair is in `bounds` (last block), so the policy string stays one word per method.
    expect(session('/api/pages', 'GET')).toBe('scopes:pageScope')
    // A key is refused outright here rather than asked for a capability it could hold.
    expect(session('/api/admin/audit/retention', 'GET')).toBe('scopes:requireSessionOnly')
  })

  it('a route that only checks a seat or a pin is `seat`, never `scopes`', () => {
    expect(session('/api/databases', 'GET')).toBe('seat:databaseScope')
  })

  it('leaves no session `refuse`, and the public form submit is public by design', () => {
    // `/api/focus`, then `/api/ambient/presets`, then `/api/settings/at-rest`, then the reader's
    // page-order route were this control until their handlers named a capability at the identity
    // call. The last one, the public form submit, was never a hole: it refuses an API key outright
    // (`key_route_ungated`) before it reads the body, and `PUBLIC_ROUTES` in core already lists the
    // route, so the session column calls it `public` and the seed carries the reason. Nothing is
    // left: no route-method in this tree judges a session on identity alone.
    expect(committed.sessionCounts.refuse).toBe(0)
    expect(session('/api/f/[publicId]/submit', 'POST')).toBe('public')
    // The key column is not the session column: this route refuses every key, so the answer a key
    // gets is still `refuse`, which says no key reaches the method rather than how it is judged.
    expect(key('/api/f/[publicId]/submit', 'POST')).toBe('refuse')
    expect(session('/api/reader/documents/[id]/pages/[page]/order', 'GET')).toBe(
      'capability:content.read',
    )
    expect(session('/api/reader/documents/[id]/pages/[page]/order', 'PUT')).toBe(
      'capability:content.edit',
    )
  })

  it('the key column says what a key gets, which is not what judges a session', () => {
    // A key is refused at the end of the request unless something marked it (`withRoute`,
    // `apps/web/src/lib/api.ts:419`). `sourceFor` reads the capability and never marks, so the
    // literature-note route is the whole case in one line: a session is judged by `content.read`,
    // and no key reaches the method at all.
    expect(session('/api/reading/[id]/literature-note', 'GET')).toBe('capability:content.read')
    expect(key('/api/reading/[id]/literature-note', 'GET')).toBe('refuse')
    // Where something does mark, the key is held to the capability it names: `requireKeyHolds` marks,
    // and so does `requirePrincipal` naming one.
    expect(key('/api/access/links', 'GET')).toBe('capability:content.read')
    expect(key('/api/pages', 'GET')).toBe('scopes:pageScope')
    // A capability named inside a helper, which the table cannot read at the call site, is
    // `capability` with no name rather than `seat`: `databaseScope` hands `row.read`/`row.write` to
    // `requirePrincipal` (`server/handlers/databases/route.ts:99`), which bounds the key and marks
    // it. `seat` in the key column is reserved for a key admitted with nothing named at all, and
    // nothing is in that bucket today - which is the number the successor ratchet measures from
    // zero, so the first mutating route to land there is a finding rather than a raised baseline.
    expect(key('/api/databases', 'GET')).toBe('capability')
    expect(committed.counts.seat).toBe(0)
    // 118 rather than the 116 this branch was cut at: main taught the table to read
    // `requireVaultHistoryScope` (`vault/history/_shared.ts:128`), and the six vault history methods
    // it judges moved from `none` to `capability:vault.read`/`capability:vault.write` in the session
    // column and to `refuse` here, because the helper hands the capability to `requirePrincipal` and
    // never to a key.
    expect(committed.counts.refuse).toBe(118)
  })
})

describe('a page bound says what a key must hold, not only that something reads it', () => {
  const bound = (path: string, method: string) => committed.bounds[`${method} ${path}`]

  it('records the page need the call site names and the floor the operation adds', () => {
    expect(bound('/api/pages', 'GET')).toEqual({
      need: 'content.read',
      write: false,
      keyNeeds: ['content.read'],
    })
    // A write route needs a key that may write whatever the page asked for: `requireKeyCapability`
    // (`apps/web/src/server/handlers/pages/route.ts:234`) adds `KEY_WRITE_CAPABILITY` on top of the
    // declared need.
    expect(bound('/api/pages/[id]/permissions', 'POST')).toEqual({
      need: 'sharing.invite',
      write: true,
      keyNeeds: ['content.read', 'content.edit'],
    })
    // The same call on a read route is judged on the need alone, and a sharing need is judged as
    // `content.read` for a key: that is what `LEGACY_KEY_NEED_FLOOR` does.
    expect(bound('/api/pages/[id]/permissions', 'GET')).toEqual({
      need: 'sharing.invite',
      write: false,
      keyNeeds: ['content.read'],
    })
  })

  it('leaves the bound unnamed where the call site does not write the need', () => {
    // `force ? 'settings.workspace' : 'content.delete'` (`vault/runs/[id]/route.ts:16`): a ternary is
    // not a name the table can read, so it says so instead of picking a branch.
    expect(bound('/api/vault/runs/[id]', 'DELETE')).toEqual({
      need: null,
      write: true,
      keyNeeds: null,
    })
    // The control: a route that names a read need on a write method still gets the floor added, so
    // the two fields are read independently of each other.
    expect(bound('/api/templates', 'POST')).toEqual({
      need: 'content.read',
      write: true,
      keyNeeds: ['content.read', 'content.edit'],
    })
  })

  it('carries a bound for every method the table calls `scopes:pageScope`', () => {
    const gated = Object.entries(committed.routes).flatMap(([path, methods]) =>
      Object.entries(methods)
        .filter(([, entry]) => entry.key === 'scopes:pageScope')
        .map(([method]) => `${method} ${path}`),
    )
    expect(gated.length).toBeGreaterThan(0)
    for (const key of gated) expect(committed.bounds[key], key).toBeTruthy()
  })
})
