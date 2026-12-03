import { describe, expect, it } from 'vitest'
import {
  INTERNAL_BUILD_EXPIRY_DAYS,
  SIMULATION_TOOLS,
  betaFeedbackRoute,
  dangerousToggleConfirm,
  destructiveDevActionConfirm,
  devOptionDocComplete,
  flagDefaultInRelease,
  flagStateSyncs,
  internalBuildRuns,
  internalFeaturesInRelease,
  simulationIndicator,
  verboseShowsSensitiveWarning,
} from '../src/platform-dev-edge'
import {
  DISPLAY_MIGRATION_BOUND_MS,
  INPUT_CHECKPOINT_BOUND_MS,
  WINDOW_TELEMETRY_FIELDS,
  blindWindowRestore,
  capabilityCheckSource,
  crossWindowEditChannel,
  mandatoryUpdateExplains,
  missingHapticsSurface,
  pickerCancelLeavesState,
  processDeathRestoration,
  startupDeepLinkHandling,
  systemHapticsOffRespected,
  tierDegradationExplained,
  wakeLockLeaksOnCrash,
  widgetProviderDeathRecovery,
  windowTelemetryIncludesTitles,
} from '../src/platform-os-edge'

describe('developer options edge', () => {
  it('confirms dangerous toggles and destructive actions (PLAT-794, PLAT-798)', () => {
    expect(dangerousToggleConfirm()).toBe('second-confirmation-naming-risk')
    expect(destructiveDevActionConfirm()).toBe('typed-confirmation')
  })

  it('warns on verbose and routes beta feedback privately (PLAT-795, PLAT-796)', () => {
    expect(verboseShowsSensitiveWarning()).toBe(true)
    expect(betaFeedbackRoute()).toBe('beta-channel')
  })

  it('defaults flags off and never syncs them (PLAT-797)', () => {
    expect(flagDefaultInRelease()).toBe(false)
    expect(flagStateSyncs()).toBe(false)
  })

  it('indicates simulations and expires internal builds (PLAT-799, PLAT-800)', () => {
    expect(SIMULATION_TOOLS).toContain('clock-skew')
    expect(simulationIndicator()).toBe('persistent')
    expect(INTERNAL_BUILD_EXPIRY_DAYS).toBe(90)
    expect(internalBuildRuns(89)).toBe(true)
    expect(internalBuildRuns(90)).toBe(false)
    expect(internalFeaturesInRelease()).toBe(false)
  })

  it('documents every option completely (PLAT-801)', () => {
    expect(devOptionDocComplete({ behavior: 'x', risk: 'y', resetPath: 'z' })).toBe(true)
    expect(devOptionDocComplete({ behavior: '', risk: 'y', resetPath: 'z' })).toBe(false)
  })
})

describe('os edge', () => {
  it('checkpoints input within bounds and restores exactly (PLAT-867)', () => {
    expect(INPUT_CHECKPOINT_BOUND_MS).toBe(2000)
    expect(processDeathRestoration()).toBe('exact-screen-state')
    expect(capabilityCheckSource()).toBe('runtime-apis')
  })

  it('keeps pickers, haptics and widgets honest (PLAT-869..873, PLAT-879)', () => {
    expect(pickerCancelLeavesState()).toBe(false)
    expect(systemHapticsOffRespected()).toBe(true)
    expect(widgetProviderDeathRecovery()).toBe('next-update-tick')
    expect(tierDegradationExplained()).toBe(true)
    expect(missingHapticsSurface()).toBe('silent-degrade')
    expect(mandatoryUpdateExplains()).toBe(true)
  })

  it('bounds display migration and never restores blindly (PLAT-882, PLAT-883)', () => {
    expect(DISPLAY_MIGRATION_BOUND_MS).toBe(1000)
    expect(blindWindowRestore()).toBe(false)
  })

  it('serializes cross-window edits and releases wake locks (PLAT-884, PLAT-885)', () => {
    expect(crossWindowEditChannel()).toBe('shared-store')
    expect(wakeLockLeaksOnCrash()).toBe(false)
    expect(startupDeepLinkHandling()).toBe('queue-until-router-ready')
  })

  it('records geometry only in window telemetry (PLAT-889)', () => {
    expect(WINDOW_TELEMETRY_FIELDS).toEqual(['geometry', 'display-count'])
    expect(windowTelemetryIncludesTitles()).toBe(false)
  })
})
