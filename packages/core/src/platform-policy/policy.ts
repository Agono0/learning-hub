/**
 * @file policy.ts
 * @description Managed-device policy rules (spec 25, PLAT-270, PLAT-272, PLAT-273, PLAT-618..625).
 *
 * Pure, no I/O. Detection never blocks the app (PLAT-270 rule 2) and the app never detects or
 * evades MDM vendors (rule 4). Work-profile policy stays inside the profile; personal data never
 * enters policy scope (PLAT-621 rules 1 and 2). No organization-bound network call exists in v1
 * (PLAT-273 rule 2).
 */

/** Features an organization can switch off independently (PLAT-272 rule 1, proposal set). */
export const POLICY_CONTROLLED_FEATURES = ['local-sync', 'export', 'diagnostics-export'] as const
export type PolicyControlledFeature = (typeof POLICY_CONTROLLED_FEATURES)[number]

/**
 * Whether a policy-disabled feature's code path runs. Hiding the UI alone is not enforcement: the
 * code path refuses too (PLAT-272 rule 2). Existing data created with the feature stays readable
 * in any state; disabling never deletes (rule 3).
 */
export function featureCodePathAllowed(
  feature: PolicyControlledFeature,
  disabled: readonly string[],
): boolean {
  return !disabled.includes(feature)
}

export function existingDataReadable(): true {
  return true
}

/** The v1 policy key schema: name, type and default. Unknown keys are ignored (PLAT-618 rule 3). */
export interface PolicyKeySpec {
  type: 'boolean' | 'string'
  default: boolean | string
}

export const POLICY_SCHEMA: Readonly<Record<string, PolicyKeySpec>> = {
  'local-sync.disabled': { type: 'boolean', default: false },
  'export.disabled': { type: 'boolean', default: false },
  'diagnostics-export.disabled': { type: 'boolean', default: false },
  'update.channel': { type: 'string', default: 'stable' },
  'update.paused': { type: 'boolean', default: false },
  'sign-out.enforced': { type: 'boolean', default: false },
  'sync.managed-networks-only': { type: 'boolean', default: false },
  'sync.off-on-metered': { type: 'boolean', default: false },
}

export interface PolicyParseResult {
  values: Record<string, boolean | string>
  /** Keys whose values were malformed (type mismatches count, PLAT-618 rule 2). */
  rejected: string[]
  /**
   * Keys this build's schema does not carry. They apply nothing (rule 3) and are reported so a
   * console can say how many keys a pushed policy carried that this build ignored.
   */
  dropped: string[]
}

/**
 * Parse a pushed policy payload. Malformed values are rejected so the last good value stays
 * (PLAT-618 rule 1); unknown keys apply nothing (rule 3) and are listed in `dropped`. The rejected
 * list feeds a redacted diagnostics entry (rule 4).
 */
export function parsePolicyPayload(payload: Record<string, unknown>): PolicyParseResult {
  const values: Record<string, boolean | string> = {}
  const rejected: string[] = []
  const dropped: string[] = []
  for (const [key, raw] of Object.entries(payload)) {
    const spec = POLICY_SCHEMA[key]
    if (!spec) {
      dropped.push(key)
      continue
    }
    if (typeof raw !== spec.type) {
      rejected.push(key)
      continue
    }
    values[key] = raw as boolean | string
  }
  return { values, rejected, dropped }
}

/**
 * Resolve conflicting policy sources. Platform precedence (user versus device versus cloud)
 * applies first; when precedence is ambiguous the more restrictive value wins (PLAT-619 rule 2)
 * and the conflict logs (rule 3). For boolean feature switches, restrictive means disabled.
 */
export function resolveBooleanConflict(
  a: boolean | undefined,
  b: boolean | undefined,
): {
  value: boolean | undefined
  conflict: boolean
} {
  if (a === undefined) return { value: b, conflict: false }
  if (b === undefined) return { value: a, conflict: false }
  if (a === b) return { value: a, conflict: false }
  return { value: true, conflict: true }
}

/**
 * Whether a mid-session policy change applies now or at the next safe boundary (PLAT-620 rule 1).
 * Session-disrupting policies wait; everything else applies live. Sync policy changes drain
 * sessions before taking effect (rule 3).
 */
export type PolicyApplyTiming = 'live' | 'next-safe-boundary' | 'after-sync-drain'

export function policyApplyTiming(key: string): PolicyApplyTiming {
  if (
    key === 'local-sync.disabled' ||
    key === 'sync.managed-networks-only' ||
    key === 'sync.off-on-metered'
  ) {
    return 'after-sync-drain'
  }
  if (key === 'sign-out.enforced') return 'next-safe-boundary'
  return 'live'
}

/**
 * Whether a parsed policy asks for a sign-out. The value applies at the next safe boundary rather
 * than mid-session (PLAT-620 rule 1), and a payload that does not carry the key leaves it off.
 */
export function signOutEnforced(values: Record<string, boolean | string>): boolean {
  return values['sign-out.enforced'] === true
}

/** What a policy event log line may carry: policy keys only, never values with content (PLAT-620 rule 4). */
export function policyEventFields(): readonly ['key', 'action', 'at'] {
  return ['key', 'action', 'at']
}

/**
 * Local-sync policy (PLAT-624 rule 1): disabled, restricted to managed networks, or off on
 * metered links. Disabling also disables discovery (rule 2).
 */
export interface SyncPolicyDecision {
  syncAllowed: boolean
  discoveryAllowed: boolean
  reason: 'disabled' | 'unmanaged-network' | 'metered-link' | null
}

export function decideSyncPolicy(
  values: Record<string, boolean | string>,
  network: { managed: boolean; metered: boolean },
): SyncPolicyDecision {
  if (values['local-sync.disabled'] === true) {
    return { syncAllowed: false, discoveryAllowed: false, reason: 'disabled' }
  }
  if (values['sync.managed-networks-only'] === true && !network.managed) {
    return { syncAllowed: false, discoveryAllowed: false, reason: 'unmanaged-network' }
  }
  if (values['sync.off-on-metered'] === true && network.metered) {
    return { syncAllowed: false, discoveryAllowed: true, reason: 'metered-link' }
  }
  return { syncAllowed: true, discoveryAllowed: true, reason: null }
}

/**
 * Unenrollment (PLAT-623). Locks lift without touching user-set values (rule 1); a setting
 * reverts to default only where policy forced it and the user never chose (rule 2).
 */
export type UnenrollAction = 'keep-user-value' | 'revert-to-default' | 'keep'

export function unenrollSetting(setting: {
  userChose: boolean
  policyForced: boolean
}): UnenrollAction {
  if (setting.userChose) return 'keep-user-value'
  if (setting.policyForced) return 'revert-to-default'
  return 'keep'
}

/** The settings affordance for a managed device (PLAT-270 rule 3, PLAT-272 rule 4). */
export function managedSettingsLine(managed: boolean): 'managed-line' | null {
  return managed ? 'managed-line' : null
}

/** Whether any organization-bound network call may exist: no, in v1 (PLAT-273 rule 2). */
export function organizationEndpointAllowed(): false {
  return false
}
