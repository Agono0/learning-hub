/**
 * The doors that settle who is calling, held to one contract (#2848).
 *
 * The issue counted six vocabularies for "who is asking" and found that no grep and no reviewer can
 * tell what a route enforces, because the words a route uses never appear in the route. One function
 * is not the answer: the doors hand back different things (`callerOf` a handle, `databaseScope` a
 * workspace). What they do share is the refusal, and that is what this file pins:
 *
 *   - none of them lets an anonymous request through, and all six refuse it the same way:
 *     401 `auth_required`, not a 400 about a parameter and not a 200 with an empty actor;
 *   - every door that hands the principal back hands back the verified principal;
 *   - each door that names a capability refuses a real key that does not hold it, and the doors that
 *     leave capabilities to the route say so by letting that same key through.
 *
 * `route-principal-posture.test.ts` decides a route is guarded by finding one of these names in its
 * source. That test trusts a name; this one runs the name. A door that stops refusing, or starts
 * handing back something other than the principal, fails here instead of in a review.
 *
 * Real credentials throughout: `makeTestOwner` pairs through the real pairing code and
 * `mintRestrictedKey` mints a real key, so what a door refuses here is a real credential.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ROUTE_CAPABILITIES } from '@learning-hub/core/workspace/capabilities'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { keyWorkspace, mintRestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-caller-doors-')), 'doors.db')

let auth: typeof import('../src/lib/auth')
let social: typeof import('../src/server/social/identity')
let curriculum: typeof import('../src/server/curriculum-identity')
let study: typeof import('../src/server/study-state')
let databases: typeof import('../src/server/handlers/databases/route')

let owner: TestOwner

/** What a study route does at its top since #2848: the gate, then the key-only scope check. */
const studyDoor = (req: Request) => {
  const principal = auth.requirePrincipal(req, { allowMember: true })
  auth.requireKeyHolds(principal, ROUTE_CAPABILITIES.studyState)
  return principal
}

/**
 * One door, and what a route that calls it may rely on having been checked.
 *
 * `hands` is what the route receives back: `principal` is the verified Principal itself, `caller` an
 * object carrying it, and `workspace` only the workspace id, which is the one door that does not give
 * the route the principal back and so cannot answer a capability question at all.
 *
 * `capability` is where the capability check lives: `route-argument` means the route names the
 * capability it needs, `fixed` means the door names one itself, `key-only` means the door checks a
 * fixed capability against a key and leaves a session alone, and `none` means the door settles
 * identity and every capability is the route's business.
 */
interface Door {
  /** The call a route makes; the same name `route-principal-posture.test.ts` matches on. */
  readonly symbol: string
  /** The module a reviewer opens to read the door. */
  readonly module: string
  readonly hands: 'principal' | 'caller' | 'workspace'
  readonly capability: 'route-argument' | 'fixed' | 'key-only' | 'none'
  /** What the door checks, in one line, for the reader who came here instead of opening it. */
  readonly guarantees: string
  readonly probe: (req: Request) => unknown
}

const DOORS: readonly Door[] = [
  {
    symbol: 'requirePrincipal',
    module: 'apps/web/src/lib/auth.ts',
    hands: 'principal',
    capability: 'route-argument',
    guarantees:
      'a session, a key or the in-process mark, refused 401 when there is none; the capability the route names; the workspace the route names for a pinned key',
    probe: (req) => auth.requirePrincipal(req),
  },
  {
    // The study routes (chunks, resurface) write the two steps out at the route since #2848: the
    // gate with the member seat allowed, then the key-only check for `study.state`. The probe runs
    // the same two steps in the same order, because that composition is the contract now.
    symbol: 'requirePrincipal + requireKeyHolds',
    module: 'apps/web/src/server/handlers/chunks/route.ts',
    hands: 'principal',
    capability: 'key-only',
    guarantees:
      'the same identity, a member session allowed, and `study.state` asked of a key and of no session',
    probe: studyDoor,
  },
  {
    symbol: 'databaseScope',
    module: 'apps/web/src/server/handlers/databases/route.ts',
    hands: 'workspace',
    capability: 'none',
    guarantees:
      'the identity, and a seat in the workspace the query names, which for a key means the workspace it was pinned to',
    probe: (req) => databases.databaseScope(req),
  },
  {
    symbol: 'callerOf',
    module: 'apps/web/src/server/social/identity.ts',
    hands: 'caller',
    capability: 'none',
    guarantees:
      'the identity and a handle for it; no capability, because the social routes decide those for themselves',
    probe: (req) => social.callerOf(req),
  },
  {
    symbol: 'courseActor',
    module: 'apps/web/src/server/curriculum-identity.ts',
    hands: 'caller',
    capability: 'route-argument',
    guarantees: 'the identity and the capability the route names, asked of the principal',
    probe: (req) => curriculum.courseActor(req, 'content.read'),
  },
]

const anon = (url = 'http://localhost:3000/api/x') => new Request(url)
const keyed = (headers: Record<string, string>, url = 'http://localhost:3000/api/x') =>
  new Request(url, { headers })

beforeAll(async () => {
  owner = await makeTestOwner()
  auth = await import('../src/lib/auth')
  social = await import('../src/server/social/identity')
  curriculum = await import('../src/server/curriculum-identity')
  study = await import('../src/server/study-state')
  databases = await import('../src/server/handlers/databases/route')
  const { updateOnlineIdentity } = await import('@learning-hub/db')
  updateOnlineIdentity({ alias: 'Mona' })
})

describe('every door refuses an anonymous caller the same way', () => {
  it.each(DOORS)('$symbol answers 401 auth_required', async (door) => {
    await expect(Promise.resolve().then(() => door.probe(anon()))).rejects.toMatchObject({
      status: 401,
      code: 'auth_required',
    })
  })

  it('refuses the identity before it judges a parameter', async () => {
    // `databaseScope` reads `?workspaceId=` and `readCourseId` reads `?courseId=`. A door that
    // validated first would answer 400 and tell an anonymous caller the shape of its parameters, so
    // the refusal has to be an authorization decision and not a validation one.
    await expect(
      Promise.resolve().then(() =>
        databases.databaseScope(anon('http://localhost:3000/api/x?workspaceId=nonsense')),
      ),
    ).rejects.toMatchObject({ status: 401, code: 'auth_required' })
  })
})

describe('every door that hands the principal back hands back the verified one', () => {
  it.each(DOORS.filter((door) => door.hands !== 'workspace'))(
    '$symbol hands back the caller it verified',
    async (door) => {
      const result = (await door.probe(owner.request('/api/x'))) as {
        actorId?: string
        principal?: { actorId?: string }
      }
      expect(result.principal?.actorId ?? result.actorId).toBe(owner.actorId)
    },
  )

  it('databaseScope hands back the workspace id and not the principal', async () => {
    const workspaceId = keyWorkspace(owner)
    expect(await databases.databaseScope(owner.request(`/api/x?workspaceId=${workspaceId}`))).toBe(
      workspaceId,
    )
  })
})

describe('a capability the key does not hold', () => {
  // One real key with a narrow scope set. Every door in the table that asks for a capability this
  // key does not hold must refuse it, and a door that names none must let it through: the split is
  // a rule about doors, not about any one key.
  const pageWrite = () => mintRestrictedKey(owner, { scopes: ['page:write'] })

  it('is refused by every door that asks for one', async () => {
    const key = pageWrite()
    const request = () => keyed(key.headers)
    await expect(
      Promise.resolve().then(() =>
        auth.requirePrincipal(request(), { capability: 'content.read' }),
      ),
    ).rejects.toMatchObject({ status: 403, code: 'capability_missing' })
    await expect(
      Promise.resolve().then(() => curriculum.courseActor(request(), 'content.read')),
    ).rejects.toMatchObject({ status: 403, code: 'capability_missing' })
    await expect(Promise.resolve().then(() => studyDoor(request()))).rejects.toMatchObject({
      status: 403,
      code: 'capability_missing',
    })
  })

  it('is let through by the door that leaves capabilities to the route', async () => {
    const key = pageWrite()
    const caller = await social.callerOf(keyed(key.headers))
    expect(caller.principal.via).toBe('api_key')
    expect(caller.principal.actorId).toBe(owner.actorId)
    expect(caller.alias).toBe('Mona')
  })
})

describe('a capability the key does hold', () => {
  it('is accepted by the same door, and the role comes from the capabilities', async () => {
    // The same rule from the other side: a key whose scopes do translate to the capability a door
    // asks for is accepted by it, and the role comes from the capabilities rather than from the
    // request.
    const key = mintRestrictedKey(owner, { scopes: ['deck:read'] })
    const actor = await curriculum.courseActor(keyed(key.headers), 'content.read')
    expect(actor.actorId).toBe(owner.actorId)
    expect(actor.role).toBe('learner')
  })
})

describe('a session is not a key', () => {
  it('the study gate asks nothing of a session, so the owner passes', () => {
    expect(studyDoor(owner.request('/api/x')).actorId).toBe(owner.actorId)
  })
})

describe('a key stays in the workspace it was made for', () => {
  it('databaseScope refuses a workspace the key is not pinned to', async () => {
    const mine = keyWorkspace(owner)
    const key = mintRestrictedKey(owner, { workspaceId: mine })
    expect(
      databases.databaseScope(
        keyed(key.headers, `http://localhost:3000/api/x?workspaceId=${mine}`),
      ),
    ).toBe(mine)
    const other = keyWorkspace(owner)
    await expect(
      Promise.resolve().then(() =>
        databases.databaseScope(
          keyed(key.headers, `http://localhost:3000/api/x?workspaceId=${other}`),
        ),
      ),
    ).rejects.toMatchObject({ status: 403, code: 'wrong_workspace' })
  })
})
