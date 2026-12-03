import { describe, expect, it } from 'vitest'
import {
  AUTOMATION_INTENTS,
  DEBUG_GATE_GESTURE_TAPS,
  EVICTION_STATES,
  QUOTA_WARNING_RATIO,
  TAB_LEADERSHIP_HANDOVER_MS,
  THREE_PANE_MIN_WIDTH,
  TWO_PANE_MIN_WIDTH,
  VERBOSE_LOGGING_TTL_MS,
  automationBroadcastReceivers,
  automationQueuesPastLock,
  betaFeedbackVisible,
  breakpointChangeAnimated,
  debugGateResetsOnSignOut,
  followerTabWrites,
  hingeAssumed,
  intentExtrasTrusted,
  intentReturnsContent,
  intentWriteWhileLocked,
  landscapeForced,
  paneLayout,
  persistenceRequested,
  postureChangeLosesState,
  qrScreenOrientation,
  quotaPressurePauses,
  quotaPressureTouchesUserData,
  releaseDebugEnablesHarness,
  rtlMirrorsPanes,
  sceneRestorationScope,
  syncRunsFromLeaderOnly,
  urlSchemeAcceptsWrites,
  verboseAddsContent,
} from '../src/platform-screens'

describe('layouts', () => {
  it('switches panes at the breakpoints (PLAT-370, PLAT-372)', () => {
    expect(paneLayout(839)).toBe('single')
    expect(paneLayout(840)).toBe('two-pane')
    expect(paneLayout(1280)).toBe('three-pane')
    expect(TWO_PANE_MIN_WIDTH).toBe(840)
    expect(THREE_PANE_MIN_WIDTH).toBe(1280)
    expect(breakpointChangeAnimated()).toBe(false)
  })

  it('survives posture changes and mirrors RTL without hinge assumptions (PLAT-370)', () => {
    expect(postureChangeLosesState()).toBe(false)
    expect(rtlMirrorsPanes()).toBe(true)
    expect(hingeAssumed()).toBe(false)
    expect(sceneRestorationScope()).toBe('per-scene')
  })

  it('never forces landscape and locks the QR screen to portrait (PLAT-373)', () => {
    expect(landscapeForced()).toBe(false)
    expect(qrScreenOrientation()).toBe('portrait-locked')
  })
})

describe('web storage', () => {
  it('pauses caches, never user data, under quota pressure (PLAT-400)', () => {
    expect(QUOTA_WARNING_RATIO).toBe(0.1)
    expect(quotaPressurePauses()).toEqual(['thumbnails', 'offline-media'])
    expect(quotaPressureTouchesUserData()).toBe(false)
  })

  it('requests persistence only with real data outside private mode (PLAT-401)', () => {
    expect(persistenceRequested(true, false)).toBe(true)
    expect(persistenceRequested(false, false)).toBe(false)
    expect(persistenceRequested(true, true)).toBe(false)
    expect(EVICTION_STATES).toEqual(['persistent', 'best-effort', 'session-only'])
  })

  it('elects one writer tab and syncs from the leader (PLAT-402)', () => {
    expect(TAB_LEADERSHIP_HANDOVER_MS).toBe(2000)
    expect(followerTabWrites()).toBe(false)
    expect(syncRunsFromLeaderOnly()).toBe(true)
  })
})

describe('developer options and automation', () => {
  it('gates debug surfaces and bounds verbose logging (PLAT-410, PLAT-411)', () => {
    expect(DEBUG_GATE_GESTURE_TAPS).toBe(7)
    expect(releaseDebugEnablesHarness()).toBe(false)
    expect(debugGateResetsOnSignOut()).toBe(true)
    expect(VERBOSE_LOGGING_TTL_MS).toBe(1800000)
    expect(verboseAddsContent()).toBe(false)
  })

  it('shows beta feedback only on beta (PLAT-412 rule 3)', () => {
    expect(betaFeedbackVisible('beta')).toBe(true)
    expect(betaFeedbackVisible('stable')).toBe(false)
  })

  it('limits intents and refuses writes while locked (PLAT-420..422)', () => {
    expect(AUTOMATION_INTENTS).toEqual(['add-item', 'due-today', 'search'])
    expect(intentReturnsContent()).toBe(false)
    expect(intentWriteWhileLocked()).toBe('refuse-open-unlock')
    expect(intentExtrasTrusted()).toBe(false)
    expect(automationBroadcastReceivers()).toEqual([])
    expect(urlSchemeAcceptsWrites()).toBe(false)
    expect(automationQueuesPastLock()).toBe(false)
  })
})
