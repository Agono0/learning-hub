/**
 * The world's avatar row belongs to the caller, not to the constant `'default'`.
 *
 * Every `world/*` route passed the literal `'default'` to the repo, so one row served the whole
 * install: whoever asked, they read and wrote the same avatar, balance, plots and settings. The
 * routes take the principal's actor id now.
 *
 * The assertion is the row's own `userId`: on main it is `'default'` for every caller, and after
 * the fix it is the actor who asked. A write by one actor then reaches that actor's row and no
 * other, which is the part a shared row cannot do.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-world-actor-')), 'wa.db')

let state: typeof import('../src/server/handlers/world/state/route')
let avatar: typeof import('../src/server/handlers/world/avatar/route')
let a: TestOwner
let b: TestOwner

beforeAll(async () => {
  a = await makeTestOwner()
  b = await makeTestOwner({ adoptActorId: 'actor-world-tenant-b' })
  state = await import('../src/server/handlers/world/state/route')
  avatar = await import('../src/server/handlers/world/avatar/route')
})

const read = async (who: TestOwner) => {
  const res = await state.GET(who.request('/api/world/state'))
  expect(res.status).toBe(200)
  return (await res.json()) as { avatar: { userId: string; characterId: string }; balance: number }
}

describe('the world state belongs to the caller', () => {
  it('answers each caller with its own row', async () => {
    expect((await read(a)).avatar.userId).toBe(a.actorId)
    expect((await read(b)).avatar.userId).toBe(b.actorId)
    expect(a.actorId).not.toBe(b.actorId)
  })

  it('keeps one actor\'s write out of the other actor\'s row', async () => {
    const res = await avatar.POST(
      a.request('/api/world/avatar', { method: 'POST', json: { equippedSkin: 'default' } }),
    )
    expect(res.status).toBe(200)
    expect(((await res.json()) as { avatar: { userId: string } }).avatar.userId).toBe(a.actorId)
    // The other actor still reads its own default row, untouched by the write above.
    const other = await read(b)
    expect(other.avatar.userId).toBe(b.actorId)
    expect(other.avatar.characterId).toBe('char_apprentice')
  })
})
