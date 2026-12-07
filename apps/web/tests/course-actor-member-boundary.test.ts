/**
 * The member boundary of `courseActor`, pinned before it is folded onto the gate (#2848 stage two).
 *
 * `courseActor` passes `allowMember: true`, and that one option is the difference between a member
 * session reaching a curriculum route and being refused `not_owner` before any capability is read
 * (#5163, ruled 2026-12-07). Stage two writes the gate call at each route instead of hiding it in
 * the helper, so this file states what the helper does today and what the written-out form has to
 * keep doing:
 *
 *   - a member session reaches `courseActor(req, 'content.read')`;
 *   - the same member is refused by `requirePrincipal(req, { capability })` with no `allowMember`,
 *     which is the naive fold and the failure this file exists to catch;
 *   - the written-out form, `requirePrincipal(req, { capability, allowMember: true })`, admits that
 *     same member - so the fold is allowed to move the call, not to drop the option;
 *   - an anonymous caller is refused 401 and a key without the capability is refused 403, so the
 *     fold cannot widen the caller set from the other side either.
 *
 * This is the same trap as `requireLearner` (#6891): `requirePrincipal`'s `capability` option asks
 * every principal, and a member session holds no capabilities, so any fold that reaches for it
 * without `allowMember` refuses members that are admitted today.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestMember, type TestMember } from './helpers/member-session'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-course-actor-')), 'course.db')

let auth: typeof import('../src/lib/auth')
let curriculum: typeof import('../src/server/curriculum-identity')
let owner: TestOwner
let member: TestMember

const anon = () => new Request('http://localhost:3000/api/x')

beforeAll(async () => {
  owner = await makeTestOwner()
  member = await makeTestMember()
  auth = await import('../src/lib/auth')
  curriculum = await import('../src/server/curriculum-identity')
})

describe('a member session at the course door', () => {
  it('is admitted by courseActor with content.read', async () => {
    const actor = await curriculum.courseActor(member.request('/api/x'), 'content.read')
    expect(actor.actorId).toBe(member.actorId)
    expect(actor.role).toBeTruthy()
  })

  it('is refused by the naive fold, which is why allowMember cannot be dropped', () => {
    // The failure mode: writing `requirePrincipal(req, { capability })` at the route instead of the
    // gate call the helper makes. It reads as a rename and refuses every member session.
    expect(() =>
      auth.requirePrincipal(member.request('/api/x'), { capability: 'content.read' }),
    ).toThrowError(expect.objectContaining({ status: 403 }))
  })

  it('is admitted by the written-out form, which is what stage two has to write', () => {
    const principal = auth.requirePrincipal(member.request('/api/x'), {
      capability: 'content.read',
      allowMember: true,
    })
    expect(principal.actorId).toBe(member.actorId)
  })

  it('keeps the owner admitted too, so the fold does not narrow the other side', async () => {
    const actor = await curriculum.courseActor(owner.request('/api/x'), 'content.read')
    expect(actor.actorId).toBe(owner.actorId)
  })
})

describe('the other two refusals stay put', () => {
  it('refuses an anonymous caller with 401, not a 400 about a parameter', async () => {
    await expect(
      Promise.resolve().then(() => curriculum.courseActor(anon(), 'content.read')),
    ).rejects.toMatchObject({ status: 401 })
  })

  it('refuses a real key that does not hold the capability', async () => {
    // `capture.rules` is the ability no scope translates to (core/workspace/capabilities.ts), so a
    // real key is refused here whatever it was minted for. `deck:read` would not do: it translates
    // to `content.read`, which is the capability this door asks for.
    const key = mintRestrictedKey(owner, { scopes: ['deck:read'] })
    await expect(
      Promise.resolve().then(() =>
        curriculum.courseActor(
          new Request('http://localhost:3000/api/x', { headers: key.headers }),
          'capture.rules',
        ),
      ),
    ).rejects.toMatchObject({ status: 403, code: 'capability_missing' })
  })
})
