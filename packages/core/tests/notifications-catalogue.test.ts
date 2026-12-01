/** The few notifications the app sends (AMB-3201). */
import { describe, expect, it } from 'vitest'
import {
  NOTICE_KINDS,
  canDisable,
  containsMarketingKind,
  sessionEndNotice,
  settingsRows,
  shape,
  syncFailureNotice,
} from '../src/notifications/catalogue'

describe('AMB-3201 notification catalogue', () => {
  it('has exactly four kinds', () => {
    expect(NOTICE_KINDS).toEqual(['break-reminder', 'session-end', 'sync-failure', 'security'])
  })

  it('cannot disable the security notice', () => {
    expect(canDisable('security')).toBe(false)
    expect(canDisable('break-reminder')).toBe(true)
  })

  it('sends one session end notice only when the view is not visible', () => {
    expect(sessionEndNotice({ viewVisible: true, alreadySent: false })).toBe(false)
    expect(sessionEndNotice({ viewVisible: false, alreadySent: true })).toBe(false)
    expect(sessionEndNotice({ viewVisible: false, alreadySent: false })).toBe(true)
  })

  it('sends at most one sync failure notice a day', () => {
    expect(syncFailureNotice({ sentToday: 0 })).toBe(true)
    expect(syncFailureNotice({ sentToday: 1 })).toBe(false)
  })

  it('has no marketing kind and one sentence with one action', () => {
    expect(containsMarketingKind()).toBe(false)
    expect(shape()).toEqual({ sentences: 1, actions: 1 })
  })

  it('lists all four kinds with their state', () => {
    const rows = settingsRows({
      'break-reminder': true,
      'session-end': true,
      'sync-failure': false,
      security: true,
    })
    expect(rows).toHaveLength(4)
    expect(rows.find((row) => row.kind === 'sync-failure')?.enabled).toBe(false)
  })
})
