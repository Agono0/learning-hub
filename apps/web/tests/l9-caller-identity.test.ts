/**
 * Social and curriculum routes take the actor from the verified principal, never from the
 * request. Real owner credentials (makeTestOwner) go through the real `requirePrincipal`: no
 * credentials is 401, an alias or actor claim that is not the caller is 403, an equal claim is
 * accepted and replaced by the verified value, and a requested `role` is never read.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-l9-id-')), 'i.db')

let owner: TestOwner
let ids: typeof import('../src/server/curriculum-identity')
let social: typeof import('../src/server/social/identity')

beforeAll(async () => {
  owner = await makeTestOwner()
  ids = await import('../src/server/curriculum-identity')
  social = await import('../src/server/social/identity')
  const { updateOnlineIdentity } = await import('@learning-hub/db')
  updateOnlineIdentity({ alias: 'Mona' })
})

const anon = (url = 'http://localhost:3000/api/a') => new Request(url)
const mine = (url = '/api/a') => owner.request(url)

describe('curriculum actor', () => {
  it('is 401 without credentials', async () => {
    await expect(ids.courseActor(anon())).rejects.toMatchObject({ status: 401 })
  })

  it('refuses a body actor that is not the caller and accepts the caller', async () => {
    await expect(ids.bindCourseActor(mine(), { actorId: 'someone-else' })).rejects.toMatchObject({
      status: 403,
    })
    await expect(ids.bindCourseActor(mine(), { by: 'someone-else' })).rejects.toMatchObject({
      status: 403,
    })
    const body = { actorId: owner.actorId, userId: 'a-learner' }
    await ids.bindCourseActor(mine(), body)
    expect(body).toEqual({ actorId: owner.actorId, userId: 'a-learner' })
  })

  it('derives the role from capabilities and ignores the requested one', async () => {
    const body = { actorId: owner.actorId, role: 'other' }
    await ids.bindCourseActor(mine(), body)
    expect(body.role).toBe('publisher')
  })
})

describe('social caller', () => {
  it('is 401 without credentials', async () => {
    await expect(social.callerOf(anon())).rejects.toMatchObject({ status: 401 })
  })

  it('refuses another alias in the body or query and replaces an equal one', async () => {
    await expect(social.bindCaller(mine(), { alias: 'Zed' })).rejects.toMatchObject({ status: 403 })
    const body = { alias: ' Mona ', tutor: 'Zed' }
    await social.bindCaller(mine(), body)
    expect(body).toEqual({ alias: 'Mona', tutor: 'Zed' })
    await expect(social.callerAlias(mine('/api/a?alias=Zed'))).rejects.toMatchObject({
      status: 403,
    })
    await expect(social.callerAlias(mine('/api/a?alias=Mona'))).resolves.toBe('Mona')
    await expect(social.callerAlias(mine())).resolves.toBe('Mona')
  })
})
