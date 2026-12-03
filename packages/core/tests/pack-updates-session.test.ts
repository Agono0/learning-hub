import { describe, expect, it } from 'vitest'
import {
  UPDATE_CHECK_TRIGGERS,
  checkAllowed,
  decideUpdate,
  failedUpdate,
  versionForSession,
  versionLines,
} from '../src/audio/pack-updates/session-boundary'

const state = (over: Partial<Parameters<typeof decideUpdate>[0]['state']> = {}) => ({
  packId: 'rain',
  installedVersion: 2,
  availableVersion: 3,
  ...over,
})

describe('when a pack updates (AMB-3800)', () => {
  it('checks on app start and on marketplace open only', () => {
    expect(UPDATE_CHECK_TRIGGERS).toEqual(['app_start', 'marketplace_open'])
    expect(checkAllowed('app_start')).toBe(true)
    expect(checkAllowed('marketplace_open')).toBe(true)
    expect(checkAllowed('timer')).toBe(false)
    expect(checkAllowed('idle')).toBe(false)
  })

  it('applies between sessions when a newer version exists', () => {
    const d = decideUpdate({
      state: state(),
      trigger: 'app_start',
      sessionRunning: false,
      pinnedVersion: null,
    })
    expect(d).toEqual({ apply: true, reason: 'applies_between_sessions', targetVersion: 3 })
  })

  it('never applies while a session holds the pack', () => {
    const d = decideUpdate({
      state: state(),
      trigger: 'app_start',
      sessionRunning: true,
      pinnedVersion: null,
    })
    expect(d.apply).toBe(false)
    expect(d.reason).toBe('held_by_session')
  })

  it('never applies to a pack a session has open even if the session flag is missing', () => {
    const d = decideUpdate({
      state: state({ heldVersion: 2 }),
      trigger: 'marketplace_open',
      sessionRunning: false,
      pinnedVersion: null,
    })
    expect(d.reason).toBe('held_by_session')
  })

  it('a running session keeps the version it started with', () => {
    expect(versionForSession(state({ heldVersion: 2 }), 1)).toBe(2)
    expect(versionForSession(state(), 2)).toBe(2)
  })

  it('does nothing when no newer version exists', () => {
    expect(
      decideUpdate({
        state: state({ availableVersion: 2 }),
        trigger: 'app_start',
        sessionRunning: false,
        pinnedVersion: null,
      }).reason,
    ).toBe('no_update')
    expect(
      decideUpdate({
        state: state({ availableVersion: null }),
        trigger: 'app_start',
        sessionRunning: false,
        pinnedVersion: null,
      }).reason,
    ).toBe('no_update')
  })

  it('refuses a check asked for on a timer', () => {
    const d = decideUpdate({
      state: state(),
      trigger: 'timer',
      sessionRunning: false,
      pinnedVersion: null,
    })
    expect(d).toEqual({ apply: false, reason: 'check_trigger_only', targetVersion: null })
  })

  it('a pinned pack does not update', () => {
    const d = decideUpdate({
      state: state(),
      trigger: 'app_start',
      sessionRunning: false,
      pinnedVersion: 2,
    })
    expect(d.reason).toBe('pinned')
    expect(d.apply).toBe(false)
  })

  it('a failed update keeps the installed version and reports once', () => {
    const r = failedUpdate(state(), 'download failed')
    expect(r.installedVersion).toBe(2)
    expect(r.reported).toBe('download failed')
  })

  it('shows the installed and available versions as lines', () => {
    expect(versionLines(state())).toEqual({ installed: '2', available: '3' })
    expect(versionLines(state({ availableVersion: null }))).toEqual({
      installed: '2',
      available: null,
    })
  })
})
