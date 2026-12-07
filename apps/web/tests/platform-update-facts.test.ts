/**
 * The update panel answers with decisions, not with restated rules, so the tests assert them across
 * the cases that decide an update: a verification that fails, a downgrade, a live session, a metered
 * connection, a delta that does not apply, a corrupt download, repeated failures, a forced security
 * update, a deferred one, and a certificate close to expiry.
 */
import { describe, expect, it } from 'vitest'
import {
  defaultUpdateCase,
  standingUpdateRules,
  updateFacts,
  type UpdateFact,
  updateSummary,
  type UpdateCase,
} from '@/lib/platform-update-facts'
import { createTranslator } from '@learning-hub/core/i18n'
import { en as laneEn } from '@learning-hub/core/i18n/catalogs/lanes/l8d-platform'
import { ar as laneAr } from '@learning-hub/core/i18n/catalogs/lanes/l8d-platform.ar'

/** The two translators the page itself builds, so the tests read the sentences a reader gets. */
const EN_TRANSLATOR = createTranslator('en', { en: laneEn, ar: laneAr })
const AR_TRANSLATOR = createTranslator('ar', { en: laneEn, ar: laneAr })
const EN = EN_TRANSLATOR.t.bind(EN_TRANSLATOR)
const AR = AR_TRANSLATOR.t.bind(AR_TRANSLATOR)

const sayOf = (fact: UpdateFact | undefined): string =>
  fact ? EN(fact.valueKey, fact.params, { isolate: false }) : ''
const labelOf = (fact: UpdateFact | undefined): string =>
  fact ? EN(fact.labelKey, fact.params, { isolate: false }) : ''


const base: UpdateCase = defaultUpdateCase()

const value = (input: UpdateCase, key: string): string =>
  sayOf(updateFacts(input, EN).find((fact) => fact.key === key))

describe('updateFacts', () => {
  it('applies only when the signature and every hash verified, and keeps the running version otherwise', () => {
    expect(value(base, 'verify')).toContain('Verified: sha256 over every file')
    expect(value({ ...base, fileHashesOk: false }, 'verify')).toBe(
      'Aborts and keeps the running version. Nothing is applied.',
    )
    expect(value({ ...base, manifestSignatureOk: false }, 'verify')).toBe(
      'Aborts and keeps the running version. Nothing is applied.',
    )
    expect(value(base, 'signature-retry')).toBe('Never retried with the same artifact.')
  })

  it('refuses a package older than the one running', () => {
    expect(value({ ...base, offeredVersion: 13 }, 'downgrade')).toContain('Accepted')
    expect(value({ ...base, offeredVersion: 12 }, 'downgrade')).toContain('Accepted')
    expect(value({ ...base, offeredVersion: 11 }, 'downgrade')).toContain(
      'an older package never installs',
    )
  })

  it('waits for a live session to end without downloading again, while the download continues', () => {
    expect(value(base, 'session')).toBe('Applies now.')
    const live = value({ ...base, sessionActive: true }, 'session')
    expect(live).toContain('applies when the session ends')
    expect(live).toContain('no second download')
    expect(live).toContain('it may')
  })

  it('holds a background download on a metered connection', () => {
    expect(value(base, 'metered')).toBe('Background download runs.')
    expect(value({ ...base, metered: true }, 'metered')).toBe(
      'Held while the connection is metered.',
    )
  })

  it('falls back to the full download when the delta does not apply', () => {
    expect(value(base, 'delta')).toBe('Applied.')
    expect(value({ ...base, deltaApplies: false }, 'delta')).toBe(
      'Falls back to the full download automatically.',
    )
  })

  it('re-fetches a corrupt download once and then surfaces the error', () => {
    expect(value(base, 'corrupt-download')).toBe('Discarded and fetched once more.')
    expect(value({ ...base, refetchesSoFar: 1 }, 'corrupt-download')).toBe(
      'Surfaces the error instead of fetching again.',
    )
  })

  it('pauses auto-retry after three failures in a row and names the failure states', () => {
    expect(value({ ...base, failuresInARow: 2 }, 'retry-pause')).toContain('Auto-retry continues')
    const paused = value({ ...base, failuresInARow: 3 }, 'retry-pause')
    expect(paused).toContain('Auto-retry pauses after 3 in a row')
    expect(paused).toContain('7 named states')
  })

  it('forces only a critical security update, at a safe point, and refuses deferral past the window', () => {
    expect(value(base, 'forced')).toContain('Never forced')
    expect(value({ ...base, updateKind: 'critical-security' }, 'forced')).toContain(
      'Applies at a safe-point',
    )
    expect(value({ ...base, updateKind: 'security', deferralAgeDays: 8 }, 'forced')).toContain(
      'Deferral refused',
    )
    expect(value({ ...base, updateKind: 'security', deferralAgeDays: 3 }, 'forced')).toContain(
      'Deferral allowed',
    )
    expect(
      value({ ...base, updateKind: 'regular', enterpriseDisablesDeferral: true }, 'forced'),
    ).toContain('Deferral refused')
  })

  it('sends the ready notice once per version', () => {
    expect(value(base, 'notification')).toBe('Sent once for this version, not again.')
    expect(value({ ...base, offeredVersion: 12 }, 'notification')).toBe(
      'Already sent for this version.',
    )
  })

  it('keeps user data out of the update slots', () => {
    expect(value(base, 'data-safety')).toContain('the database and settings live outside')
    expect(value(base, 'channels')).toContain('learning-hub')
    expect(value(base, 'channels')).toContain('channels do not share data')
    expect(value({ ...base, channel: 'nightly' }, 'channels')).toContain('learning-hub-beta')
  })

  it('removes app data on uninstall and never touches exported files', () => {
    const uninstall = value(base, 'uninstall')
    expect(uninstall).toContain('are never touched')
    expect(uninstall).toContain('no survey opens on its own')
    expect(value(base, 'integrity')).toContain('refuse-typed-error')
    expect(value(base, 'partial-install')).toContain('rollback on interruption')
    expect(value(base, 'partial-install')).toContain('offers repair-offer')
  })

  it('alerts on a certificate inside the 90, 30 and 7 day thresholds only', () => {
    expect(value({ ...base, certDaysRemaining: 180 }, 'cert')).toContain('No alert yet')
    expect(value({ ...base, certDaysRemaining: 60 }, 'cert')).toContain('Alerts, at 90, 30, 7 days')
    expect(value({ ...base, certDaysRemaining: 60 }, 'cert')).toContain('it does not')
  })
})

describe('standingUpdateRules', () => {
  it('lands an update in the inactive slot and rolls back an unconfirmed boot', () => {
    const rule = standingUpdateRules(EN).find((fact) => fact.key === 'slots')
    expect(sayOf(rule)).toContain('In the inactive slot (b while a runs)')
    expect(sayOf(rule)).toContain('rolls back')
  })

  it('names a missing Android ABI as a failure rather than installing the wrong one', () => {
    const rule = standingUpdateRules(EN).find((fact) => fact.key === 'android-variant')
    expect(sayOf(rule)).toContain('A named failure')
  })

  it('never skips notarization and never leaves a sideload build unsigned', () => {
    const notarization = standingUpdateRules(EN).find((fact) => fact.key === 'notarization')
    expect(sayOf(notarization)).toContain('never skipped as a workaround')
    const sideload = standingUpdateRules(EN).find((fact) => fact.key === 'sideload')
    expect(sayOf(sideload)).toContain('Signed and checksummed')
    expect(sayOf(sideload)).toContain('update-channel')
  })
})

describe('updateSummary', () => {
  it('carries every line with the rule that produced it, and no duplicate keys', () => {
    const summary = updateSummary(base, EN)
    const facts = [...updateFacts(base, EN), ...standingUpdateRules(EN)]
    for (const fact of facts) {
      expect(summary).toContain(`${labelOf(fact)}: ${sayOf(fact)}`)
      expect(sayOf(fact).trim()).not.toBe('')
      expect(fact.rule.trim()).not.toBe('')
    }
    const keys = facts.map((fact) => fact.key)
    expect(new Set(keys).size).toBe(keys.length)
  })
})
