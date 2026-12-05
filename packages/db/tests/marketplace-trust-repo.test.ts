/**
 * Marketplace reports and moderation actions (spec 07.03 MKT-202, MKT-205, migrations 296 and 297):
 * one report per key per item, the auto-hide count only counting engaged reporters, and every review
 * action recorded once.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
  addReport,
  engagedReporterCount,
  initDb,
  libraryActions,
  libraryReports,
  listActions,
  listReports,
  recordAction,
  ReportConflictError,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-trust-')), 'test.db') })
})
beforeEach(() => {
  db.delete(libraryReports).run()
  db.delete(libraryActions).run()
})

const report = (over: Record<string, unknown> = {}) => ({
  reportId: 'r-1',
  itemId: 'item-1',
  reporterKey: 'key-1',
  reason: 'stolen_design',
  engaged: true,
  ...over,
})

describe('reports', () => {
  it('stores a report with its reason, note and engagement', () => {
    addReport(report({ note: '  copied my theme  ' }), db)
    const [stored] = listReports('item-1', db)
    expect(stored).toMatchObject({
      reportId: 'r-1',
      itemId: 'item-1',
      reporterKey: 'key-1',
      reason: 'stolen_design',
      note: 'copied my theme',
      engaged: 1,
    })
  })

  it('refuses a second report from the same key on the same item', () => {
    addReport(report(), db)
    expect(() => addReport(report({ reportId: 'r-2' }), db)).toThrow(ReportConflictError)
    expect(listReports('item-1', db)).toHaveLength(1)
  })

  it('lets another key report the same item', () => {
    addReport(report(), db)
    addReport(report({ reportId: 'r-2', reporterKey: 'key-2' }), db)
    expect(listReports('item-1', db)).toHaveLength(2)
  })

  it('counts only reporters who had engaged with the item', () => {
    addReport(report(), db)
    addReport(report({ reportId: 'r-2', reporterKey: 'key-2', engaged: false }), db)
    addReport(report({ reportId: 'r-3', reporterKey: 'key-3' }), db)
    expect(engagedReporterCount('item-1', db)).toBe(2)
  })
})

describe('moderation actions', () => {
  it('records an action with its reviewer and note', () => {
    recordAction(
      {
        actionId: 'a-1',
        itemId: 'item-1',
        action: 'hide',
        reviewer: 'rev-1',
        reason: 'stolen_design',
        note: ' pending review ',
      },
      db,
    )
    const [stored] = listActions('item-1', db)
    expect(stored).toMatchObject({
      actionId: 'a-1',
      action: 'hide',
      reviewer: 'rev-1',
      note: 'pending review',
    })
  })

  it('keeps one row per action id, so a retry does not double-log', () => {
    recordAction({ actionId: 'a-1', itemId: 'item-1', action: 'hide', reviewer: 'rev-1' }, db)
    recordAction({ actionId: 'a-1', itemId: 'item-1', action: 'hide', reviewer: 'rev-1' }, db)
    expect(listActions('item-1', db)).toHaveLength(1)
  })

  it('records an appeal against the action it appeals', () => {
    recordAction({ actionId: 'a-1', itemId: 'item-1', action: 'remove', reviewer: 'rev-1' }, db)
    recordAction(
      {
        actionId: 'a-2',
        itemId: 'item-1',
        action: 'appeal',
        reviewer: 'author',
        appealOf: 'a-1',
      },
      db,
    )
    expect(listActions('item-1', db).map((row) => row.appealOf)).toEqual([null, 'a-1'])
  })

  it('refuses an action with no reviewer', () => {
    expect(() =>
      recordAction({ actionId: 'a-3', itemId: 'item-1', action: 'hide', reviewer: ' ' }, db),
    ).toThrow(ReportConflictError)
  })
})
