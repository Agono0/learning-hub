/**
 * @file protection.ts
 * @description Capture protection, debugger response, rooted policy, SDK risk and accessibility
 * conflicts (spec 25, PLAT-658, PLAT-659, PLAT-661, PLAT-662, PLAT-664, PLAT-665).
 *
 * Pure, no I/O. Protection applies to sensitive screens only; usability wins everywhere else
 * (PLAT-658 rule 3). Detection is best-effort everywhere and never destroys data.
 */

/** Sensitive screens that request capture protection (PLAT-658 rule 1). */
export type SensitiveScreen = 'recovery-codes' | 'pairing' | 'vault-secret' | 'ordinary'

export function requestsCaptureProtection(screen: SensitiveScreen): boolean {
  return screen !== 'ordinary'
}

/**
 * What a sensitive screen does where capture protection is unsupported: warn before showing
 * secrets (PLAT-658 rule 2).
 */
export function unprotectedSensitiveScreen(): 'warn-before-secrets' {
  return 'warn-before-secrets'
}

/**
 * When capture protection conflicts with a screen reader, accessibility wins and the user is
 * informed (PLAT-665 rule 1).
 */
export type CaptureConflictResolution = 'accessibility-wins-inform-user'

export function resolveCaptureAccessibilityConflict(): CaptureConflictResolution {
  return 'accessibility-wins-inform-user'
}

/** Presentation mode filters sensitive surfaces deliberately (PLAT-659 rule 3). */
export function presentationModeIncludes(screen: SensitiveScreen): boolean {
  return screen === 'ordinary'
}

/**
 * Debugger or tamper detection response (PLAT-662 rule 2): degrade secrets display, never
 * destroy data. False positives log for support (rule 4).
 */
export type DebuggerResponse = 'hide-secrets' | 'none'

export function debuggerResponse(detected: boolean): DebuggerResponse {
  return detected ? 'hide-secrets' : 'none'
}

export function dataDestructionAllowedOnDetection(): false {
  return false
}

/**
 * Rooted-device policy (PLAT-661): warn-not-block by default (rule 1) with a plain-words warning
 * (rule 2); enterprise policy may mandate blocking (rule 3).
 */
export type RootedPolicy = 'warn' | 'block'

export function rootedDevicePolicy(enterpriseMandatesBlock: boolean): RootedPolicy {
  return enterpriseMandatesBlock ? 'block' : 'warn'
}

/**
 * Whether an SDK may receive vault content: only when the SDK is the editor itself (PLAT-664
 * rule 2). Telemetry SDKs follow the opt-out rules without exception (rule 4).
 */
export function sdkMayReceiveVaultContent(sdk: { isEditor: boolean }): boolean {
  return sdk.isEditor
}
