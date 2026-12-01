/**
 * Social and curriculum routes take the actor from the verified principal, never from the
 * request. The principal comes from the identity lane's `@/lib/auth`; here it is a test double
 * for that module only, so these tests prove how this lane uses it: 401 passes through, an
 * alias or actor claim that is not the caller is a 403, an equal claim is accepted and replaced
 * by the verified value, and a request `role` is never read.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { signInAs, signOut } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-l9-id-')), 'i.db')

vi.mock('@/lib/auth', async () => (await import('./helpers/principal')).authDouble())

const req = (url = 'http://x/api/a') => new Request(url)

beforeEach(() => {
  signOut()
})

describe('curriculum actor', () => {
  it('is 401 without a principal', async () => {
    const { courseActor } = await import('../src/server/curriculum-identity')
    await expect(courseActor(req())).rejects.toMatchObject({ status: 401 })
  })

  it('refuses a body actor that is not the caller and accepts the caller', async () => {
    const { bindCourseActor } = await import('../src/server/curriculum-identity')
    signInAs({ actorId: 'u1', capabilities: [] })
    await expect(bindCourseActor(req(), { actorId: 'u2' })).rejects.toMatchObject({ status: 403 })
    await expect(bindCourseActor(req(), { by: 'u2' })).rejects.toMatchObject({ status: 403 })
    const body = { actorId: 'u1', userId: 'someone-else' }
    await bindCourseActor(req(), body)
    expect(body).toEqual({ actorId: 'u1', userId: 'someone-else' })
  })

  it('derives the role from capabilities and ignores the requested one', async () => {
    const { bindCourseActor, COURSE_STAFF_CAPABILITY } =
      await import('../src/server/curriculum-identity')
    signInAs({ actorId: 'u1', capabilities: [] })
    const learnerBody = { actorId: 'u1', role: 'publisher' }
    await bindCourseActor(req(), learnerBody)
    expect(learnerBody.role).toBe('learner')
    signInAs({ actorId: 'u1', capabilities: [COURSE_STAFF_CAPABILITY] })
    const staffBody = { actorId: 'u1', role: 'learner' }
    await bindCourseActor(req(), staffBody)
    expect(staffBody.role).toBe('publisher')
  })
})

describe('social caller', () => {
  it('is 401 without a principal', async () => {
    const { callerOf } = await import('../src/server/social/identity')
    await expect(callerOf(req())).rejects.toMatchObject({ status: 401 })
  })

  it('has no handle for an actor that is not the identity owner', async () => {
    const { callerOf } = await import('../src/server/social/identity')
    signInAs({ actorId: 'not-the-owner', capabilities: [] })
    await expect(callerOf(req())).rejects.toMatchObject({ status: 403 })
  })

  it('refuses another alias in the body or query and replaces an equal one', async () => {
    const { getOnlineIdentity, updateOnlineIdentity } = await import('@learning-hub/db')
    const { bindCaller, callerAlias } = await import('../src/server/social/identity')
    updateOnlineIdentity({ alias: 'Mona' })
    const identity = getOnlineIdentity()
    signInAs({ actorId: identity.userId, capabilities: [] })
    await expect(bindCaller(req(), { alias: 'Zed' })).rejects.toMatchObject({ status: 403 })
    const body = { alias: ' Mona ', tutor: 'Zed' }
    await bindCaller(req(), body)
    expect(body).toEqual({ alias: 'Mona', tutor: 'Zed' })
    await expect(callerAlias(req('http://x/api/a?alias=Zed'))).rejects.toMatchObject({
      status: 403,
    })
    await expect(callerAlias(req('http://x/api/a?alias=Mona'))).resolves.toBe('Mona')
    await expect(callerAlias(req('http://x/api/a'))).resolves.toBe('Mona')
  })
})
