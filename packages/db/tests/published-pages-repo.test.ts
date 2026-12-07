/**
 * Published pages (PGS-290 to PGS-295): the row behind the publish switch, the retired addresses and
 * the visitor reports.
 *
 * The rules are `core/pages/publish`'s; this file pins what the store guarantees: the address is
 * never stored, so a row read back cannot produce it; an address is never issued twice, because a
 * retired one is remembered; a taken down page keeps its row and its address; and the sweep and the
 * reminder window read the clock the caller passes rather than a clock of their own.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import {
  countRecentReports,
  countRecentReportsForToken,
  countRecentReportsFromReporter,
  expirePublishedPages,
  getPublishedPage,
  getPublishedPageByToken,
  initDb,
  listLivePublishedPages,
  listPageReports,
  listPublishedPages,
  markPublishReminderSent,
  pagesDueExpiryReminder,
  publicReportKey,
  publishTokenUsed,
  recordPageReport,
  retirePublishToken,
  revokePublishedDescendants,
  revokePublishedPage,
  savePublishedPage,
  setDb,
  type LearningHubDB,
} from '../src/index'
import { installSecrets, publishedPages } from '../src/schema'
import type { PublishedPageRecord } from '@learning-hub/core/pages/publish'

let db: LearningHubDB
const NOW = 1_800_000_000_000

const stamp = () => Math.random().toString(36).slice(2, 10)

function record(over: Partial<PublishedPageRecord> = {}): PublishedPageRecord {
  const pageId = over.pageId ?? `pg-${stamp()}`
  return {
    pageId,
    workspaceId: over.workspaceId ?? `ws-${stamp()}`,
    token: over.token === undefined ? `tok-${stamp()}` : over.token,
    includeChildren: false,
    searchIndex: false,
    visibleProperties: [],
    parentPublication: null,
    publishedBy: 'owner-1',
    publishedAt: NOW,
    updatedAt: NOW,
    expiresAt: null,
    revokedAt: null,
    revokedBy: null,
    revokedReason: null,
    reminderSentAt: null,
    ...over,
  }
}

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-pub-')), 'a.db') })
  setDb(db)
})

describe('reading a published page', () => {
  it('answers nothing for a page that was never published', () => {
    expect(getPublishedPage(`pg-${stamp()}`, db)).toBeNull()
  })

  it('never gives the address back, and still resolves it by the address itself', () => {
    const rec = record({ token: 'tok-read-back' })
    savePublishedPage(rec, db)
    const read = getPublishedPage(rec.pageId, db)
    expect(read?.token).toBeNull()
    expect(read).toMatchObject({
      pageId: rec.pageId,
      workspaceId: rec.workspaceId,
      publishedBy: 'owner-1',
      publishedAt: NOW,
    })
    expect(getPublishedPageByToken('tok-read-back', db)?.pageId).toBe(rec.pageId)
    expect(getPublishedPageByToken('tok-some-other-address', db)).toBeNull()
  })

  it('lists every row of a workspace, taken down ones included, and no other workspace’s', () => {
    const ws = `ws-${stamp()}`
    const live = record({ workspaceId: ws })
    const down = record({ workspaceId: ws, token: `tok-${stamp()}` })
    savePublishedPage(live, db)
    savePublishedPage(down, db)
    revokePublishedPage({ pageId: down.pageId, actorId: 'owner-1', reason: 'gone', now: NOW }, db)
    savePublishedPage(record({ workspaceId: `ws-${stamp()}` }), db)
    expect(
      listPublishedPages(ws, db)
        .map((r) => r.pageId)
        .sort(),
    ).toEqual([live.pageId, down.pageId].sort())
    expect(listPublishedPages(ws, db).find((r) => r.pageId === down.pageId)?.revokedReason).toBe(
      'gone',
    )
  })

  it('counts a row live only while it is not taken down and not past its expiry', () => {
    const ws = `ws-${stamp()}`
    const open = record({ workspaceId: ws })
    const dated = record({ workspaceId: ws, expiresAt: NOW + 1000 })
    const stale = record({ workspaceId: ws, expiresAt: NOW })
    const down = record({ workspaceId: ws })
    for (const rec of [open, dated, stale, down]) savePublishedPage(rec, db)
    revokePublishedPage({ pageId: down.pageId, actorId: 'owner-1', reason: 'gone', now: NOW }, db)
    const live = listLivePublishedPages(ws, NOW, db)
      .map((r) => r.pageId)
      .sort()
    expect(live).toEqual([open.pageId, dated.pageId].sort())
  })
})

describe('saving a published page', () => {
  it('keeps one row per page and the same address when a read-back row is saved', () => {
    const rec = record({ token: 'tok-keeps-address' })
    savePublishedPage(rec, db)
    const read = getPublishedPage(rec.pageId, db) as PublishedPageRecord
    savePublishedPage({ ...read, searchIndex: true, updatedAt: NOW + 5 }, db)
    const rows = db.select().from(publishedPages).where(eq(publishedPages.pageId, rec.pageId)).all()
    expect(rows).toHaveLength(1)
    expect(rows[0].searchIndex).toBe(true)
    expect(rows[0].updatedAt).toBe(NOW + 5)
    // The address did not change, so it still resolves.
    expect(getPublishedPageByToken('tok-keeps-address', db)?.searchIndex).toBe(true)
  })

  it('refuses to take over a page id that already belongs to another workspace', () => {
    const mine = record({ workspaceId: `ws-${stamp()}` })
    savePublishedPage(mine, db)
    expect(() =>
      savePublishedPage({ ...mine, workspaceId: `ws-${stamp()}`, token: `tok-${stamp()}` }, db),
    ).toThrow(/belongs to/)
    expect(getPublishedPage(mine.pageId, db)?.workspaceId).toBe(mine.workspaceId)
  })

  it('records a visible-property list as given and reads it back as a list', () => {
    const rec = record({ visibleProperties: ['status', 'owner'] })
    savePublishedPage(rec, db)
    expect(getPublishedPage(rec.pageId, db)?.visibleProperties).toEqual(['status', 'owner'])
  })
})

describe('retired addresses', () => {
  it('says an address has been used once a row holds it, and not before', () => {
    const rec = record({ token: 'tok-used' })
    savePublishedPage(rec, db)
    expect(publishTokenUsed('tok-used', db)).toBe(true)
    expect(publishTokenUsed('tok-never-issued', db)).toBe(false)
  })

  it('remembers a retired address even when no row holds it any more', () => {
    retirePublishToken({ token: 'tok-retired', pageId: `pg-${stamp()}`, now: NOW }, db)
    expect(publishTokenUsed('tok-retired', db)).toBe(true)
  })

  it('retires the same address twice without failing or duplicating it', () => {
    retirePublishToken({ token: 'tok-twice', pageId: `pg-${stamp()}`, now: NOW }, db)
    retirePublishToken({ token: 'tok-twice', pageId: `pg-${stamp()}`, now: NOW + 1 }, db)
    expect(publishTokenUsed('tok-twice', db)).toBe(true)
  })
})

describe('taking a page down', () => {
  it('keeps the row and the address, and records who took it down and why', () => {
    const rec = record({ token: 'tok-down' })
    savePublishedPage(rec, db)
    revokePublishedPage(
      { pageId: rec.pageId, actorId: 'admin-9', reason: 'policy', now: NOW + 60 },
      db,
    )
    const read = getPublishedPage(rec.pageId, db)
    expect(read).toMatchObject({
      revokedAt: NOW + 60,
      revokedBy: 'admin-9',
      revokedReason: 'policy',
      updatedAt: NOW + 60,
    })
    expect(getPublishedPageByToken('tok-down', db)?.pageId).toBe(rec.pageId)
    expect(listLivePublishedPages(rec.workspaceId, NOW + 120, db)).toEqual([])
  })

  it('takes down the children a parent published, and only those still up', () => {
    const ws = `ws-${stamp()}`
    const parent = record({ workspaceId: ws })
    savePublishedPage(parent, db)
    const childA = record({ workspaceId: ws, parentPublication: parent.pageId })
    const childB = record({ workspaceId: ws, parentPublication: parent.pageId })
    const already = record({ workspaceId: ws, parentPublication: parent.pageId })
    const stranger = record({ workspaceId: ws, parentPublication: `pg-${stamp()}` })
    for (const rec of [childA, childB, already, stranger]) savePublishedPage(rec, db)
    revokePublishedPage({ pageId: already.pageId, actorId: 'x', reason: 'earlier', now: NOW }, db)
    const count = revokePublishedDescendants(
      { pageId: parent.pageId, actorId: 'owner-1', reason: 'parent down', now: NOW + 10 },
      db,
    )
    expect(count).toBe(2)
    expect(getPublishedPage(childA.pageId, db)?.revokedReason).toBe('parent down')
    expect(getPublishedPage(childB.pageId, db)?.revokedBy).toBe('owner-1')
    expect(getPublishedPage(already.pageId, db)?.revokedReason).toBe('earlier')
    expect(getPublishedPage(stranger.pageId, db)?.revokedAt).toBeNull()
    // The parent itself is not touched by the descendants sweep.
    expect(getPublishedPage(parent.pageId, db)?.revokedAt).toBeNull()
  })
})

describe('the expiry sweep', () => {
  it('takes down only the rows past their expiry and reports what it changed', () => {
    const ws = `ws-${stamp()}`
    const expired = record({ workspaceId: ws, expiresAt: NOW - 1000 })
    const later = record({ workspaceId: ws, expiresAt: NOW + 1_000_000 })
    const open = record({ workspaceId: ws })
    for (const rec of [expired, later, open]) savePublishedPage(rec, db)
    const swept = expirePublishedPages(NOW, db, { force: true }).map((r) => r.pageId)
    expect(swept).toContain(expired.pageId)
    expect(swept).not.toContain(later.pageId)
    expect(swept).not.toContain(open.pageId)
    const read = getPublishedPage(expired.pageId, db)
    expect(read).toMatchObject({ revokedReason: 'expired', revokedBy: null, revokedAt: NOW })
    expect(getPublishedPage(later.pageId, db)?.revokedAt).toBeNull()
  })

  it('runs at most once a minute unless it is forced', () => {
    const rec = record({ expiresAt: NOW - 1 })
    savePublishedPage(rec, db)
    expirePublishedPages(NOW, db, { force: true })
    const next = record({ expiresAt: NOW - 1 })
    savePublishedPage(next, db)
    expect(expirePublishedPages(NOW + 1000, db)).toEqual([])
    expect(getPublishedPage(next.pageId, db)?.revokedAt).toBeNull()
    expect(expirePublishedPages(NOW + 61_000, db).map((r) => r.pageId)).toContain(next.pageId)
  })
})

describe('the expiry reminder', () => {
  it('lists the live rows whose expiry falls inside the window and were not reminded yet', () => {
    const soon = record({ expiresAt: NOW + 1000 })
    const far = record({ expiresAt: NOW + 10_000_000 })
    const reminded = record({ expiresAt: NOW + 1000, reminderSentAt: NOW - 1 })
    const passed = record({ expiresAt: NOW - 1000 })
    const open = record({})
    for (const rec of [soon, far, reminded, passed, open]) savePublishedPage(rec, db)
    const due = pagesDueExpiryReminder(NOW, 5000, db).map((r) => r.pageId)
    expect(due).toContain(soon.pageId)
    expect(due).not.toContain(far.pageId)
    expect(due).not.toContain(reminded.pageId)
    expect(due).not.toContain(passed.pageId)
    expect(due).not.toContain(open.pageId)
  })

  /**
   * Install-wide by design (#5173): the notice run walks every workspace's published pages, and the
   * window is a time window rather than a caller's. This pins that shape, so a caller that adds a
   * workspace filter has to change this test on purpose instead of narrowing the sweep silently.
   */
  it('reads every workspace in one call, which is why a route cannot use it as it stands', () => {
    const mine = record({ workspaceId: 'ws-mine', expiresAt: NOW + 1000 })
    const theirs = record({ workspaceId: 'ws-theirs', expiresAt: NOW + 1000 })
    savePublishedPage(mine, db)
    savePublishedPage(theirs, db)
    const due = pagesDueExpiryReminder(NOW, 5000, db).map((r) => r.pageId)
    expect(due).toEqual(expect.arrayContaining([mine.pageId, theirs.pageId]))
  })

  it('stops listing a row once the reminder is marked sent', () => {
    const rec = record({ expiresAt: NOW + 1000 })
    savePublishedPage(rec, db)
    expect(pagesDueExpiryReminder(NOW, 5000, db).map((r) => r.pageId)).toContain(rec.pageId)
    markPublishReminderSent(rec.pageId, NOW + 1, db)
    expect(pagesDueExpiryReminder(NOW, 5000, db).map((r) => r.pageId)).not.toContain(rec.pageId)
    expect(getPublishedPage(rec.pageId, db)?.reminderSentAt).toBe(NOW + 1)
  })
})

describe('visitor reports', () => {
  it('counts by reporter and address inside the window, and by either side alone', () => {
    const pageA = record({ token: 'tok-report-a' })
    const pageB = record({ token: 'tok-report-b' })
    savePublishedPage(pageA, db)
    savePublishedPage(pageB, db)
    const report = (token: string, pageId: string, reporterKey: string, now: number) =>
      recordPageReport({ pageId, token, reason: 'spam', detail: null, reporterKey, now }, db)
    report('tok-report-a', pageA.pageId, 'rep-1', NOW - 100)
    report('tok-report-a', pageA.pageId, 'rep-1', NOW - 50)
    report('tok-report-a', pageA.pageId, 'rep-2', NOW - 10)
    report('tok-report-b', pageB.pageId, 'rep-1', NOW - 10)
    report('tok-report-a', pageA.pageId, 'rep-1', NOW - 100_000)
    expect(
      countRecentReports({ token: 'tok-report-a', reporterKey: 'rep-1', sinceMs: NOW - 1000 }, db),
    ).toBe(2)
    expect(countRecentReportsForToken({ token: 'tok-report-a', sinceMs: NOW - 1000 }, db)).toBe(3)
    expect(countRecentReportsFromReporter({ reporterKey: 'rep-1', sinceMs: NOW - 1000 }, db)).toBe(
      3,
    )
    expect(countRecentReportsFromReporter({ reporterKey: 'rep-1', sinceMs: NOW }, db)).toBe(0)
  })

  it('reads back a page’s reports with their reason, detail and time, and no other page’s', () => {
    const mine = record({ token: 'tok-list-a' })
    const other = record({ token: 'tok-list-b' })
    savePublishedPage(mine, db)
    savePublishedPage(other, db)
    recordPageReport(
      {
        pageId: mine.pageId,
        token: 'tok-list-a',
        reason: 'copyright',
        detail: 'chapter 2',
        reporterKey: 'rep-1',
        now: NOW,
      },
      db,
    )
    recordPageReport(
      {
        pageId: other.pageId,
        token: 'tok-list-b',
        reason: 'spam',
        detail: null,
        reporterKey: 'rep-1',
        now: NOW,
      },
      db,
    )
    expect(listPageReports(mine.pageId, db)).toEqual([
      { reason: 'copyright', detail: 'chapter 2', createdAt: NOW },
    ])
  })
})

describe('the install’s report key', () => {
  it('is one 32 byte hex value, created once and reused', () => {
    const first = publicReportKey(db)
    expect(first).toMatch(/^[0-9a-f]{64}$/)
    expect(publicReportKey(db)).toBe(first)
    expect(
      db.select().from(installSecrets).where(eq(installSecrets.name, 'public-report-key')).all(),
    ).toHaveLength(1)
  })

  it('keeps a key that is already stored instead of replacing it', () => {
    db.delete(installSecrets).where(eq(installSecrets.name, 'public-report-key')).run()
    db.insert(installSecrets)
      .values({ name: 'public-report-key', value: 'a'.repeat(64), createdAt: NOW })
      .onConflictDoNothing()
      .run()
    expect(publicReportKey(db)).toBe('a'.repeat(64))
  })
})
