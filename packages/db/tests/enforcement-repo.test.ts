/** Enforcement: stated expiries, the log row, the self-review refusal and the lift rules. */
import { beforeEach, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

let R: typeof import('../src/repos/enforcement')
let L: typeof import('../src/repos/moderation-log')
let db: import('../src/index').LearningHubDB
let gid = 0
const NOW = Date.UTC(2026, 11, 1, 9, 0)
const HOUR = 3_600_000
const act = (extra: Record<string, unknown> = {}) => ({
  id: `e${Math.random().toString(36).slice(2, 8)}`,
  guildId: gid,
  target: 'ann',
  kind: 'mute',
  reason: 'spamming the room',
  appliedBy: 'lea',
  expiresAt: NOW + 6 * HOUR,
  logId: `l${Math.random().toString(36).slice(2, 8)}`,
  ...extra,
})

beforeEach(async () => {
  process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-enf-')), 'r.db')
  const { getDb } = await import('../src/index')
  db = getDb()
  R = await import('../src/repos/enforcement')
  L = await import('../src/repos/moderation-log')
  const { enforcementActions, moderationLog } = await import('../src/schema')
  db.delete(enforcementActions).run()
  db.delete(moderationLog).run()
  const G = await import('../src/repos/guilds')
  gid = G.createGuild({
    name: `Enforce ${Math.random().toString(36).slice(2, 8)}`,
    tag: 'EN',
    leaderAlias: 'lea',
  }).id
  G.joinGuild(gid, 'ann')
  G.joinGuild(gid, 'sam')
})

describe('enforcement actions', () => {
  it('applies a mute with its expiry and writes a log row in the same call', () => {
    const res = R.applyEnforcement(act({ id: 'e1', logId: 'l1' }), NOW, db)
    expect(res.ok).toBe(true)
    if (res.ok) expect(res.action.expiresAt).toBe(NOW + 6 * HOUR)
    const log = L.logForGuild(gid, 'lea', db)!
    expect(log.map((e) => e.kind)).toEqual(['mute'])
  })

  it('refuses a mute with no period and one past the limit', () => {
    expect(R.applyEnforcement(act({ expiresAt: null }), NOW, db)).toEqual({
      ok: false,
      error: { code: 'expiry_required' },
    })
    expect(R.applyEnforcement(act({ expiresAt: NOW + 8 * 86_400_000 }), NOW, db)).toEqual({
      ok: false,
      error: { code: 'expiry_too_long' },
    })
  })

  it('blocks writing on a suspend and never blocks reviews', () => {
    R.applyEnforcement(act({ id: 'e1', kind: 'suspend', expiresAt: NOW + 86_400_000 }), NOW, db)
    expect(R.statusFor(gid, 'ann', NOW, db).canWrite).toBe(false)
    expect(R.statusFor(gid, 'ann', NOW + 86_400_001, db).canWrite).toBe(true)
    expect(R.statusFor(gid, 'sam', NOW, db).canWrite).toBe(true)
  })

  it('refuses an action by a plain member and on yourself', () => {
    expect(R.applyEnforcement(act({ appliedBy: 'ann' }), NOW, db)).toEqual({
      ok: false,
      error: { code: 'not_moderator' },
    })
    expect(R.applyEnforcement(act({ target: 'lea' }), NOW, db)).toEqual({
      ok: false,
      error: { code: 'self_review' },
    })
  })

  it('opens one appeal per action and refuses a self review', () => {
    R.applyEnforcement(act({ id: 'e1', logId: 'l1' }), NOW, db)
    expect(
      R.openAppeal({ id: 'e1', guildId: gid, target: 'ann', body: 'it was a joke' }, NOW, db),
    ).toEqual({ ok: true })
    expect(R.openAppeal({ id: 'e1', guildId: gid, target: 'ann', body: 'again' }, NOW, db)).toEqual(
      {
        ok: false,
        error: { code: 'already_appealed' },
      },
    )
    expect(R.openAppeals(gid, 'lea', NOW, db)!.map((a) => a.id)).toEqual(['e1'])
    expect(
      R.decideAppeal({ id: 'e1', guildId: gid, decider: 'lea', decision: 'overturned' }, NOW, db),
    ).toEqual({ ok: false, error: { code: 'self_review' } })
  })

  it('lifts a mute, restores writing, and refuses to lift content removal', () => {
    R.applyEnforcement(act({ id: 'e1', kind: 'suspend', expiresAt: NOW + 86_400_000 }), NOW, db)
    expect(R.statusFor(gid, 'ann', NOW, db).canWrite).toBe(false)
    const lifted = R.liftAction({ id: 'e1', guildId: gid, actor: 'lea', logId: 'l9' }, NOW, db)
    expect(lifted.ok).toBe(true)
    expect(R.statusFor(gid, 'ann', NOW, db).canWrite).toBe(true)
    expect(L.logForGuild(gid, 'lea', db)!.map((e) => e.kind)).toContain('restore')

    R.applyEnforcement(act({ id: 'e2', kind: 'remove_content', expiresAt: null }), NOW, db)
    expect(R.liftAction({ id: 'e2', guildId: gid, actor: 'lea', logId: 'l10' }, NOW, db)).toEqual({
      ok: false,
      error: { code: 'irreversible' },
    })
  })
})
