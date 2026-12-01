import { describe, expect, it } from 'vitest'
import {
  CRASH_REPORT_MAX_BYTES,
  crashReport,
  crashReportConsent,
  truncateFromMiddle,
} from '../src/vault/crash-report'

describe('ENC-464 logs and the app own crash reports', () => {
  it('rules 1, 2 and 7: no snapshot, no workspace id, and the stack is filtered', () => {
    const report = crashReport({
      version: '1.4.0',
      platform: 'ios',
      events: ['app.start', 'unlock.outcome'],
      stack: ['at open (vault.ts:41)', 'at send someone@example.test'],
    })
    expect(report.carriesASnapshot).toBe(false)
    expect(report.carriesTheWorkspaceId).toBe(false)
    expect(report.events).toEqual(['app.start', 'unlock.outcome'])
    expect(report.stack.join(' ')).not.toContain('someone@example.test')
  })

  it('rule 6: the cap is 256 KB and truncation drops from the middle, keeping the last events', () => {
    expect(CRASH_REPORT_MAX_BYTES).toBe(256 * 1024)
    const lines = Array.from({ length: 40 }, (_, index) => `line-${index}`)
    const result = truncateFromMiddle({ lines, capBytes: 100 })
    expect(result.sizeBytes).toBeLessThanOrEqual(100)
    expect(result.droppedFromTheMiddle).toBeGreaterThan(0)
    expect(result.lines[0]).toBe('line-0')
    expect(result.lines[result.lines.length - 1]).toBe('line-39')
  })

  it('rules 3 and 4: opt in per device, and automatic sending is shown in the settings', () => {
    const review = crashReportConsent({ chosen: 'review' })
    expect(review.optInPerDevice).toBe(true)
    expect(review.sentOnlyAfterReview).toBe(true)
    expect(review.automaticSendingShownInSettings).toBe(true)
    expect(review.settingsLine).toContain('never a memory snapshot')
    expect(crashReportConsent({ chosen: 'automatic' }).sentOnlyAfterReview).toBe(false)
  })
})
