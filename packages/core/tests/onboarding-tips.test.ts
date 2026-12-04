/**
 * The onboarding tip rules (spec 13.1328 replay, 13.1339 reset).
 *
 * Pure rules, no database: a tip that was never shown is showable, a shown tip counts its showings,
 * a silenced tip never comes back on its own, a replay brings it back exactly once, and a reset
 * returns every tip to its untouched state without touching anything else.
 */
import { describe, expect, it } from 'vitest'
import {
  TIP_IDS,
  emptyTip,
  markSeen,
  replayTip,
  resetTips,
  shouldShowTip,
  silenceTip,
  tipSummary,
} from '../src/onboarding-tips/tips'

const NOW = '2026-12-04T12:00:00.000Z'

describe('tip rules', () => {
  it('ships at least one tip id, all unique', () => {
    expect(TIP_IDS.length).toBeGreaterThan(0)
    expect(new Set(TIP_IDS).size).toBe(TIP_IDS.length)
  })

  it('shows a tip that was never shown', () => {
    expect(shouldShowTip(null)).toBe(true)
    expect(shouldShowTip(emptyTip(TIP_IDS[0]!))).toBe(true)
  })

  it('counts showings and keeps the latest time', () => {
    const once = markSeen(emptyTip(TIP_IDS[0]!), NOW)
    const twice = markSeen(once, '2026-12-05T09:00:00.000Z')
    expect(twice.seenCount).toBe(2)
    expect(twice.lastSeenAt).toBe('2026-12-05T09:00:00.000Z')
  })

  it('stops showing a silenced tip, and a replay shows it once more', () => {
    const silenced = silenceTip(markSeen(emptyTip(TIP_IDS[0]!), NOW), NOW)
    expect(shouldShowTip(silenced)).toBe(false)
    const replayed = replayTip(silenced)
    expect(replayed.silencedAt).toBeNull()
    expect(shouldShowTip(replayed)).toBe(true)
    // A replay does not count as a showing.
    expect(replayed.seenCount).toBe(1)
  })

  it('reset brings every hidden tip back and changes nothing else (13.1339)', () => {
    const states = TIP_IDS.map((id) => silenceTip(markSeen(emptyTip(id), NOW), NOW))
    const reset = resetTips(states, '2026-12-06T00:00:00.000Z')
    expect(reset).toHaveLength(TIP_IDS.length)
    for (const state of reset) {
      expect(state.silencedAt).toBeNull()
      // A reset is not a history wipe: how often a tip was shown stays true.
      expect(state.seenCount).toBe(1)
    }
  })

  it('summarizes how many tips are hidden out of how many exist', () => {
    const states = TIP_IDS.map((id) => emptyTip(id))
    states[0] = silenceTip(states[0]!, NOW)
    const summary = tipSummary(states)
    expect(summary.total).toBe(TIP_IDS.length)
    expect(summary.silenced).toBe(1)
    expect(summary.seen).toBe(0)
  })
})
