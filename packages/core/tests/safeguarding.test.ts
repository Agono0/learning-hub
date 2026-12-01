import { describe, expect, it } from 'vitest'
import {
  GUARDIAN_ROW_KEYS,
  assignReviewer,
  canReportEnded,
  canResume,
  contactFlag,
  digestShouldSend,
  expiringChecks,
  filterTutorsForMinor,
  frequentEnders,
  guardianPage,
  guardianSummary,
  isKnownMinor,
  mayMatchWithMinor,
  publicReportMark,
  reportRetentionUntil,
  type SessionRecord,
  type TutorStanding,
} from '../src/safeguarding/rules'

const full: TutorStanding = {
  checks: {
    account_standing: { completedAt: 0, expiresAt: null },
    identity_confirmation: { completedAt: 0, expiresAt: 1000 },
    rules_agreement: { completedAt: 0, expiresAt: null },
  },
  openModerationAction: false,
}

describe('minor status', () => {
  it('uses only a stated year and never guesses', () => {
    expect(isKnownMinor(null, 2026)).toBe(false)
    expect(isKnownMinor(2012, 2026)).toBe(true)
    expect(isKnownMinor(2000, 2026)).toBe(false)
  })
})

describe('matching with a minor', () => {
  it('names the missing or expired check and blocks open moderation and refusals', () => {
    expect(mayMatchWithMinor(full, 10, new Set(), 't')).toEqual({ ok: true })
    expect(
      mayMatchWithMinor(
        { ...full, checks: { account_standing: full.checks.account_standing } },
        10,
        new Set(),
        't',
      ),
    ).toEqual({
      ok: false,
      refusal: { code: 'missing_check', check: 'identity_confirmation' },
    })
    expect(mayMatchWithMinor(full, 1000, new Set(), 't')).toEqual({
      ok: false,
      refusal: { code: 'expired_check', check: 'identity_confirmation' },
    })
    expect(mayMatchWithMinor({ ...full, openModerationAction: true }, 10, new Set(), 't').ok).toBe(
      false,
    )
    expect(mayMatchWithMinor(full, 10, new Set(['t']), 't')).toEqual({
      ok: false,
      refusal: { code: 'refused_by_minor' },
    })
  })
  it('never returns a tutor with an incomplete check', () => {
    const list = [
      { id: 'a', standing: full },
      { id: 'b', standing: { ...full, checks: {} } },
    ]
    expect(filterTutorsForMinor(list, 10, new Set()).map((t) => t.id)).toEqual(['a'])
  })
  it('warns before expiry', () => {
    expect(expiringChecks(full, 900, 200)).toEqual(['identity_confirmation'])
    expect(expiringChecks(full, 0, 200)).toEqual([])
  })
})

describe('guardian summary', () => {
  const s: SessionRecord[] = [
    {
      id: '1',
      startedAt: Date.UTC(2026, 0, 5),
      durationMin: 30,
      title: 'Algebra',
      endedBy: 'normal',
      endedForSafeguarding: false,
      chat: 'hi',
      notes: 'n',
    },
    {
      id: '2',
      startedAt: Date.UTC(2026, 0, 6),
      durationMin: 5,
      title: 'Maths',
      endedBy: 'tutor',
      endedForSafeguarding: true,
    },
  ]
  it('carries only the allowed keys and hides a safeguarding reason', () => {
    const rows = guardianSummary(s)
    for (const r of rows) expect(Object.keys(r).sort()).toEqual([...GUARDIAN_ROW_KEYS].sort())
    expect(JSON.stringify(rows)).not.toContain('hi')
    expect(rows[1]!.outcome).toBe('ended_early')
  })
  it('returns not found and stops the digest when revoked', () => {
    const link = { id: 'g', scope: 'dates_and_durations' as const, revokedAt: null }
    expect(guardianPage(link, s)).toHaveLength(2)
    expect(guardianPage({ ...link, revokedAt: 5 }, s)).toBeNull()
    expect(digestShouldSend({ ...link, revokedAt: 5 })).toBe(false)
  })
})

describe('reports and endings', () => {
  const report = {
    sessionId: 's',
    reporter: 'learner',
    accounts: ['learner', 'tutor'],
    includeText: false,
    filedAt: Date.UTC(2026, 0, 31),
  }
  it('never assigns a report to a named person', () => {
    expect(assignReviewer(report, ['tutor', 'mod1', 'mod2'], ['mod1'])).toBe('mod2')
    expect(assignReviewer(report, ['tutor'], [])).toBeNull()
  })
  it('keeps for 24 months and shows only that a report exists', () => {
    expect(new Date(reportRetentionUntil(report.filedAt)).getUTCFullYear()).toBe(2028)
    expect(publicReportMark([report])).toEqual({ reportFiled: true })
    expect(publicReportMark([])).toEqual({ reportFiled: false })
  })
  it('allows a report for 7 days after ending and never a resume', () => {
    const e = { id: 's', endedAt: 0, endedBy: 'x' }
    expect(canReportEnded(e, 7 * 86_400_000)).toBe(true)
    expect(canReportEnded(e, 7 * 86_400_000 + 1)).toBe(false)
    expect(canResume()).toBe(false)
  })
  it('lists frequent enders with counts only', () => {
    expect(frequentEnders([{ tutor: 'a' }, { tutor: 'a' }, { tutor: 'b' }], 2)).toEqual([
      { tutor: 'a', count: 2 },
    ])
  })
})

describe('contact flag', () => {
  it('flags phone and email in a known minor session and never blocks', () => {
    const f = contactFlag('mail me at a@b.com', true)
    expect(f).toMatchObject({ flagged: true, blocked: false })
    expect(contactFlag('call +20 105 074 1179', true).flagged).toBe(true)
    expect(contactFlag('see you at 5', true).flagged).toBe(false)
    expect(contactFlag('a@b.com', false).flagged).toBe(false)
  })
})
