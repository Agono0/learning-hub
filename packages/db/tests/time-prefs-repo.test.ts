/** Streak pauses and calendar feeds: migrations 080/081 and their repository rules. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import {
  addFeed,
  addPause,
  getFeedSecretUrl,
  initDb,
  listFeeds,
  listPauses,
  recordFeedAttempt,
  removeFeed,
  removePause,
  replaceFeedEvents,
  listFeedEvents,
  setFeedEnabled,
} from '../src/index'

const fresh = () => initDb({ path: join(mkdtempSync(join(tmpdir(), 'tp-')), 'db.sqlite') })

it('registers 080 and 081 once, in order, after 063', () => {
  expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
  expect(MIGRATIONS.find((m) => m.id === 80)?.name).toBe('streak-pauses')
  expect(MIGRATIONS.find((m) => m.id === 81)?.name).toBe('calendar-feeds')
})

describe('pauses', () => {
  it('applies the core rules and soft deletes', async () => {
    const db = await fresh()
    const a = addPause({ startDate: '2026-03-10', endDate: '2026-03-12' }, '2026-03-10', { db })
    expect(a.ok).toBe(true)
    expect(
      addPause({ startDate: '2026-03-11', endDate: '2026-03-14' }, '2026-03-10', { db }),
    ).toEqual({ ok: false, problem: 'overlaps' })
    expect(
      addPause({ startDate: '2026-03-01', endDate: '2026-03-02' }, '2026-03-10', { db }),
    ).toEqual({ ok: false, problem: 'starts-in-past' })
    // a pause for one habit does not collide with the all-streaks list
    expect(
      addPause({ startDate: '2026-03-11', endDate: '2026-03-14', habitId: 7 }, '2026-03-10', { db })
        .ok,
    ).toBe(true)
    expect(listPauses({ db })).toHaveLength(2)
    if (a.ok) {
      expect(removePause(a.id, { db })).toBe(true)
      expect(removePause(a.id, { db })).toBe(false)
    }
    expect(listPauses({ db })).toHaveLength(1)
  })
})

describe('feeds', () => {
  it('refuses private and credentialed addresses and never returns the secret to views', async () => {
    const db = await fresh()
    expect(addFeed({ id: 'f0', name: 'x', url: 'http://localhost/a.ics' }, { db })).toMatchObject({
      ok: false,
    })
    expect(
      addFeed({ id: 'f0', name: 'x', url: 'https://user:pw@example.com/a.ics' }, { db }),
    ).toMatchObject({ ok: false, problem: 'credentials' })
    const r = addFeed(
      { id: 'f1', name: ' Uni ', url: 'https://example.com/cal/abc123secret.ics?token=zzz' },
      { db },
    )
    expect(r.ok).toBe(true)
    expect(JSON.stringify(listFeeds({ db }))).not.toContain('zzz')
    expect(getFeedSecretUrl('f1', { db })).toContain('token=zzz')
    expect(
      addFeed(
        { id: 'f2', name: 'Dup', url: 'https://example.com/cal/abc123secret.ics?token=zzz' },
        { db },
      ),
    ).toEqual({ ok: false, problem: 'duplicate' })
  })
  it('records failures and recovery, toggles and removes', async () => {
    const db = await fresh()
    addFeed({ id: 'f1', name: 'Uni', url: 'https://example.com/a.ics' }, { db })
    recordFeedAttempt('f1', { ok: false, error: 'HTTP 500' }, '2026-03-10T00:00:00Z', { db })
    recordFeedAttempt('f1', { ok: false, error: 'HTTP 500' }, '2026-03-10T01:00:00Z', { db })
    expect(listFeeds({ db })[0]).toMatchObject({ failCount: 2, lastError: 'HTTP 500' })
    recordFeedAttempt('f1', { ok: true }, '2026-03-10T02:00:00Z', { db })
    expect(listFeeds({ db })[0]).toMatchObject({
      failCount: 0,
      lastError: null,
      lastOkAt: '2026-03-10T02:00:00Z',
    })
    expect(setFeedEnabled('f1', false, { db })).toBe(true)
    expect(listFeeds({ db })[0]!.enabled).toBe(false)
    expect(removeFeed('f1', { db })).toBe(true)
    expect(listFeeds({ db })).toHaveLength(0)
  })
})

describe('feed events', () => {
  const event = (uid: string, start: string, extra: Record<string, unknown> = {}) => ({
    uid,
    title: `Event ${uid}`,
    start,
    end: null,
    allDay: false,
    cancelled: false,
    ...extra,
  })

  const withFeed = async (db: Awaited<ReturnType<typeof fresh>>) => {
    const res = addFeed(
      { id: 'feed-a', name: 'Course', url: 'https://example.com/cal.ics' },
      { db },
    )
    expect(res.ok).toBe(true)
    return 'feed-a'
  }

  it('stores a snapshot and returns only the events that touch the range', async () => {
    const db = await fresh()
    const feedId = await withFeed(db)
    const stored = replaceFeedEvents(
      feedId,
      [
        event('a', '2026-03-02T09:00:00Z'),
        event('b', '2026-03-05T09:00:00Z', { end: '2026-03-06T10:00:00Z' }),
        event('c', '2026-04-20T09:00:00Z'),
      ],
      { db, now: '2026-03-01T00:00:00Z' },
    )
    expect(stored).toBe(3)

    const march = listFeedEvents('2026-03-01T00:00:00Z', '2026-03-31T23:59:59Z', { db })
    expect(march.map((e) => e.uid)).toEqual(['a', 'b'])
    expect(march[1]).toMatchObject({ end: '2026-03-06T10:00:00Z', allDay: false })

    // An event that started before the window but runs into it is still returned.
    const inside = listFeedEvents('2026-03-06T00:00:00Z', '2026-03-06T23:59:59Z', { db })
    expect(inside.map((e) => e.uid)).toEqual(['b'])

    expect(listFeedEvents('2026-05-01T00:00:00Z', '2026-05-31T23:59:59Z', { db })).toEqual([])
  })

  it('replaces the whole snapshot on refresh, so a removed event disappears', async () => {
    const db = await fresh()
    const feedId = await withFeed(db)
    replaceFeedEvents(
      feedId,
      [event('a', '2026-03-02T09:00:00Z'), event('b', '2026-03-03T09:00:00Z')],
      {
        db,
      },
    )
    replaceFeedEvents(feedId, [event('a', '2026-03-02T10:00:00Z')], { db })

    const rows = listFeedEvents('2026-03-01T00:00:00Z', '2026-03-31T23:59:59Z', { db })
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ uid: 'a', start: '2026-03-02T10:00:00Z' })
  })

  it('hides the events of a disabled or removed feed', async () => {
    const db = await fresh()
    const feedId = await withFeed(db)
    replaceFeedEvents(
      feedId,
      [event('a', '2026-03-02T09:00:00Z', { cancelled: true, allDay: true })],
      {
        db,
      },
    )
    expect(listFeedEvents('2026-03-01T00:00:00Z', '2026-03-31T23:59:59Z', { db })).toHaveLength(1)

    expect(setFeedEnabled(feedId, false, { db })).toBe(true)
    expect(listFeedEvents('2026-03-01T00:00:00Z', '2026-03-31T23:59:59Z', { db })).toEqual([])

    expect(setFeedEnabled(feedId, true, { db })).toBe(true)
    const back = listFeedEvents('2026-03-01T00:00:00Z', '2026-03-31T23:59:59Z', { db })
    expect(back[0]).toMatchObject({ cancelled: true, allDay: true })

    expect(removeFeed(feedId, { db })).toBe(true)
    expect(listFeedEvents('2026-03-01T00:00:00Z', '2026-03-31T23:59:59Z', { db })).toEqual([])
  })
})
