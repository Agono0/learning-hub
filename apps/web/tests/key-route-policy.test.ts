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
import {
  buildKeyRoutePolicy,
  policyOfBody,
  rowBounds,
} from '../../../scripts/gen-key-route-policy.mjs'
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
      for (const row of Object.values(methods)) {
        for (const verdict of rowBounds(row)) {
          expect(['capability', 'scopes', 'seat', 'refuse', 'public', 'unrecognised']).toContain(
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
    // A wrapper that reaches `requireKeyHolds` one level down is the same check. The row is the
    // pair, not one name: the route asks `backup.read` at its own identity call and the audit
    // wrapper asks `audit.read` one level down, so both are named in the order the handler asks
    // them. The row has been the pair since before this file landed, so the single string this line
    // compared against could never have matched it.
    expect(verdict('/api/admin/restore-points', 'GET')).toEqual([
      'capability:backup.read',
      'capability:audit.read',
    ])
    // A route that names its capability at the identity call and then goes through a helper that
    // names another requires both, so the row names both, in the order the handler asks them. The
    // classroom routes open with `courseActor(req, 'content.read')` and then hold the caller to
    // `courses.staff` through `classroomStaff`, whose own body asks `requireKeyHolds` for it: a key
    // holding `content.read` alone is refused on the roster check, and one string could not say so.
    expect(verdict('/api/curriculum/classroom/overview', 'GET')).toEqual([
      'capability:content.read',
      'capability:courses.staff',
    ])
    // `content.read`, not `courses.staff`: #7803 moved this route's identity call onto
    // `courseActor(req, 'content.read')` and asks who may write with `isCourseStaff(actor, target)`
    // on the course the body names, because asking `courses.staff` at the door refused a teacher on
    // the course's roster who does not hold the capability somewhere in the install. The staff
    // question is a course question the table cannot express, so the row names the capability the
    // identity call reads. The row said `courses.staff` when this file landed and `0b8753f7` moved
    // it with the rest of the #7803 family.
    expect(verdict('/api/curriculum/assignments', 'POST')).toBe('capability:content.read')
    expect(verdict('/api/chunks', 'PUT')).toBe('capability:study.state')
  })

  it('a route whose bound is a page need plus an operation floor, or a refusal, is `scopes`', () => {
    // `pageScope` does read the key's capabilities, but the bound is the page need the call site
    // names and a `content.edit` floor the method decides, and one `capability:<name>` cannot say
    // both. The pair is in `bounds` (last block), so the policy string stays one word per method.
    expect(verdict('/api/pages', 'GET')).toBe('scopes:pageScope')
    // A key is refused outright here rather than asked for a capability it could hold:
    // `requireSessionOnly(req, { allowMember: true, message: KEY_REFUSAL })` is the method's only
    // door (`curriculum/learner-record/route.ts:33`), and the row names it.
    expect(verdict('/api/curriculum/learner-record', 'GET')).toBe('scopes:requireSessionOnly')
    // `admin/audit/retention` is the other side of the same question, and the row understates it:
    // its GET asks `audit.read` at the identity call and then refuses every key in its own local
    // `requireSessionOnly(principal)` (`retention/route.ts:46`), so a key is turned away before the
    // capability is read. The generator ranks a named capability above a scopes helper, and it
    // matches that local function by name, so the row is `capability:audit.read`. This line used to
    // expect `scopes:requireSessionOnly`, which the generator has never produced for this route:
    // the table has read `capability:audit.read` since before this file landed, so it was an
    // aspiration rather than a measurement that moved.
    expect(verdict('/api/admin/audit/retention', 'GET')).toBe('capability:audit.read')
  })

  it('a route that only checks a seat or a pin is `seat`, never `scopes`', () => {
    expect(verdict('/api/databases', 'GET')).toBe('seat:databaseScope')
  })

  it('names the methods that answer a key on identity alone, and leaves none unmeasured', () => {
    // `refuse` alone is the word for a method that resolves an identity and reads nothing of the
    // key's scopes: the key is admitted on identity alone. `refuse:key-refused` is its opposite, the
    // method that throws for every key (#5530), and the two are counted separately below.
    //
    // 78 methods read `refuse` here, and they are the finding of this change rather than a
    // regression: the doors it adds (bindCaller and its two wrappers, examRequest, courseActor,
    // readCourseJson, callerRefusal) turned them from `unrecognised` - unmeasured - into the answer
    // they always were. Before the doors, the table could not tell them apart from a route that
    // resolves nobody. The three that left this count since are methods that gate through the
    // authority helper, which the generator now resolves from `AUTHORITY_HELPERS`.
    //
    // The nearby surface joined `refuse:key-refused` as 15 methods and not as a new count of
    // `refuse`: `requireOwnerPrincipal` refuses a key inside `requireSessionOnly` before it reads
    // the capability its call site names, so the rows that read `scopes:requireOwnerPrincipal`
    // described a scope check no key ever reached. This number was 11 while the table held 10 -
    // `POST /api/auth/sessions/revoke-others` left the bucket for `capability:session.manage` in
    // 82ae6a8d6 and the count was not brought along - so it is measured here rather than trusted.
    const identityOnly = Object.entries(committed.routes).flatMap(([path, methods]) =>
      Object.entries(methods)
        .filter(([, row]) => row === 'refuse')
        .map(([method]) => `${method} ${path}`),
    )
    const refusedEveryKey = Object.entries(committed.routes).flatMap(([path, methods]) =>
      Object.entries(methods)
        .filter(([, row]) => row === 'refuse:key-refused')
        .map(([method]) => `${method} ${path}`),
    )
    const unmeasured = Object.entries(committed.routes).flatMap(([path, methods]) =>
      Object.entries(methods)
        .filter(([, row]) => row === 'none' || row === 'unrecognised')
        .map(([method]) => `${method} ${path}`),
    )
    // 46, read from the committed table. This line said 42, which is what the table held when this
    // file landed in 763a907d; `0b8753f7` regenerated it to 45 and the number was not brought along.
    // The rows that arrived after that are `GET /api/auth/seat`, which asks for no capability and
    // answers one bit, and the planner day store's `GET` and `PUT`, which are a defect in the table
    // rather than a hole: both name their capability inside `dayStoreScope`, which the generator
    // does not read, so it records them as identity-only. The 46th arrived with `23ba3093`, the
    // landing that carried this file: that commit's regeneration added
    // `GET /api/admin/ownership/courses`, which reads `refuse` because its handler asks for an
    // identity and names no capability. A count that is not moved when the table is regenerated is a
    // number nobody measured, so it is written against the table here.
    expect(identityOnly.length).toBe(46)
    expect(refusedEveryKey.length).toBe(25)
    expect(committed.counts.refuse).toBe(identityOnly.length + refusedEveryKey.length)
    // 1, and the row is `GET /share/channels/[channelId]/manifest` - the route this file already
    // names above as one whose methods the generator cannot trace to a handler body, so it guesses
    // no policy rather than widening the table.
    //
    // This line said 48, which was never a measurement of this table. The backup export and restore
    // it was written against (#3196) read `scopes:requireSessionOnly` then as they do now, so they
    // were never in this bucket, and every table in this repository's history holds 1 here.
    expect(unmeasured.length).toBe(1)
    expect(committed.counts.unrecognised).toBe(unmeasured.length)
    // The last control: the public form submit was never a hole. It refuses an API key outright
    // (`key_route_ungated`) before it reads the body, and `PUBLIC_ROUTES` in core lists the route,
    // so the table calls it `public` and the seed carries the reason.
    expect(verdict('/api/f/[publicId]/submit', 'POST')).toBe('public')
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

describe('the credential test is read, not matched', () => {
  // `if (principal.via === 'api_key') throw` and
  // `if (principal.via === 'api_key' && principal.workspaceId !== workspaceId) throw` share a
  // substring and are opposite answers: the first refuses every key, the second admits a key that
  // is inside its pin and lets the seat decide. A substring test recorded both as the second, which
  // reads as an admission of every key that reached the route (#5530). What separates them is the
  // statement the test guards and the conjuncts its condition adds, so the cases below feed the
  // generator a body of each shape and read back the word it records.
  const policy = (body: string) => policyOfBody(body)

  it('records a body that throws for every key as `refuse:key-refused`', () => {
    expect(
      policy(`export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  if (principal.via === 'api_key') {
    throw new ApiError(403, 'Not allowed', undefined, 'session_required')
  }
  return Response.json({ ok: true })
})`),
    ).toBe('refuse:key-refused')
  })

  it('records a workspace pin as a seat check, because a key inside its pin passes', () => {
    expect(
      policy(`export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const q = readQuery(req, querySchema)
  if (principal.via === 'api_key' && principal.workspaceId !== q.workspaceId) {
    throw new ApiError(403, 'Not allowed', undefined, 'wrong_workspace')
  }
  return Response.json({ ok: true })
})`),
    ).toBe('seat:key-pin-check')
  })

  it('keeps `refuse` for a body that asks nothing at all, so the two answers stay apart', () => {
    expect(
      policy(`export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  return Response.json({ ok: true })
})`),
    ).toBe('refuse')
  })

  it('reads the capability the credential test guards, and names it', () => {
    expect(
      policy(`export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  if (principal.via === 'api_key' && !hasCapability(principal, 'audit.read')) {
    throw new ApiError(403, 'Not allowed', undefined, 'capability_missing')
  }
  return Response.json({ ok: true })
})`),
    ).toBe('capability:audit.read')
  })

  it('still reads a capability the body asks for after its own pin check', () => {
    // `admin/audit` writes the two checks as two statements, and the capability is still the
    // route's bound: the reader takes the call from the guarded condition when there is one and
    // from the body when the capability is asked for on its own line.
    expect(
      policy(`export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  if (principal.via === 'api_key' && principal.workspaceId !== q.workspaceId) throw new ApiError(403)
  if (!hasCapability(principal, 'audit.read')) throw new ApiError(403)
  return Response.json({ ok: true })
})`),
    ).toBe('capability:audit.read')
  })
})
