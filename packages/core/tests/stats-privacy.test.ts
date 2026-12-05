import { describe, expect, it } from 'vitest'
import {
  SHARED_NUMBERS,
  defaultStats,
  enableSocial,
  exportAllowed,
  previewFor,
  thirdPartyAnalytics,
  turnStatsOff,
} from '../src/reading/stats-privacy'

describe('statistics privacy (RDX-005)', () => {
  it("local by default, synced to the reader's own devices, never social", () => {
    expect(defaultStats()).toEqual({
      syncOwnDevices: true,
      socialSurfaces: false,
      sharedNumbers: [],
    })
    expect(previewFor(defaultStats())).toEqual([])
  })

  it('an opt in names which numbers are shown', () => {
    const on = enableSocial(defaultStats(), ['pages', 'streak'])
    expect(on.socialSurfaces).toBe(true)
    expect(on.sharedNumbers).toEqual(['pages', 'streak'])
    expect(previewFor(on)).toEqual(['pages', 'streak'])
    expect(enableSocial(defaultStats(), []).socialSurfaces).toBe(false)
    expect(SHARED_NUMBERS).toContain('finished')
  })

  it('turning it off deletes per page history and keeps the totals', () => {
    const result = turnStatsOff(enableSocial(defaultStats(), ['pages']))
    expect(result.deleted).toBe('pageHistory')
    expect(result.kept).toBe('totals')
    expect(result.settings.socialSurfaces).toBe(false)
    expect(result.noteKey).toBe('l6.stats.offNote')
  })

  it('an export is only what the reader creates, and no third party sees an event', () => {
    expect(exportAllowed(true)).toBe(true)
    expect(exportAllowed(false)).toBe(false)
    expect(thirdPartyAnalytics()).toBe(false)
  })
})
