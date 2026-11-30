/** Group messages: mention resolution, one level replies and the unread position. */
import { beforeEach, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

let R: typeof import('../src/repos/group-messages')
let db: import('../src/index').LearningHubDB
const NOW = Date.UTC(2026, 11, 1, 9, 0)
const GID = 7
const members = ['ann', 'sam', 'kim'].map((a) => ({ userId: a, handle: a }))

beforeEach(async () => {
  process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-gm-')), 'r.db')
  const { getDb } = await import('../src/index')
  db = getDb()
  R = await import('../src/repos/group-messages')
  const { groupMessages, messageMentions, groupReadPositions } = await import('../src/schema')
  db.delete(messageMentions).run()
  db.delete(groupReadPositions).run()
  db.delete(groupMessages).run()
})

describe('mentions', () => {
  it('notifies two members once each, not four times for four handles', () => {
    const res = R.postMessage(
      { guildId: GID, author: 'ann', body: '@sam @sam @kim hi', members },
      NOW,
      db,
    )
    expect(res.ok && res.notify).toEqual(['sam', 'kim'])
    expect(res.ok && res.notifications).toBe(2)
    expect(R.mentionsFor('sam', db)).toHaveLength(1)
  })

  it('leaves a non-member handle plain and sends nothing from a muted group', () => {
    const res = R.postMessage(
      { guildId: GID, author: 'ann', body: '@ghost hi', members, muted: true },
      NOW,
      db,
    )
    expect(res.ok && res.plain).toEqual(['ghost'])
    expect(res.ok && res.notifications).toBe(0)
    expect(R.mentionsFor('ghost', db)).toEqual([])
  })

  it('refuses an empty body, a body past the limit and unsafe text', () => {
    expect(R.postMessage({ guildId: GID, author: 'ann', body: '  ', members }, NOW, db)).toEqual({
      ok: false,
      error: { code: 'empty' },
    })
    expect(
      R.postMessage({ guildId: GID, author: 'ann', body: 'x'.repeat(501), members }, NOW, db),
    ).toEqual({ ok: false, error: { code: 'too_long', max: 500, length: 501 } })
    expect(
      R.postMessage({ guildId: GID, author: 'ann', body: 'free malware here', members }, NOW, db),
    ).toEqual({ ok: false, error: { code: 'unsafe' } })
  })
})

describe('threads', () => {
  it('attaches a reply to a reply to the same parent and counts from the rows', () => {
    const root = R.postMessage({ guildId: GID, author: 'ann', body: 'root', members }, NOW, db)
    const rootId = root.ok ? root.message.id : ''
    const first = R.postMessage(
      { guildId: GID, author: 'sam', body: 'first', members, parentId: rootId },
      NOW + 1,
      db,
    )
    const firstId = first.ok ? first.message.id : ''
    const nested = R.postMessage(
      { guildId: GID, author: 'kim', body: 'nested', members, parentId: firstId },
      NOW + 2,
      db,
    )
    expect(nested.ok && nested.message.parentId).toBe(rootId)
    const thread = R.threadOf(GID, rootId, db)
    expect(thread!.count).toBe(2)
    expect(thread!.replies.map((r) => r.body)).toEqual(['first', 'nested'])
    expect(first.ok && first.quote).toBe('root')
  })

  it('returns null for a message that is not in the room', () => {
    expect(R.threadOf(GID, 'nope', db)).toBeNull()
  })
})

describe('unread', () => {
  it('counts the messages after the stored position and caps the badge', () => {
    for (let i = 0; i < 3; i++) {
      R.postMessage({ guildId: GID, author: 'ann', body: `m${i}`, members }, NOW + i, db)
    }
    expect(R.unreadFor(GID, 'sam', db)).toEqual({ exact: 3, display: '3', recomputed: false })
    R.markGroupRead({ guildId: GID, reader: 'sam' }, NOW + 5, db)
    expect(R.unreadFor(GID, 'sam', db).exact).toBe(0)
    R.postMessage({ guildId: GID, author: 'ann', body: 'later', members }, NOW + 6, db)
    expect(R.unreadFor(GID, 'sam', db).exact).toBe(1)
    expect(R.unreadFor(GID, 'kim', db).exact).toBe(4)
  })
})
