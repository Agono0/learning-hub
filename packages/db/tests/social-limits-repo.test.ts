/** Social limits: the hourly counter, the refusal with a reset time, and the 24 hour lift. */
import { beforeEach, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

let R: typeof import('../src/repos/social-limits')
let L: typeof import('../src/repos/moderation-log')
let db: import('../src/index').LearningHubDB
let gid = 0
const NOW = Date.UTC(2026, 11, 1, 9, 0)
const OLD = NOW - 10 * 86_400_000

beforeEach(async () => {
  process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-lim-')), 'r.db')
  const { getDb } = await import('../src/index')
  db = getDb()
  R = await import('../src/repos/social-limits')
  L = await import('../src/repos/moderation-log')
  const { socialCounters, socialLimitLifts, moderationLog } = await import('../src/schema')
  db.delete(socialCounters).run()
  db.delete(socialLimitLifts).run()
  db.delete(moderationLog).run()
  const G = await import('../src/repos/guilds')
  gid = G.createGuild({
    name: `Limits ${Math.random().toString(36).slice(2, 8)}`,
    tag: 'LM',
    leaderAlias: 'lea',
  }).id
  G.joinGuild(gid, 'ann')
})

describe('social limits', () => {
  it('lets twenty questions an hour and refuses the twenty first with the reset time', () => {
    for (let i = 0; i < 20; i++) {
      expect(
        R.consumeAction({ actor: 'ann', action: 'question', accountCreatedAt: OLD, now: NOW }, db)
          .ok,
      ).toBe(true)
    }
    const refused = R.consumeAction(
      { actor: 'ann', action: 'question', accountCreatedAt: OLD, now: NOW },
      db,
    )
    expect(refused.ok).toBe(false)
    if (!refused.ok) expect(refused.error).toMatchObject({ code: 'limit_hit', limit: 20 })
  })

  it('halves the limit for an account younger than a day', () => {
    for (let i = 0; i < 5; i++) {
      expect(
        R.consumeAction(
          { actor: 'new', action: 'report', accountCreatedAt: NOW - 1000, now: NOW },
          db,
        ).ok,
      ).toBe(true)
    }
    expect(
      R.consumeAction(
        { actor: 'new', action: 'report', accountCreatedAt: NOW - 1000, now: NOW },
        db,
      ).ok,
    ).toBe(false)
  })

  it('starts a fresh window the next hour', () => {
    for (let i = 0; i < 20; i++) {
      R.consumeAction({ actor: 'ann', action: 'question', accountCreatedAt: OLD, now: NOW }, db)
    }
    expect(
      R.consumeAction(
        { actor: 'ann', action: 'question', accountCreatedAt: OLD, now: NOW + 3_600_001 },
        db,
      ).ok,
    ).toBe(true)
  })

  it('states the used count, the limit and the reset time for each action', () => {
    R.consumeAction({ actor: 'ann', action: 'question', accountCreatedAt: OLD, now: NOW }, db)
    const counters = R.countersFor('ann', OLD, NOW, db)
    expect(counters.find((c) => c.action === 'question')).toMatchObject({ used: 1, limit: 20 })
    expect(counters.find((c) => c.action === 'answer')).toMatchObject({ used: 0, limit: 40 })
    expect(counters[0]!.resetsAt).toBeGreaterThan(NOW)
  })

  it('lifts the limits for 24 hours with a reason, and logs it', () => {
    const res = R.liftLimit(
      {
        id: 'lift1',
        guildId: gid,
        target: 'ann',
        reason: 'posted twice by mistake',
        grantedBy: 'lea',
        logId: 'l1',
      },
      NOW,
      db,
    )
    expect(res.ok).toBe(true)
    expect(R.activeLift('ann', NOW + 1, db)).toBeGreaterThan(NOW)
    expect(R.activeLift('ann', NOW + 24 * 3_600_000, db)).toBeNull()
    for (let i = 0; i < 25; i++) {
      expect(
        R.consumeAction({ actor: 'ann', action: 'question', accountCreatedAt: OLD, now: NOW }, db)
          .ok,
      ).toBe(true)
    }
    expect(L.logForGuild(gid, 'lea', db)!.map((e) => e.kind)).toEqual(['lift_limit'])
  })

  it('refuses a lift from a plain member and one with no reason', () => {
    expect(
      R.liftLimit(
        { id: 'lift1', guildId: gid, target: 'ann', reason: 'x', grantedBy: 'ann', logId: 'l1' },
        NOW,
        db,
      ),
    ).toEqual({ ok: false, error: { code: 'not_moderator' } })
    expect(
      R.liftLimit(
        { id: 'lift2', guildId: gid, target: 'ann', reason: '  ', grantedBy: 'lea', logId: 'l2' },
        NOW,
        db,
      ),
    ).toEqual({ ok: false, error: { code: 'lift_reason_required' } })
  })
})
