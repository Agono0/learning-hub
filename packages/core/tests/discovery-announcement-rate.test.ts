/** Spec 26 DISC-061 rules 1 to 4: announcement coalescing. */
import { describe, expect, it } from 'vitest'
import {
  ANNOUNCEMENT_COALESCE_MS,
  AnnouncementCoalescer,
  RFC_ANNOUNCE_FLOOR_MS,
} from '../src/discovery/announce-rate'

const t0 = Date.parse('2026-12-01T22:00:00Z')

describe('announcement budget (rules 1 and 2)', () => {
  it('announces the first change immediately', () => {
    const coalescer = new AnnouncementCoalescer()
    expect(coalescer.request('startup', t0)).toEqual({ announceNow: true, reason: 'first_burst' })
  })

  it('coalesces changes inside the window into one later burst', () => {
    const coalescer = new AnnouncementCoalescer()
    coalescer.request('startup', t0)
    const first = coalescer.request('setting_change', t0 + 1_000)
    expect(first.announceNow).toBe(false)
    expect(first.scheduleAt).toBe(t0 + ANNOUNCEMENT_COALESCE_MS)
    expect(coalescer.pending).toBe(1)
  })

  it('never announces faster than the RFC floor', () => {
    const coalescer = new AnnouncementCoalescer()
    coalescer.request('startup', t0)
    expect(coalescer.request('name_change', t0 + RFC_ANNOUNCE_FLOOR_MS - 1).announceNow).toBe(false)
  })
})

describe('flapping settings (rule 3)', () => {
  it('turns a burst of toggles into one announcement', () => {
    const coalescer = new AnnouncementCoalescer()
    coalescer.request('startup', t0)
    for (let i = 1; i <= 5; i++) {
      expect(coalescer.request('setting_change', t0 + i * 100).announceNow).toBe(false)
    }
    expect(coalescer.pending).toBe(5)
    const flushed = coalescer.flush(t0 + ANNOUNCEMENT_COALESCE_MS)
    expect(flushed.announceNow).toBe(true)
    expect(flushed.reason).toBe('flapping_coalesced')
    expect(coalescer.pending).toBe(0)
  })

  it('does not flush before the window opens', () => {
    const coalescer = new AnnouncementCoalescer()
    coalescer.request('startup', t0)
    coalescer.request('setting_change', t0 + 100)
    const early = coalescer.flush(t0 + ANNOUNCEMENT_COALESCE_MS - 1)
    expect(early.announceNow).toBe(false)
    expect(early.scheduleAt).toBe(t0 + ANNOUNCEMENT_COALESCE_MS)
  })
})

describe('background scanning (rule 4)', () => {
  it('never causes an announcement', () => {
    const coalescer = new AnnouncementCoalescer()
    coalescer.request('startup', t0)
    expect(coalescer.request('background_scan', t0 + 10_000)).toEqual({
      announceNow: false,
      reason: 'background_scan_ignored',
    })
    expect(coalescer.pending).toBe(0)
  })
})
