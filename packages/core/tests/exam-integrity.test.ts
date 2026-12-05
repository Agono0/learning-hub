/**
 * Exam integrity, light touch (spec 24/18 ARE-196 to ARE-202, 24/41 ARE-347,
 * 24/72 ARE-540 to ARE-543).
 *
 * What these hold: the three kinds that may be recorded and the kinds that are
 * refused by name, the five second floor on a leave, the consent gate that makes
 * a decline record nothing else, the disclosure's itemised never-collected list,
 * and the summary a teacher and a learner both read.
 */
import { describe, expect, it } from 'vitest'
import {
  COLLECTED_SIGNALS,
  DEFAULT_STATEMENT_KEY,
  INTEGRITY_DISCLOSURE_VERSION,
  INTEGRITY_NO_CONSENT_REASON,
  INTEGRITY_SIGNALS_NOT_PROOF,
  LEAVE_THRESHOLD_MS,
  NEVER_COLLECTED,
  RECORDED_KINDS,
  decideIntegrityEvent,
  integrityAsksConsent,
  integrityConfig,
  leaveFromTimestamps,
  summarizeIntegrity,
  type ExamProfileConfig,
} from '../src/exam-profiles'

const base: ExamProfileConfig = {
  timing: { totalMinutes: 30, allowPause: false, randomSectionOrder: false },
  scoring: {
    pointsPerQuestion: 1,
    negativeFraction: 0,
    partialCredit: 'none',
    sectionWeights: null,
    passFraction: 0.5,
    bands: [],
  },
  sections: [],
}

const warned: ExamProfileConfig = { ...base, integrity: { mode: 'warn' } }
const ended: ExamProfileConfig = { ...base, integrity: { mode: 'end', leaveThresholdMs: 2_000 } }

describe('what an exam asks for (ARE-196)', () => {
  it('collects nothing when the profile says nothing', () => {
    const config = integrityConfig(base)
    expect(config.mode).toBe('allow')
    expect(config.leaveThresholdMs).toBe(LEAVE_THRESHOLD_MS)
    expect(config.requireStatement).toBe(false)
    expect(integrityAsksConsent(base)).toBe(false)
  })

  it('asks a disclosure for warn and end, and for a required statement', () => {
    expect(integrityAsksConsent(warned)).toBe(true)
    expect(integrityAsksConsent(ended)).toBe(true)
    expect(
      integrityAsksConsent({ ...base, integrity: { mode: 'allow', requireStatement: true } }),
    ).toBe(true)
  })

  it('takes the exam’s own leave threshold over the default', () => {
    expect(integrityConfig(ended).leaveThresholdMs).toBe(2_000)
  })
})

describe('which events may be recorded (ARE-196, ARE-347)', () => {
  it('records a leave with its duration once consent is granted', () => {
    const decision = decideIntegrityEvent({
      kind: 'leave',
      durationMs: 7_500,
      consented: true,
      config: integrityConfig(warned),
    })
    expect(decision).toEqual({ record: true, kind: 'leave', durationMs: 7_500 })
  })

  it('counts a leave shorter than five seconds as no leave at all (ARE-196 rule 3)', () => {
    expect(
      decideIntegrityEvent({
        kind: 'leave',
        durationMs: 4_999,
        consented: true,
        config: integrityConfig(warned),
      }),
    ).toEqual({ record: false, reason: 'too_short' })
    expect(
      decideIntegrityEvent({
        kind: 'leave',
        durationMs: 5_000,
        consented: true,
        config: integrityConfig(warned),
      }),
    ).toMatchObject({ record: true })
  })

  it('records nothing at all when the exam collects nothing (mode allow)', () => {
    expect(
      decideIntegrityEvent({
        kind: 'leave',
        durationMs: 60_000,
        consented: true,
        config: integrityConfig(base),
      }),
    ).toEqual({ record: false, reason: 'mode_off' })
  })

  it('refuses every kind the spec says is never collected, by name', () => {
    const refused = [
      'camera',
      'camera_frame',
      'microphone',
      'microphone_audio',
      'screenshot',
      'screen_recording',
      'keystroke',
      'keystrokes',
      'clipboard',
      'window_title',
      'other_app',
      'face',
      'gaze',
      'pointer',
    ]
    for (const kind of refused) {
      expect(
        decideIntegrityEvent({ kind, consented: true, config: integrityConfig(warned) }),
        kind,
      ).toEqual({ record: false, reason: 'refused_kind' })
    }
  })

  it('keeps the allowed list to the three kinds the spec names', () => {
    expect([...RECORDED_KINDS].sort()).toEqual(['consent', 'leave', 'statement'])
  })
})

describe('consent before collection (ARE-540, ARE-541)', () => {
  it('records the consent decision itself, granted or declined', () => {
    expect(
      decideIntegrityEvent({
        kind: 'consent',
        consented: false,
        config: integrityConfig(warned),
      }),
    ).toEqual({ record: true, kind: 'consent', durationMs: null })
  })

  it('writes no signal after a decline, and says why (ARE-541 rule 3)', () => {
    const decision = decideIntegrityEvent({
      kind: 'leave',
      durationMs: 90_000,
      consented: false,
      config: integrityConfig(warned),
    })
    expect(decision).toEqual({ record: false, reason: 'no_consent' })
    expect(INTEGRITY_NO_CONSENT_REASON).toBe('exam.integrity.declinedNotice')
  })

  it('itemises what is never collected, and what is (ARE-540 rules 1 and 2)', () => {
    expect(NEVER_COLLECTED.map((signal) => signal.id).sort()).toEqual([
      'camera',
      'clipboard',
      'keystrokes',
      'microphone',
      'other_apps',
      'screen',
    ])
    expect(COLLECTED_SIGNALS.map((signal) => signal.id)).toEqual(['focus'])
    // Every line is a catalog key, so both locales ship it.
    for (const signal of [...NEVER_COLLECTED, ...COLLECTED_SIGNALS]) {
      expect(signal.key).toMatch(/^exam\.integrity\./)
    }
  })

  it('carries a disclosure version so a re-consent is a change, not a habit (ARE-540 rule 5)', () => {
    expect(INTEGRITY_DISCLOSURE_VERSION).toMatch(/^\d{4}-\d{2}-\d{2}\.\d+$/)
  })
})

describe('the honesty statement (ARE-202)', () => {
  it('records an acknowledgment, and ships a plain default in the catalog', () => {
    expect(
      decideIntegrityEvent({
        kind: 'statement',
        consented: true,
        config: integrityConfig(warned),
      }),
    ).toEqual({ record: true, kind: 'statement', durationMs: null })
    expect(DEFAULT_STATEMENT_KEY).toBe('exam.integrity.statement.default')
  })

  it('never claims a capability the app does not have', () => {
    // The default statement and the signals line are the two strings a learner reads
    // about what happens; neither may mention watching, cameras or recordings.
    for (const key of [DEFAULT_STATEMENT_KEY, INTEGRITY_SIGNALS_NOT_PROOF]) {
      expect(key).not.toMatch(/camera|record|watch/i)
    }
  })
})

describe('the client’s own leave decision', () => {
  it('measures a leave and applies the threshold', () => {
    expect(leaveFromTimestamps({ leftAtMs: 1_000, returnedAtMs: 3_000 })).toEqual({
      durationMs: 2_000,
      counts: false,
    })
    expect(leaveFromTimestamps({ leftAtMs: 1_000, returnedAtMs: 9_000 })).toEqual({
      durationMs: 8_000,
      counts: true,
    })
  })

  it('takes a threshold from the exam', () => {
    expect(leaveFromTimestamps({ leftAtMs: 0, returnedAtMs: 3_000, thresholdMs: 2_000 })).toEqual({
      durationMs: 3_000,
      counts: true,
    })
  })
})

describe('the summary a teacher and a learner both read (ARE-201, ARE-347 rule 3)', () => {
  const rows = [
    { kind: 'consent', at: '2026-12-04T08:00:00.000Z', durationMs: null, granted: true },
    { kind: 'statement', at: '2026-12-04T08:00:01.000Z', durationMs: null },
    { kind: 'leave', at: '2026-12-04T08:10:00.000Z', durationMs: 8_000 },
    { kind: 'leave', at: '2026-12-04T08:20:00.000Z', durationMs: 20_000 },
  ]

  it('counts the leaves, sums them and names the longest', () => {
    const summary = summarizeIntegrity(rows, INTEGRITY_DISCLOSURE_VERSION)
    expect(summary.consent).toBe('granted')
    expect(summary.statementAcknowledged).toBe(true)
    expect(summary.leaves).toBe(2)
    expect(summary.totalAwayMs).toBe(28_000)
    expect(summary.longestAwayMs).toBe(20_000)
    expect(summary.firstLeaveAt).toBe('2026-12-04T08:10:00.000Z')
    expect(summary.lastLeaveAt).toBe('2026-12-04T08:20:00.000Z')
  })

  it('carries no content at all: a kind, an instant and a duration', () => {
    const summary = summarizeIntegrity(rows, INTEGRITY_DISCLOSURE_VERSION)
    expect(Object.keys(summary).sort()).toEqual([
      'consent',
      'disclosureVersion',
      'events',
      'firstLeaveAt',
      'lastLeaveAt',
      'leaves',
      'longestAwayMs',
      'statementAcknowledged',
      'totalAwayMs',
    ])
    for (const event of summary.events) {
      expect(Object.keys(event).sort()).toEqual(['at', 'durationMs'])
    }
  })

  it('reads a decline as a decline, and a later grant as a grant', () => {
    const declined = summarizeIntegrity(
      [{ kind: 'consent', at: '2026-12-04T08:00:00.000Z', durationMs: null, granted: false }],
      INTEGRITY_DISCLOSURE_VERSION,
    )
    expect(declined.consent).toBe('declined')
    expect(declined.leaves).toBe(0)
    const changed = summarizeIntegrity(
      [
        { kind: 'consent', at: '2026-12-04T08:00:00.000Z', durationMs: null, granted: false },
        { kind: 'consent', at: '2026-12-04T08:05:00.000Z', durationMs: null, granted: true },
      ],
      INTEGRITY_DISCLOSURE_VERSION,
    )
    expect(changed.consent).toBe('granted')
  })

  it('says nothing was consented to when no consent row exists', () => {
    expect(summarizeIntegrity([]).consent).toBeNull()
    expect(summarizeIntegrity([]).leaves).toBe(0)
  })
})
