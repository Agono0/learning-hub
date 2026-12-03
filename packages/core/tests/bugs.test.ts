/** @file packages/core/tests/bugs.test.ts — bug intake and triage (MNT-006). */
import { describe, expect, it } from 'vitest'
import {
  BUG_LABEL,
  canClose,
  isLabelled,
  missingFields,
  severityFor,
  triageOverdue,
  type BugReport,
} from '../src/maint/bugs'

const WEEK = 7 * 24 * 60 * 60 * 1000

const report: BugReport = {
  title: 'Toggle reads "Notifications" with no state',
  body: [
    'What happened: the switch is announced with no state.',
    'What should happen: "Notifications: On".',
    'Screen reader and version: VoiceOver 17.',
    'Platform and browser: iOS 18, Safari.',
    'Input method: touch.',
    'Steps to reproduce: open settings, focus the switch.',
  ].join('\n'),
  labels: [BUG_LABEL],
  openedAt: 0,
}

describe('isLabelled', () => {
  it('wants the one a11y label', () => {
    expect(isLabelled(report)).toBe(true)
    expect(isLabelled({ ...report, labels: [] })).toBe(false)
  })
})

describe('missingFields', () => {
  it('passes a complete report', () => {
    expect(missingFields(report)).toEqual([])
  })

  it('names what a thin report leaves out', () => {
    expect(missingFields({ ...report, body: 'it is broken' })).toContain(
      'screen reader and version',
    )
  })
})

describe('triageOverdue', () => {
  it('is overdue after a week with no severity', () => {
    expect(triageOverdue({ ...report, openedAt: 0 }, WEEK + 1)).toBe(true)
    expect(triageOverdue({ ...report, openedAt: 0, severity: 'annoys' }, WEEK + 1)).toBe(false)
    expect(triageOverdue({ ...report, openedAt: 0 }, WEEK - 1)).toBe(false)
  })
})

describe('severityFor', () => {
  it('uses the three levels and no score', () => {
    expect(severityFor({ unusable: true, extraAnnouncements: false })).toBe('blocks')
    expect(severityFor({ unusable: false, extraAnnouncements: true })).toBe('degrades')
    expect(severityFor({ unusable: false, extraAnnouncements: false })).toBe('annoys')
  })
})

describe('canClose', () => {
  it('needs a test that would have caught it', () => {
    expect(canClose({ testPath: 'packages/core/tests/wording.test.ts', note: 'covered' })).toBe(
      true,
    )
    expect(canClose({ testPath: null, note: 'fixed' })).toBe(false)
    expect(canClose({ testPath: 'x.test.ts', note: '  ' })).toBe(false)
  })
})
