/**
 * Personal API tokens (PRM-125, PRM-126): the secret comes back once and only its salted hash is
 * stored, a superset is refused, rotation overlaps for 24 hours and ends by itself, a second
 * rotation inside the overlap is refused, last use is written once a minute, and a deleted creator
 * takes their tokens with them.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  createApiToken,
  endFinishedOverlaps,
  getApiToken,
  initDb,
  listApiTokens,
  revokeApiToken,
  revokeTokensForCreator,
  rotateApiToken,
  verifyApiToken,
  touchTokenLastUsed,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB
const NOW = '2026-06-30T12:00:00.000Z'
const DAY = 86_400_000
const MIN = 60_000
const at = (msAhead: number) => new Date(Date.parse(NOW) + msAhead).toISOString()

const creator = ['content.read', 'content.edit', 'sharing.invite']

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-api-tokens-')), 't.db') })
})

const create = (over: Record<string, unknown> = {}, id?: string) =>
  createApiToken(
    {
      workspaceId: 'w1',
      creatorId: 'u1',
      label: 'Nightly export',
      capabilities: ['content.read'],
      creatorCapabilities: creator,
      expiresAt: at(30 * DAY),
      ...over,
    } as Parameters<typeof createApiToken>[0],
    { db, now: NOW, id },
  )

describe('creation', () => {
  it('returns the secret once and stores only a salted hash', async () => {
    const { token, secret } = await create({}, 't1')
    expect(secret).toMatch(/^[A-Za-z0-9_-]+$/)
    expect(token).toMatchObject({
      id: 't1',
      label: 'Nightly export',
      capabilities: ['content.read'],
    })
    // The stored rows must not contain the secret anywhere.
    const stored = JSON.stringify(listApiTokens('w1', { db }))
    expect(stored).not.toContain(secret)
    expect(getApiToken('t1', { db })!.expiresAt).toBe(at(30 * DAY))
  })

  it('refuses a scope wider than the creator holds', async () => {
    await expect(create({ capabilities: ['settings.roles'] })).rejects.toThrow()
  })

  it('refuses a reserved capability', async () => {
    await expect(create({ capabilities: ['billing.manage'] })).rejects.toThrow()
  })

  it('refuses a missing expiry', async () => {
    await expect(create({ expiresAt: null })).rejects.toThrow()
  })
})

describe('rotation', () => {
  it('keeps the old token working inside the overlap and ends it after', async () => {
    await create({}, 't2')
    const { token, secret, previous } = await rotateApiToken(
      { tokenId: 't2', workspaceId: 'w1' },
      { db, now: NOW },
    )
    expect(token.rotatedFrom).toBe('t2')
    expect(token.capabilities).toEqual(['content.read'])
    expect(secret).not.toBe('')
    expect(previous.overlapEndsAt).toBe(at(24 * 3_600_000))
    expect(previous.revokedAt).toBeNull()
    // After the overlap the scheduler ends the old one.
    const ended = endFinishedOverlaps({ db, now: at(25 * 3_600_000) })
    expect(ended).toContain('t2')
    expect(getApiToken('t2', { db })!.revokedAt).toBe(at(25 * 3_600_000))
  })

  it('refuses a second rotation while the overlap is running', async () => {
    await create({}, 't3')
    await rotateApiToken({ tokenId: 't3', workspaceId: 'w1' }, { db, now: NOW })
    await expect(
      rotateApiToken({ tokenId: 't3', workspaceId: 'w1' }, { db, now: at(MIN) }),
    ).rejects.toThrow(/rotation_in_progress/)
  })
})

describe('use and revocation', () => {
  it('writes last use once a minute', async () => {
    await create({}, 't4')
    expect(touchTokenLastUsed('t4', { db, now: NOW }).wrote).toBe(true)
    expect(touchTokenLastUsed('t4', { db, now: at(30_000) }).wrote).toBe(false)
    expect(touchTokenLastUsed('t4', { db, now: at(MIN) }).wrote).toBe(true)
    expect(getApiToken('t4', { db })!.lastUsedAt).toBe(at(MIN))
  })

  it('revokes one token and keeps it in the list', async () => {
    const revoked = revokeApiToken({ tokenId: 't4', workspaceId: 'w1' }, { db, now: NOW })
    expect(revoked.revokedAt).toBe(NOW)
    expect(listApiTokens('w1', { db }).some((t) => t.id === 't4')).toBe(true)
  })

  it('refuses a token from another workspace', () => {
    expect(() => revokeApiToken({ tokenId: 't4', workspaceId: 'w2' }, { db, now: NOW })).toThrow()
  })

  it('revokes every token of a deleted creator', async () => {
    await create({ creatorId: 'u2' }, 't5')
    const result = revokeTokensForCreator({ creatorId: 'u2' }, { db, now: NOW })
    expect(result.revoked).toContain('t5')
    expect(getApiToken('t5', { db })!.revokedAt).toBe(NOW)
  })

  it('accepts the secret it was made from and refuses anything else', async () => {
    const { secret } = await create({}, 't6')
    const found = await verifyApiToken(secret, { db, now: NOW })
    expect(found?.token.id).toBe('t6')
    expect(await verifyApiToken(`${secret}x`, { db, now: NOW })).toBeNull()
  })

  it('refuses an expired token and a revoked one', async () => {
    const { secret } = await create({ expiresAt: at(DAY) }, 't7')
    expect(await verifyApiToken(secret, { db, now: at(2 * DAY) })).toBeNull()
    const live = await create({}, 't8')
    revokeApiToken({ tokenId: 't8', workspaceId: 'w1' }, { db, now: NOW })
    expect(await verifyApiToken(live.secret, { db, now: NOW })).toBeNull()
  })
})
