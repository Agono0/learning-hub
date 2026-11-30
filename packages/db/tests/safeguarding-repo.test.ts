/** Safeguarding storage (spec SOC-1501 to 1506): checks, reports and guardian links. */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { mayMatchWithMinor, SAFEGUARDING_RETENTION_MONTHS } from '@learning-hub/core/safeguarding'
import {
  createGuardianLink,
  getDb,
  fileSafeguardingReport,
  guardianLinkOf,
  initDb,
  openSafeguardingReports,
  reportMarkForSession,
  resolveSafeguardingReport,
  revokeGuardianLink,
  safeguardingReports,
  saveTutorCheck,
  setDb,
  tutorStandingOf,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB
beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-safe-')), 's.db') })
  setDb(db)
})

describe('tutor checks', () => {
  it('refuses an unknown check and reads a standing with the checks recorded', () => {
    expect(saveTutorCheck('ann', 'not_a_check', 1_000, null)).toEqual({
      ok: false,
      error: { code: 'bad_check' },
    })
    expect(tutorStandingOf('ann', false)).toEqual({ checks: {}, openModerationAction: false })
    expect(mayMatchWithMinor(tutorStandingOf('ann', false), 1_000, new Set(), 'ann').ok).toBe(false)

    expect(saveTutorCheck('ann', 'account_standing', 1_000, null).ok).toBe(true)
    expect(saveTutorCheck('ann', 'identity_confirmation', 1_000, null).ok).toBe(true)
    expect(saveTutorCheck('ann', 'rules_agreement', 1_000, null).ok).toBe(true)
    expect(mayMatchWithMinor(tutorStandingOf('ann', false), 1_000, new Set(), 'ann')).toEqual({
      ok: true,
    })
  })

  it('reads an expired check as expired, and an open moderation action as a refusal', () => {
    saveTutorCheck('bob', 'account_standing', 1_000, 2_000)
    saveTutorCheck('bob', 'identity_confirmation', 1_000, null)
    saveTutorCheck('bob', 'rules_agreement', 1_000, null)
    const standing = tutorStandingOf('bob', false)
    expect(mayMatchWithMinor(standing, 3_000, new Set(), 'bob')).toEqual({
      ok: false,
      refusal: { code: 'expired_check', check: 'account_standing' },
    })
    expect(mayMatchWithMinor(tutorStandingOf('bob', true), 1_000, new Set(), 'bob')).toEqual({
      ok: false,
      refusal: { code: 'moderation_open' },
    })
  })
})

describe('safeguarding reports', () => {
  it('assigns a reviewer who is neither the reporter nor a named account', () => {
    const res = fileSafeguardingReport(
      { id: 'rep1', sessionId: 's1', reporter: 'learner', accounts: ['tutor'], includeText: false },
      ['tutor', 'mod', 'lead'],
      ['learner', 'tutor'],
      10_000,
    )
    expect(res.reviewer).toBe('mod')
    expect(openSafeguardingReports().map((r) => r.id)).toEqual(['rep1'])
    expect(openSafeguardingReports()[0]!.report.accounts).toEqual(['learner', 'tutor'])
  })

  it('keeps the report for the retention window and clears it from the queue once resolved', () => {
    const row = getDb().select().from(safeguardingReports).all()[0]!
    const filed = new Date(10_000)
    filed.setUTCMonth(filed.getUTCMonth() + SAFEGUARDING_RETENTION_MONTHS)
    expect(row.retentionUntil).toBe(filed.getTime())

    expect(resolveSafeguardingReport('rep1', 'actioned', 20_000)).toBe(true)
    expect(resolveSafeguardingReport('rep1', 'actioned', 21_000)).toBe(false)
    expect(openSafeguardingReports()).toEqual([])
  })

  it('tells the session record only that a report exists', () => {
    expect(reportMarkForSession('s1')).toEqual({ reportFiled: true })
    expect(reportMarkForSession('s2')).toEqual({ reportFiled: false })
  })
})

describe('guardian links', () => {
  it('reads a link until the learner revokes it, then reads it as gone', () => {
    createGuardianLink('gl1', 'kid', 1_000)
    expect(guardianLinkOf('gl1')).toEqual({ learner: 'kid', createdAt: 1_000 })
    expect(revokeGuardianLink('gl1', 'someone', 2_000)).toBe(false)
    expect(revokeGuardianLink('gl1', 'kid', 2_000)).toBe(true)
    expect(guardianLinkOf('gl1')).toBeNull()
    expect(guardianLinkOf('nope')).toBeNull()
  })
})
