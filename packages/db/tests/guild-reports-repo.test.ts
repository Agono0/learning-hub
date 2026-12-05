/** Reports of group content (SOC-501 to 503). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  createGuild,
  getDb,
  fileGuildReport,
  initDb,
  guildMembers,
  joinGuild,
  moderationQueueFor,
  myReportFor,
  resolveGuildReport,
  setDb,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB
let gid = 0
beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-rep-')), 'r.db') })
  setDb(db)
  gid = createGuild({ name: 'Report Club', tag: 'RC', leaderAlias: 'lea' }).id
  joinGuild(gid, 'mod')
  getDb().update(guildMembers).set({ role: 'officer' }).run()
})

describe('filing', () => {
  it('keeps one report per person per item and stores the text as it was', () => {
    const first = fileGuildReport(
      {
        id: 'r1',
        guildId: gid,
        reporter: 'ann',
        itemKey: 'msg1',
        reason: 'spam',
        currentText: 'buy now',
      },
      1_000,
    )
    expect(first.ok).toBe(true)
    if (first.ok) expect(first.report.snapshot).toBe('buy now')
    expect(
      fileGuildReport(
        {
          id: 'r2',
          guildId: gid,
          reporter: 'ann',
          itemKey: 'msg1',
          reason: 'spam',
          currentText: 'edited',
        },
        1_001,
      ),
    ).toEqual({ ok: false, error: { code: 'already_reported', existingId: 'r1' } })
  })

  it('refuses an unknown reason and an unknown guild', () => {
    expect(
      fileGuildReport(
        {
          id: 'r3',
          guildId: gid,
          reporter: 'ann',
          itemKey: 'msg2',
          reason: 'made_up',
          currentText: 'x',
        },
        1_002,
      ),
    ).toEqual({ ok: false, error: { code: 'bad_reason' } })
    expect(
      fileGuildReport(
        {
          id: 'r4',
          guildId: 999_999,
          reporter: 'ann',
          itemKey: 'msg2',
          reason: 'spam',
          currentText: 'x',
        },
        1_003,
      ),
    ).toEqual({ ok: false, error: { code: 'no_guild' } })
  })

  it('puts a minor safety report ahead of spam in the queue', () => {
    fileGuildReport(
      {
        id: 'r5',
        guildId: gid,
        reporter: 'bob',
        itemKey: 'msg3',
        reason: 'minor_safety',
        currentText: 'x',
      },
      2_000,
    )
    const queue = moderationQueueFor(gid, 'mod')!
    expect(queue.map((r) => r.id)).toEqual(['r5', 'r1'])
    expect(moderationQueueFor(gid, 'ann')).toBeNull()
    expect(moderationQueueFor(999_999, 'mod')).toBeNull()
  })
})

describe('resolving', () => {
  it('needs a reason to action, and refuses a plain member', () => {
    expect(resolveGuildReport('r1', 'mod', 'actioned', '  ', true, 3_000)).toEqual({
      ok: false,
      error: { code: 'reason_required' },
    })
    expect(resolveGuildReport('r1', 'ann', 'actioned', 'rude', true, 3_000)).toEqual({
      ok: false,
      error: { code: 'forbidden' },
    })
    expect(resolveGuildReport('r1', 'mod', 'actioned', 'rude', true, 3_000).ok).toBe(true)
    expect(resolveGuildReport('r1', 'mod', 'actioned', 'rude', true, 3_001)).toEqual({
      ok: false,
      error: { code: 'already_resolved' },
    })
    expect(moderationQueueFor(gid, 'mod')!.map((r) => r.id)).toEqual(['r5'])
  })

  it('reads gone content as unactionable instead of claiming a review', () => {
    const res = resolveGuildReport('r5', 'mod', 'actioned', 'gone', false, 4_000)
    expect(res.ok && res.report.resolution).toBe('unactionable')
    expect(res.ok && res.report.resolutionNote).toBe('The content is gone.')
  })

  it('gives the reporter their own receipt and nothing about anyone else', () => {
    expect(myReportFor('ann', 'msg1')).toEqual({ id: 'r1', resolution: 'actioned' })
    expect(myReportFor('bob', 'msg1')).toBeNull()
    expect(resolveGuildReport('nope', 'mod', 'no_action', '', true, 5_000)).toEqual({
      ok: false,
      error: { code: 'not_found' },
    })
  })
})
