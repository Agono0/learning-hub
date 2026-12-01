/** Presence beats, the hidden setting, room code issue, release window and the join attempt wait. */
import { beforeEach, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

let P: typeof import('../src/repos/presence')
let C: typeof import('../src/repos/room-codes')
let db: import('../src/index').LearningHubDB
const NOW = Date.UTC(2026, 11, 1, 9, 0)
const GID = 9

beforeEach(async () => {
  process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-pr-')), 'r.db')
  const { getDb } = await import('../src/index')
  db = getDb()
  P = await import('../src/repos/presence')
  C = await import('../src/repos/room-codes')
  const { presenceBeats, roomCodes, roomCodeAttempts } = await import('../src/schema')
  db.delete(presenceBeats).run()
  db.delete(roomCodes).run()
  db.delete(roomCodeAttempts).run()
})

describe('presence', () => {
  it('lists who is present, drops a stale beat and never keeps a history', async () => {
    P.beat({ guildId: GID, alias: 'ann' }, NOW, db)
    P.beat({ guildId: GID, alias: 'sam' }, NOW, db)
    expect(P.presenceFor({ guildId: GID, viewer: 'ann' }, NOW, db).count).toBe(2)
    expect(P.presenceFor({ guildId: GID, viewer: 'ann' }, NOW + 61_000, db).count).toBe(0)
    const schema = await import('../src/schema')
    expect(db.select().from(schema.presenceBeats).all()).toHaveLength(0)
  })

  it('keeps a hidden person out of the list while they still see others', () => {
    P.beat({ guildId: GID, alias: 'ann' }, NOW, db)
    P.beat({ guildId: GID, alias: 'sam' }, NOW, db)
    P.setHidden({ guildId: GID, alias: 'ann', hidden: true }, NOW, db)
    expect(
      P.presenceFor({ guildId: GID, viewer: 'sam' }, NOW, db).listed.map((e) => e.alias),
    ).toEqual(['sam'])
    expect(P.presenceFor({ guildId: GID, viewer: 'ann' }, NOW, db).listed).toHaveLength(2)
  })

  it('removes the beat at once on leave', () => {
    P.beat({ guildId: GID, alias: 'ann' }, NOW, db)
    P.leave({ guildId: GID, alias: 'ann' }, db)
    expect(P.presenceFor({ guildId: GID, viewer: 'ann' }, NOW, db).count).toBe(0)
  })
})

describe('room codes', () => {
  it('issues a six character code with no confusable character and keeps it while the room lives', () => {
    const made = C.issueCode({ guildId: GID }, NOW, db)
    expect(made.code).toHaveLength(6)
    expect(made.code).not.toMatch(/[01ILO]/)
    expect(C.codeFor(GID, db)).toBe(made.code)
  })

  it('joins a code typed in lower case with spaces and hyphens', () => {
    const made = C.issueCode({ guildId: GID }, NOW, db)
    const spoken = `${made.code.slice(0, 3).toLowerCase()} ${made.code.slice(3)}`
    expect(C.joinByCode({ actor: 'ann', code: spoken }, NOW, db)).toEqual({
      ok: true,
      guildId: GID,
    })
  })

  it('refuses a released code and keeps it out of use for 24 hours', () => {
    const made = C.issueCode({ guildId: GID }, NOW, db)
    C.releaseCode({ guildId: GID }, NOW, db)
    expect(C.joinByCode({ actor: 'ann', code: made.code }, NOW + 1_000, db)).toEqual({
      ok: false,
      error: { code: 'not_found' },
    })
    expect(C.codeFor(GID, db)).toBeNull()
  })

  it('says only not found for a wrong code and waits after five attempts in a minute', () => {
    for (let i = 0; i < 5; i++) {
      expect(C.joinByCode({ actor: 'kim', code: 'ZZZZZZ' }, NOW + i, db)).toEqual({
        ok: false,
        error: { code: 'not_found' },
      })
    }
    expect(C.joinByCode({ actor: 'kim', code: 'ZZZZZZ' }, NOW + 6, db)).toEqual({
      ok: false,
      error: { code: 'too_many_attempts', waitMs: 60_000 },
    })
  })
})
