/**
 * Report reasons and the moderation queue (spec 07.03 MKT-202): one report per key per item, five
 * engaged reporters hide an item, installed copies keep working, and reports expire.
 */
import { describe, expect, it } from 'vitest'
import {
  activeReports,
  authorNotice,
  AUTO_HIDE_REPORTS,
  canInstall,
  logAction,
  REPORT_REASON_LABEL_KEY,
  REPORT_REASONS,
  REPORT_TTL_MS,
  reportProblem,
  shouldAutoHide,
  staysInstalled,
  type ItemReport,
} from '../src/online/reports'

function report(over: Partial<ItemReport> = {}): ItemReport {
  return {
    itemId: 'item-1',
    reporterKey: 'key-1',
    reason: 'broken_preview',
    createdAt: 1_700_000_000_000,
    engaged: true,
    ...over,
  }
}

describe('reporting (MKT-202 rules 1, 2)', () => {
  it('offers six reasons, each with a label key', () => {
    expect(REPORT_REASONS).toHaveLength(6)
    for (const reason of REPORT_REASONS) {
      expect(REPORT_REASON_LABEL_KEY[reason]).toMatch(/^marketplace\.report\./)
    }
  })

  it('counts one key once per item', () => {
    const existing = [report()]
    expect(reportProblem(report(), existing)).toBe('duplicate')
    expect(reportProblem(report({ reporterKey: 'key-2' }), existing)).toBeNull()
  })

  it('needs a note for "other" and nothing for the rest', () => {
    expect(reportProblem(report({ reason: 'other' }), [])).toBe('note_required')
    expect(reportProblem(report({ reason: 'other', note: 'duplicate listing' }), [])).toBeNull()
    expect(reportProblem(report({ reason: 'offensive' }), [])).toBeNull()
  })

  it('refuses a reason outside the list', () => {
    expect(reportProblem(report({ reason: 'spam' as ItemReport['reason'] }), [])).toBe(
      'unknown_reason',
    )
  })
})

describe('auto hide (MKT-202 rule 3)', () => {
  it('needs five independent reporters who had engaged with the item', () => {
    const engaged = Array.from({ length: AUTO_HIDE_REPORTS }, (_, i) =>
      report({ reporterKey: `key-${i}` }),
    )
    expect(shouldAutoHide(engaged)).toBe(true)
    expect(shouldAutoHide(engaged.slice(0, 4))).toBe(false)
  })

  it('ignores reporters who never opened or installed the item', () => {
    const driveBy = Array.from({ length: 6 }, (_, i) =>
      report({ reporterKey: `key-${i}`, engaged: false }),
    )
    expect(shouldAutoHide(driveBy)).toBe(false)
  })

  it('counts a key once even with several reports', () => {
    const repeat = Array.from({ length: 6 }, () => report({ reporterKey: 'key-1' }))
    expect(shouldAutoHide(repeat)).toBe(false)
  })
})

describe('visibility (MKT-202 rule 4)', () => {
  it('hides a reported item from new installs and keeps existing ones working', () => {
    expect(canInstall('listed')).toBe(true)
    expect(canInstall('hidden')).toBe(false)
    expect(staysInstalled('hidden')).toBe(true)
    expect(staysInstalled('removed')).toBe(false)
  })
})

describe('the queue (MKT-202 rules 5 to 7)', () => {
  it('logs every review action with its reviewer and time', () => {
    const logged = logAction({
      itemId: 'item-1',
      action: 'hide',
      reviewer: 'rev-1',
      note: '  stolen design  ',
      createdAt: 1_700_000_000_000,
    })
    expect(logged).toMatchObject({ reviewer: 'rev-1', note: 'stolen design' })
  })

  it('tells the author what happened without the reporter identity', () => {
    const notice = authorNotice(
      { itemId: 'item-1', action: 'remove', reviewer: 'rev-1', createdAt: 5 },
      'stolen_design',
    )
    expect(notice).toEqual({
      itemId: 'item-1',
      action: 'remove',
      reason: 'stolen_design',
      createdAt: 5,
    })
    expect(JSON.stringify(notice)).not.toContain('key-1')
  })

  it('drops reports older than 90 days', () => {
    const old = report({ createdAt: 1_700_000_000_000 })
    const now = old.createdAt + REPORT_TTL_MS + 1
    expect(activeReports([old], now)).toEqual([])
    expect(activeReports([old], old.createdAt + REPORT_TTL_MS)).toHaveLength(1)
  })
})
