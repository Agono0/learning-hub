import { describe, expect, it } from 'vitest'
import {
  CACHED_ENTRIES,
  NEVER_CACHED_ENTRIES,
  UPDATE_AFTER_SESSION_KEY,
  cacheEntryAllowed,
  installHint,
  offlineStart,
  updateDecision,
} from '../src/shell/install-shell'

describe('installable app shell (AMB-1006)', () => {
  it('offers the install hint once and dismisses it for good', () => {
    expect(installHint({ dismissed: false, alreadyInstalled: false })).toEqual({
      show: true,
      permanentDismiss: true,
    })
    expect(installHint({ dismissed: true, alreadyInstalled: false }).show).toBe(false)
    expect(installHint({ dismissed: false, alreadyInstalled: true }).show).toBe(false)
  })

  it('caches the shell and the snapshot and nothing personal', () => {
    expect(CACHED_ENTRIES).toEqual(['app-code', 'fonts', 'session-snapshot'])
    expect(NEVER_CACHED_ENTRIES).toContain('documents')
    expect(cacheEntryAllowed('session-snapshot')).toBe(true)
    expect(cacheEntryAllowed('notes')).toBe(false)
    expect(cacheEntryAllowed('documents')).toBe(false)
  })

  it('never applies an update during a running session', () => {
    expect(updateDecision({ sessionRunning: false })).toEqual({ apply: 'next-launch' })
    expect(updateDecision({ sessionRunning: true })).toEqual({
      apply: 'after-session',
      messageKey: UPDATE_AFTER_SESSION_KEY,
    })
  })

  it('opens the focus screen offline and disables what needs the network', () => {
    const withSnapshot = offlineStart({ snapshotAgeMs: 3_600_000 })
    expect(withSnapshot.screen).toBe('focus')
    expect(withSnapshot.showsAge).toBe(true)
    expect(withSnapshot.disabledActions).toEqual(['sync', 'share'])
    const without = offlineStart({ snapshotAgeMs: null })
    expect(without.showsAge).toBe(false)
    expect(without.disabledActions).toContain('start-session')
  })
})
