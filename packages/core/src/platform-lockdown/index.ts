/**
 * @file index.ts
 * @description Lockdown Mode and hardened-runtime rules (spec 25, PLAT-028, PLAT-875).
 *
 * Pure, no I/O. Detection happens on the device and arrives here as a snapshot; these rules decide
 * what a hardened mode may degrade. Only the capabilities the mode actually disables are degraded
 * (PLAT-028 rule 1), every degradation is explained and never loses data (rule 2), privilege
 * prompts still apply (rule 3), and each release carries one Lockdown Mode device pass (rule 4).
 */

/** Hardened runtime modes the app has to survive (PLAT-028, PLAT-875 rule 1). */
export const HARDENED_MODES = ['standard', 'ios-lockdown', 'android-advanced-protection'] as const
export type HardenedMode = (typeof HARDENED_MODES)[number]

/** What detection reports about the device, before it is mapped to a mode. */
export interface HardenedFlags {
  /** iOS Settings > Privacy & Security > Lockdown Mode is on. */
  iosLockdownMode?: boolean
  /** Android Advanced Protection Mode is on. */
  androidAdvancedProtection?: boolean
}

/**
 * Map detection flags to a mode (PLAT-875 rule 1). Detection is best-effort: a missing flag means
 * `standard`, never a guess at a hardened mode, because degrading on a false positive takes working
 * features away from everyone else.
 */
export function detectHardenedMode(flags: HardenedFlags): HardenedMode {
  if (flags.iosLockdownMode) return 'ios-lockdown'
  if (flags.androidAdvancedProtection) return 'android-advanced-protection'
  return 'standard'
}

/** Platform capabilities a hardened mode can take away. */
export const HARDENED_CAPABILITIES = [
  'wasm-jit',
  'local-network-discovery',
  'background-refresh',
  'web-push',
] as const
export type HardenedCapability = (typeof HARDENED_CAPABILITIES)[number]

/** `unknown` means the platform documents no answer and the device pass has to settle it. */
export type CapabilityState = 'available' | 'disabled' | 'unknown'

/**
 * Capability state per mode. Lockdown Mode is documented to block just-in-time compilation; which
 * of the other webview features it restricts is `unknown` (PLAT-028 rule 1, "to be tested on
 * device"), so they are marked `unknown` rather than assumed either way.
 */
export const MODE_CAPABILITIES: Record<
  HardenedMode,
  Record<HardenedCapability, CapabilityState>
> = {
  standard: {
    'wasm-jit': 'available',
    'local-network-discovery': 'available',
    'background-refresh': 'available',
    'web-push': 'available',
  },
  'ios-lockdown': {
    'wasm-jit': 'disabled',
    'local-network-discovery': 'unknown',
    'background-refresh': 'unknown',
    'web-push': 'unknown',
  },
  'android-advanced-protection': {
    'wasm-jit': 'available',
    'local-network-discovery': 'unknown',
    'background-refresh': 'unknown',
    'web-push': 'unknown',
  },
}

/** Features whose availability depends on a hardened capability. */
export const HARDENED_FEATURES = [
  'core-notes',
  'core-review',
  'core-today',
  'study-plan-generation',
  'nearby-sync',
  'background-sync',
  'push-reminders',
] as const
export type HardenedFeature = (typeof HARDENED_FEATURES)[number]

/** The core flows that must keep working under every mode (PLAT-028 acceptance). */
export const CORE_FLOWS = ['core-notes', 'core-review', 'core-today'] as const

/** Which capabilities each feature needs, from the design rules. */
export const FEATURE_REQUIREMENTS: Record<HardenedFeature, readonly HardenedCapability[]> = {
  'core-notes': [],
  'core-review': [],
  'core-today': [],
  'study-plan-generation': ['wasm-jit'],
  'nearby-sync': ['local-network-discovery'],
  'background-sync': ['background-refresh'],
  'push-reminders': ['web-push'],
}

/** How a feature ends up behaving under a mode. */
export type FeatureState = 'available' | 'degraded' | 'unavailable'

/**
 * What a feature does under a mode (PLAT-028 rule 1). A feature is only unavailable when the mode
 * disables a capability it needs; an `unknown` capability degrades it, because an unverified
 * restriction is not a reason to turn a feature off.
 */
export function featureState(feature: HardenedFeature, mode: HardenedMode): FeatureState {
  const needed = FEATURE_REQUIREMENTS[feature]
  if (needed.length === 0) return 'available'
  const states = needed.map((capability) => MODE_CAPABILITIES[mode][capability])
  if (states.includes('disabled')) return 'unavailable'
  if (states.includes('unknown')) return 'degraded'
  return 'available'
}

/**
 * Whether core flows keep working under a mode (PLAT-028 rule 1). Core flows must not hard-depend
 * on just-in-time compilation, so a mode that blocks it still leaves them available.
 */
export function coreFlowNeedsJit(): false {
  return false
}

/** Whether a feature's behaviour under this mode has to be explained to the user. */
export function requiresExplanation(state: FeatureState): boolean {
  return state !== 'available'
}

/** Message key for a feature's degraded or unavailable explanation (PLAT-028 rule 2). */
export function degradationExplanationKey(feature: HardenedFeature): string {
  return `platform.lockdown.feature.${feature}`
}

/**
 * How a degraded feature reports itself. A feature that cannot run fails visibly with an
 * explanation, never silently (PLAT-028 rule 2), and the explanation is informational rather than
 * alarming (PLAT-875 rule 3).
 */
export function degradationFailureMode(): 'visible-explanation' {
  return 'visible-explanation'
}

/** Severity of the copy shown for a degradation; never an error-level alarm (PLAT-875 rule 3). */
export function degradationSeverity(): 'info' {
  return 'info'
}

/**
 * Whether a degradation can lose data. It never can: a feature that cannot run leaves the user's
 * data untouched and says so (PLAT-028 rule 2).
 */
export function degradationLosesData(): false {
  return false
}

/**
 * Whether local discovery still asks for its privilege prompts under a hardened mode (PLAT-028
 * rule 3, DISC-026). Lockdown Mode does not remove the need to ask.
 */
export function discoveryPromptRequired(): true {
  return true
}

/** One Lockdown Mode device pass per release, with these checks (PLAT-028 rule 4). */
export const LOCKDOWN_RELEASE_CHECKS = [
  'core-flows-on-lockdown-device',
  'degraded-features-explain-themselves',
  'discovery-still-asks',
  'local-sync-documented',
] as const
export type LockdownReleaseCheck = (typeof LOCKDOWN_RELEASE_CHECKS)[number]

/** The release checklist for a Lockdown Mode pass (PLAT-028 rule 4, PLAT-875 rule 2). */
export function releaseChecklist(): readonly LockdownReleaseCheck[] {
  return LOCKDOWN_RELEASE_CHECKS
}

/**
 * Whether the mode change forces affected features to be re-checked (PLAT-875 rule 4). Any change
 * of mode, in either direction, revalidates; turning Lockdown Mode off has to bring features back
 * without a relaunch.
 */
export function needsRevalidation(previous: HardenedMode, next: HardenedMode): boolean {
  return previous !== next
}
