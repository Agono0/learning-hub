import { describe, expect, it } from 'vitest'
import {
  ASK_CONTEXT,
  DENIAL_HARD_STOP,
  PERMISSION_IDS,
  askPreferenceSyncs,
  batteryExemptionJustification,
  batteryExemptionRequired,
  cameraDenialFallbacks,
  canPrompt,
  detectionMayThrow,
  discoveryStartAllowed,
  fullPhotoLibraryAccessAsked,
  localNetworkStatus,
  nearbyDenialEffects,
  permanentDenialRoute,
  promptAllowed,
  pushGranted,
  recordingIndicatorVisible,
  reminderScheduling,
  revocationDuringUse,
  scanFramesPersisted,
} from '../src/platform-permissions'

describe('catalog and prompting', () => {
  it('lists the catalog and never prompts manual capabilities (PLAT-926, PLAT-927)', () => {
    expect(PERMISSION_IDS).toContain('camera')
    expect(PERMISSION_IDS).toHaveLength(9)
    expect(canPrompt('camera')).toBe(true)
    expect(canPrompt('exact_alarms')).toBe(false)
    expect(canPrompt('battery_optimization')).toBe(false)
    expect(detectionMayThrow()).toBe(false)
  })

  it('asks in context, never at install (PLAT-144, PLAT-147)', () => {
    expect(ASK_CONTEXT.camera).toBe('qr-or-capture-scanner-opened')
    expect(ASK_CONTEXT.microphone).toBe('first-record-tap')
    expect(ASK_CONTEXT.photos).toBe('never-system-picker-only')
  })
})

describe('per-permission rules', () => {
  it('resolves push only with permission and a subscription (PLAT-141 rule 1)', () => {
    expect(pushGranted(true, true)).toBe(true)
    expect(pushGranted(true, false)).toBe(false)
    expect(pushGranted(false, true)).toBe(false)
  })

  it('degrades reminders honestly without exact alarms or the exemption (PLAT-142, PLAT-143)', () => {
    expect(reminderScheduling(false)).toBe('inexact-with-notice')
    expect(reminderScheduling(true)).toBe('exact')
    expect(batteryExemptionRequired()).toBe(false)
    expect(batteryExemptionJustification('reminders')).toBe(true)
    expect(batteryExemptionJustification('sync')).toBe(false)
  })

  it('keeps camera and nearby denial fallbacks working (PLAT-144, PLAT-146)', () => {
    expect(cameraDenialFallbacks()).toEqual(['typed-code', 'manual-entry'])
    expect(scanFramesPersisted()).toBe(false)
    expect(nearbyDenialEffects()).toContain('lan-keeps-working')
  })

  it('models local network states per platform (PLAT-145)', () => {
    expect(localNetworkStatus('ios')).toBe('undetermined')
    expect(localNetworkStatus('other')).toBe('unsupported')
    expect(discoveryStartAllowed(false)).toBe(false)
    expect(discoveryStartAllowed(true)).toBe(true)
  })

  it('never asks for full photo-library access (PLAT-148)', () => {
    expect(fullPhotoLibraryAccessAsked()).toBe(false)
    expect(recordingIndicatorVisible()).toBe(true)
  })
})

describe('fatigue and denial states', () => {
  it('hard-stops after repeated denials and honors snooze (PLAT-149, PLAT-733)', () => {
    expect(DENIAL_HARD_STOP).toBe(3)
    expect(promptAllowed(0, false)).toBe(true)
    expect(promptAllowed(3, false)).toBe(false)
    expect(promptAllowed(1, true)).toBe(false)
  })

  it('routes permanent denial to settings and ends revoked operations with a reason (PLAT-730, PLAT-732)', () => {
    expect(permanentDenialRoute()).toBe('system-settings')
    expect(revocationDuringUse()).toBe('end-operation-with-reason')
  })

  it('keeps ask preferences device-local (PLAT-929)', () => {
    expect(askPreferenceSyncs()).toBe(false)
  })
})
