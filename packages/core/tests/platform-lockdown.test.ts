import { describe, expect, it } from 'vitest'
import {
  CORE_FLOWS,
  FEATURE_REQUIREMENTS,
  HARDENED_CAPABILITIES,
  HARDENED_FEATURES,
  HARDENED_MODES,
  LOCKDOWN_RELEASE_CHECKS,
  MODE_CAPABILITIES,
  coreFlowNeedsJit,
  degradationExplanationKey,
  degradationFailureMode,
  degradationLosesData,
  degradationSeverity,
  detectHardenedMode,
  discoveryPromptRequired,
  featureState,
  needsRevalidation,
  releaseChecklist,
  requiresExplanation,
} from '../src/platform-lockdown'

describe('hardened mode detection', () => {
  it('maps flags to a mode and never guesses (PLAT-875 rule 1)', () => {
    expect(detectHardenedMode({})).toBe('standard')
    expect(detectHardenedMode({ iosLockdownMode: false })).toBe('standard')
    expect(detectHardenedMode({ iosLockdownMode: true })).toBe('ios-lockdown')
    expect(detectHardenedMode({ androidAdvancedProtection: true })).toBe(
      'android-advanced-protection',
    )
  })

  it('only marks capabilities the platform documents as disabled (PLAT-028 rule 1)', () => {
    expect(MODE_CAPABILITIES.standard['wasm-jit']).toBe('available')
    expect(MODE_CAPABILITIES['ios-lockdown']['wasm-jit']).toBe('disabled')
    // Unverified webview restrictions stay `unknown`, not assumed either way.
    expect(MODE_CAPABILITIES['ios-lockdown']['local-network-discovery']).toBe('unknown')
  })

  it('covers every capability in every mode', () => {
    for (const mode of HARDENED_MODES) {
      expect(Object.keys(MODE_CAPABILITIES[mode]).sort()).toEqual([...HARDENED_CAPABILITIES].sort())
    }
  })
})

describe('core flows under a hardened mode', () => {
  it('never hard-depends on just-in-time compilation (PLAT-028 rule 1)', () => {
    expect(coreFlowNeedsJit()).toBe(false)
    for (const flow of CORE_FLOWS) {
      expect(FEATURE_REQUIREMENTS[flow]).toEqual([])
      expect(featureState(flow, 'ios-lockdown')).toBe('available')
      expect(featureState(flow, 'android-advanced-protection')).toBe('available')
    }
  })

  it('keeps every feature available in standard mode', () => {
    for (const feature of HARDENED_FEATURES) {
      expect(featureState(feature, 'standard')).toBe('available')
    }
  })
})

describe('degradation follows the capability, not the mode', () => {
  it('turns a feature off only when its capability is disabled', () => {
    expect(featureState('study-plan-generation', 'ios-lockdown')).toBe('unavailable')
    expect(featureState('nearby-sync', 'ios-lockdown')).toBe('degraded')
  })

  it('degrades rather than disables when the restriction is unverified', () => {
    expect(featureState('push-reminders', 'ios-lockdown')).toBe('degraded')
    expect(featureState('background-sync', 'android-advanced-protection')).toBe('degraded')
  })

  it('explains every non-available state and nothing else (PLAT-028 rule 2)', () => {
    expect(requiresExplanation('available')).toBe(false)
    expect(requiresExplanation('degraded')).toBe(true)
    expect(requiresExplanation('unavailable')).toBe(true)
    expect(degradationExplanationKey('nearby-sync')).toBe('platform.lockdown.feature.nearby-sync')
  })

  it('gives every feature its own explanation key', () => {
    const keys = HARDENED_FEATURES.map(degradationExplanationKey)
    expect(new Set(keys).size).toBe(HARDENED_FEATURES.length)
  })
})

describe('degraded features fail visibly and calmly', () => {
  it('fails with an explanation instead of silently (PLAT-028 rule 2)', () => {
    expect(degradationFailureMode()).toBe('visible-explanation')
  })

  it('never loses data when a feature cannot run (PLAT-028 rule 2)', () => {
    expect(degradationLosesData()).toBe(false)
  })

  it('uses informational copy, not an alarm (PLAT-875 rule 3)', () => {
    expect(degradationSeverity()).toBe('info')
  })
})

describe('privilege prompts under a hardened mode', () => {
  it('still asks for local discovery permission (PLAT-028 rule 3)', () => {
    expect(discoveryPromptRequired()).toBe(true)
  })
})

describe('release pass and revalidation', () => {
  it('carries one Lockdown Mode device pass per release (PLAT-028 rule 4)', () => {
    expect(releaseChecklist()).toEqual([
      'core-flows-on-lockdown-device',
      'degraded-features-explain-themselves',
      'discovery-still-asks',
      'local-sync-documented',
    ])
    expect(releaseChecklist()).toBe(LOCKDOWN_RELEASE_CHECKS)
  })

  it('revalidates affected features whenever the mode changes (PLAT-875 rule 4)', () => {
    expect(needsRevalidation('standard', 'ios-lockdown')).toBe(true)
    expect(needsRevalidation('ios-lockdown', 'standard')).toBe(true)
    expect(needsRevalidation('ios-lockdown', 'ios-lockdown')).toBe(false)
  })
})
