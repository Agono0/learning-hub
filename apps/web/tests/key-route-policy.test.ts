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
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildKeyRoutePolicy } from '../../../scripts/gen-key-route-policy.mjs'
import policy from '@/lib/key-route-policy.json'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '../../..')
const committed = policy as unknown as {
  counts: Record<string, number>
  routes: Record<string, Record<string, string>>
  bounds: Record<string, { need: string | null; write: boolean; keyNeeds: string[] | null }>
}

describe('the generated key-route policy is current', () => {
  it('matches what the handlers say today', () => {
    const fresh = buildKeyRoutePolicy(root)
    expect(fresh.counts).toEqual(committed.counts)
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
      for (const verdict of Object.values(methods)) {
        expect(['capability', 'scopes', 'seat', 'refuse', 'public', 'none']).toContain(
          verdict.split(':')[0],
        )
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
    // never made. `/api/achievements` and `curriculum/discussion/moderate` were these two controls
    // until their handlers named `content.read` and `courses.staff` at the identity call, and the
    // `/api/settings/*` routes took the place of those two until they named `settings.read`; the
    // control moves with them, because a control that stops being `refuse` is the change working.
    // It moved once more when `/api/share/plan/view` left `refuse` for `public`: the share token is
    // that route's credential, so it was never the finding this control stands for.
    // The reader's page-order route named nothing until it was given a capability (#5718): it read
    // `refuse` here while a page:read key could reorder a reader's pages on identity alone.
    expect(verdict('/api/reader/documents/[id]/pages/[page]/order', 'GET')).toBe(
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
    expect(verdict('/api/share/plan/view', 'GET')).toBe('public')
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
    // both. The pair is in `bounds` (last block), so the policy string stays one word per method.
    expect(verdict('/api/pages', 'GET')).toBe('scopes:pageScope')
    // A key is refused outright here rather than asked for a capability it could hold.
    expect(verdict('/api/admin/audit/retention', 'GET')).toBe('scopes:requireSessionOnly')
  })

  it('a route that only checks a seat or a pin is `seat`, never `scopes`', () => {
    expect(verdict('/api/databases', 'GET')).toBe('seat:databaseScope')
  })

  it('leaves no `refuse`: the last one refuses a key through the shared helper', () => {
    // `/api/focus`, then `/api/ambient/presets`, then `/api/settings/at-rest`, then the reader's
    // page-order route were this control until their handlers named a capability at the identity
    // call. The public form submit was the last one, and it was never a key admitted on identity
    // alone: it reads the caller with `resolvePrincipal` and refuses a key itself, in the same words
    // `withRoute`'s backstop answers with. That refusal is one call now (`lib/refuse-api-key.ts`),
    // so the generator reads it as the bound it is instead of calling the route ungated, and the
    // ratchet stopped counting it as a new ungated mutating method. Nothing is left for `refuse` to
    // describe, which is what this control stands for.
    expect(committed.counts.refuse).toBe(0)
    expect(verdict('/api/f/[publicId]/submit', 'POST')).toBe('scopes:refuseApiKey')
    expect(verdict('/api/reader/documents/[id]/pages/[page]/order', 'GET')).toBe(
      'capability:content.read',
    )
    expect(verdict('/api/reader/documents/[id]/pages/[page]/order', 'PUT')).toBe(
      'capability:content.edit',
    )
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
        .filter(([, verdict]) => verdict === 'scopes:pageScope')
        .map(([method]) => `${method} ${path}`),
    )
    expect(gated.length).toBeGreaterThan(0)
    for (const key of gated) expect(committed.bounds[key], key).toBeTruthy()
  })
})
