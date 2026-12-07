/**
 * Subscribable calendar feed addresses (spec 10.54).
 *
 * The rules this file carries: the plaintext address is never written, so a stored row reads back
 * with `token: null` and the only place a token appears is the answer that created or rotated it; a
 * revoked feed keeps its row for the owner's list; and an unknown address and a revoked one answer
 * the same, because the public route must not confirm that an address ever existed.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  createFeedToken,
  findLiveFeedByToken,
  getFeedToken,
  initDb,
  listFeedTokens,
  revokeFeedToken,
  rotateFeedToken,
  setDb,
  touchFeedLastUsed,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB
const now = 1_800_000_000_000
const MINUTE = 60_000

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-feedtokens-')), 'a.db') })
  setDb(db)
})

describe('making an address', () => {
  it('answers the token once and carries the label, the scopes and the time', () => {
    const created = createFeedToken({ label: 'Phone calendar', token: 'tok-one' }, now, db)
    expect(created.token).toBe('tok-one')
    expect(created.label).toBe('Phone calendar')
    expect(created.scopes).toEqual(['exams'])
    expect(created.createdAt).toBe(now)
    expect(created.revokedAt).toBeNull()
  })

  it('keeps only the scopes it knows, once each, in a stable order', () => {
    const created = createFeedToken(
      { label: 'feed-all-scopes', scopes: ['due', 'exams', 'due'], token: 'tok-two' },
      now + 1,
      db,
    )
    expect(created.scopes).toEqual(['exams', 'due'])
  })

  it('falls back to exams when it is given only a scope it does not know', () => {
    const created = createFeedToken(
      { label: 'Odd', scopes: ['everything' as never], token: 'tok-three' },
      now + 2,
      db,
    )
    expect(created.scopes).toEqual(['exams'])
  })

  it('cuts a label that is longer than a label may be', () => {
    const created = createFeedToken({ label: 'x'.repeat(200), token: 'tok-four' }, now + 3, db)
    expect(created.label).toHaveLength(120)
  })

  it('never stores the address itself, so reading it back answers no token', () => {
    const created = createFeedToken({ label: 'Read back', token: 'tok-five' }, now + 4, db)
    expect(getFeedToken(created.id, db)?.token).toBeNull()
    expect(listFeedTokens(db).every((row) => row.token === null)).toBe(true)
  })
})

describe('finding the feed an address belongs to', () => {
  it('answers the row for a live address', () => {
    const created = createFeedToken({ label: 'feed-live', token: 'tok-live' }, now + 5, db)
    expect(findLiveFeedByToken('tok-live', db)?.id).toBe(created.id)
  })

  it('answers nothing for an address it never made', () => {
    expect(findLiveFeedByToken('tok-never', db)).toBeNull()
  })
})

describe('revoking', () => {
  it('takes the address down and keeps the row for the list', () => {
    const created = createFeedToken({ label: 'feed-revoked', token: 'tok-revoked' }, now + 6, db)
    const revoked = revokeFeedToken(created.id, now + 7, db)
    expect(revoked?.revokedAt).toBe(now + 7)
    expect(getFeedToken(created.id, db)?.revokedAt).toBe(now + 7)
    expect(findLiveFeedByToken('tok-revoked', db)).toBeNull()
  })

  it('answers a revoked address and an unknown one the same way', () => {
    expect(findLiveFeedByToken('tok-revoked', db)).toBeNull()
    expect(findLiveFeedByToken('tok-never-made', db)).toBeNull()
  })

  it('keeps the first day it was revoked when it is revoked again', () => {
    const created = createFeedToken({ label: 'Twice', token: 'tok-twice' }, now + 8, db)
    revokeFeedToken(created.id, now + 9, db)
    revokeFeedToken(created.id, now + 10, db)
    expect(getFeedToken(created.id, db)?.revokedAt).toBe(now + 9)
  })

  it('answers null for an id that does not exist', () => {
    expect(revokeFeedToken('no-such-id', now, db)).toBeNull()
  })
})

describe('rotating', () => {
  it('makes the new address answer and the old one stop at once', () => {
    const created = createFeedToken({ label: 'Rotating', token: 'tok-old' }, now + 11, db)
    const rotated = rotateFeedToken(created.id, 'tok-new', now + 12, db)
    expect(rotated?.token).toBe('tok-new')
    expect(rotated?.rotatedFromHash).not.toBeNull()
    expect(findLiveFeedByToken('tok-new', db)?.id).toBe(created.id)
    expect(findLiveFeedByToken('tok-old', db)).toBeNull()
  })

  it('does not rotate a feed that was revoked', () => {
    const created = createFeedToken(
      { label: 'Revoked then rotated', token: 'tok-gone' },
      now + 13,
      db,
    )
    revokeFeedToken(created.id, now + 14, db)
    expect(rotateFeedToken(created.id, 'tok-gone-new', now + 15, db)).toBeNull()
  })

  it('answers null for an id that does not exist', () => {
    expect(rotateFeedToken('no-such-id', 'tok-any', now, db)).toBeNull()
  })
})

describe('the list of addresses', () => {
  it('answers newest first and keeps the revoked ones', () => {
    const rows = listFeedTokens(db)
    const times = rows.map((row) => row.createdAt)
    expect([...times].sort((a, b) => b - a)).toEqual(times)
    expect(rows.some((row) => row.revokedAt !== null)).toBe(true)
  })
})

describe('the read stamp', () => {
  it('writes once, then leaves it alone inside the window, and moves it after', () => {
    const created = createFeedToken({ label: 'Polled', token: 'tok-polled' }, now, db)
    touchFeedLastUsed(created.id, now + 20 * MINUTE, db)
    expect(getFeedToken(created.id, db)?.lastUsedAt).toBe(now + 20 * MINUTE)
    touchFeedLastUsed(created.id, now + 22 * MINUTE, db)
    expect(getFeedToken(created.id, db)?.lastUsedAt).toBe(now + 20 * MINUTE)
    touchFeedLastUsed(created.id, now + 26 * MINUTE, db)
    expect(getFeedToken(created.id, db)?.lastUsedAt).toBe(now + 26 * MINUTE)
  })

  it('does nothing for an id that does not exist', () => {
    expect(() => touchFeedLastUsed('no-such-id', now, db)).not.toThrow()
  })
})
