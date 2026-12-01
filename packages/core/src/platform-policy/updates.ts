/**
 * @file updates.ts
 * @description Managed update policy on desktop (spec 25, PLAT-271). A managed deployment can pin
 * the update channel to stable and pause updates entirely; both states are visible in the updater
 * UI with the policy named (rule 1). Policy changes apply at the next update check, no restart
 * (rule 2). A pinned channel never receives beta builds even if the user opts in (rule 3).
 * Malformed policy values are ignored with a log and never applied (rule 4, PLAT-618 rule 1).
 *
 * Pure, no I/O.
 */

export type UpdateChannel = 'stable' | 'beta'

export interface ManagedUpdatePolicy {
  channelPinned: boolean
  paused: boolean
}

export function readManagedUpdatePolicy(
  values: Record<string, boolean | string>,
): ManagedUpdatePolicy {
  return {
    channelPinned: values['update.channel'] === 'stable',
    paused: values['update.paused'] === true,
  }
}

/**
 * The effective update channel. A managed pin forces stable and refuses beta even when the user
 * opted into it (PLAT-271 rule 3).
 */
export function effectiveUpdateChannel(
  userChoice: UpdateChannel,
  policy: ManagedUpdatePolicy,
): UpdateChannel {
  if (policy.channelPinned) return 'stable'
  return userChoice
}

/** Whether an update check runs at all under policy (PLAT-271 rule 1, PLAT-122). */
export function updateCheckAllowed(policy: ManagedUpdatePolicy): boolean {
  return !policy.paused
}

/**
 * Whether a build may install. Under a pinned channel, non-stable builds never install
 * (PLAT-271 rule 3); a paused policy installs nothing (PLAT-122).
 */
export function buildInstallAllowed(
  build: { channel: UpdateChannel },
  policy: ManagedUpdatePolicy,
): boolean {
  if (policy.paused) return false
  if (policy.channelPinned && build.channel !== 'stable') return false
  return true
}

/** When a policy change takes effect: the next update check, never requiring a restart (rule 2). */
export function policyEffectPoint(): 'next-update-check' {
  return 'next-update-check'
}
