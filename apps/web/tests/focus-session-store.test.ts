import { describe, expect, it } from 'vitest'
import {
  appendDiagnostic,
  clearSessionState,
  loadSessionState,
  saveSessionState,
  type StorageLike,
} from '../src/lib/focus-session-store'

function memory(): StorageLike & { map: Map<string, string> } {
  const map = new Map<string, string>()
  return {
    map,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  }
}

const state = {
  draft: {
    plannedMinutes: 25,
    breakIntervalMin: 45,
    breakLengthMin: 5,
    countdownSeconds: 0,
    keepRecords: true,
  },
  snapshot: {
    savedAtMs: 1000,
    phase: 'running' as const,
    paused: false,
    segments: [],
    runningSince: 1000,
    breakStartedAt: 0,
    breakSecondsTotal: 0,
    breakCount: 0,
    nextBreakAtFocused: null,
  },
  interruptions: { count: 1, totalAwaySeconds: 5, longestAwaySeconds: 5 },
}

describe('session state persistence (AMB-2900)', () => {
  it('round-trips and clears', () => {
    const s = memory()
    saveSessionState(s, state)
    expect(loadSessionState(s)?.snapshot.savedAtMs).toBe(1000)
    clearSessionState(s)
    expect(loadSessionState(s)).toBeNull()
  })

  it('tolerates corrupt payloads', () => {
    const s = memory()
    s.setItem('focus.session.state.v1', '{nope')
    expect(loadSessionState(s)).toBeNull()
  })

  it('saved state never carries an interruption type (AMB-2905)', () => {
    const s = memory()
    saveSessionState(s, state)
    expect(s.map.get('focus.session.state.v1')).not.toMatch(/"type"/)
  })
})

describe('diagnostics buffer (AMB-2905 rule 2)', () => {
  it('prunes entries older than 24 hours', () => {
    const s = memory()
    const now = 100 * 3600_000
    appendDiagnostic(s, { atMs: now - 25 * 3600_000, type: 'hidden', seconds: 4 }, now)
    const list = appendDiagnostic(s, { atMs: now, type: 'lock', seconds: 9 }, now)
    expect(list).toHaveLength(1)
    expect(list[0].type).toBe('lock')
  })
})
