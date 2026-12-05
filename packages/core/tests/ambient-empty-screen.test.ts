import { describe, expect, it } from 'vitest'
import {
  DEFAULT_BACKGROUND,
  HINT_KEY,
  NEUTRAL_TOKENS,
  OFFLINE_NOTE_FADE_MS,
  OFFLINE_NOTE_KEY,
  afterSessionEnd,
  emptyScreenPlan,
} from '../src/ambient/empty-screen'

const base = {
  sessionRunning: false,
  offline: false,
  cachedData: false,
  firstUse: false,
  themeLoaded: true,
}

describe('empty ambient screen (AMB-1106)', () => {
  it('shows the clock, the timer while a session runs and a theme gradient', () => {
    const idle = emptyScreenPlan(base)
    expect(idle.sources).toEqual(['clock'])
    expect(idle.background).toBe(DEFAULT_BACKGROUND)
    expect(emptyScreenPlan({ ...base, sessionRunning: true }).sources).toEqual(['clock', 'timer'])
  })

  it('adds the offline line only when there is nothing cached', () => {
    const offline = emptyScreenPlan({ ...base, offline: true })
    expect(offline.offlineNoteKey).toBe(OFFLINE_NOTE_KEY)
    expect(offline.offlineNoteFadeMs).toBe(OFFLINE_NOTE_FADE_MS)
    const cached = emptyScreenPlan({ ...base, offline: true, cachedData: true })
    expect(cached.offlineNoteKey).toBeNull()
    expect(cached.sources).toEqual(['clock'])
  })

  it('keeps the clock with neutral tokens when the theme fails', () => {
    const plan = emptyScreenPlan({ ...base, themeLoaded: false })
    expect(plan.tokens).toBe(NEUTRAL_TOKENS)
    expect(plan.sources).toEqual(['clock'])
  })

  it('shows the hint once and never a button', () => {
    expect(emptyScreenPlan({ ...base, firstUse: true }).hintKey).toBe(HINT_KEY)
    expect(emptyScreenPlan(base).hintKey).toBeNull()
    expect(emptyScreenPlan(base).callToAction).toBe(false)
  })

  it('returns to the default scene when a session ends', () => {
    const plan = afterSessionEnd({
      offline: false,
      cachedData: false,
      firstUse: false,
      themeLoaded: true,
    })
    expect(plan.sources).toEqual(['clock'])
    expect(plan.background).toBe(DEFAULT_BACKGROUND)
  })
})
