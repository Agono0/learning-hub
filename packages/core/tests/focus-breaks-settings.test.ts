/** Break settings and their defaults (AMB-2505). */
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_BREAK_SETTINGS,
  reset,
  setForMode,
  startSummary,
  syncsAcrossDevices,
  type BreakSettings,
} from '../src/focus/breaks/break-settings'

describe('AMB-2505 break settings', () => {
  it('states the defaults', () => {
    expect(DEFAULT_BREAK_SETTINGS).toEqual({
      enabled: true,
      intervalMinutes: 45,
      lengthMinutes: 5,
      nudgeForm: 'scene',
      movementPrompts: false,
    })
  })

  it('keeps each mode own settings', () => {
    const study: BreakSettings = { ...DEFAULT_BREAK_SETTINGS, intervalMinutes: 30 }
    const all = setForMode({ work: DEFAULT_BREAK_SETTINGS }, 'study', study)
    expect(all.study.intervalMinutes).toBe(30)
    expect(all.work.intervalMinutes).toBe(45)
    expect(all.study).not.toBe(study)
  })

  it('summarises the rhythm on the start screen, and says no breaks out loud', () => {
    expect(startSummary(DEFAULT_BREAK_SETTINGS)).toBe('A 5 minute break every 45 minutes.')
    expect(startSummary({ ...DEFAULT_BREAK_SETTINGS, enabled: false })).toBe('No breaks.')
  })

  it('resets every mode to the defaults after one confirmation', () => {
    const notConfirmed = reset({ confirmed: false, modes: ['study', 'work'] })
    expect(notConfirmed.askedOnce).toBe(true)
    expect(notConfirmed.settings).toEqual({})
    const confirmed = reset({ confirmed: true, modes: ['study', 'work'] })
    expect(confirmed.settings.study).toEqual(DEFAULT_BREAK_SETTINGS)
    expect(confirmed.settings.work).toEqual(DEFAULT_BREAK_SETTINGS)
  })

  it('never syncs the rhythm across devices', () => {
    expect(syncsAcrossDevices()).toBe(false)
  })
})
