/**
 * The owner's three policy switches over workspace content (WPS-001, spec 15.106).
 *
 * A workspace holds three switches, each on by default and each named by what
 * it stops: public publishing, export, and duplication out to another
 * workspace. The rules that shape this module:
 *
 * - A switch off refuses the NEW act and never rewrites the past (rule 1). A
 *   form already public keeps serving and an export already downloaded stays
 *   downloaded. Containment of the future, honesty about the present.
 * - The refusal names the policy, not a mystery (rule 2): "this workspace's
 *   owner has turned off public publishing".
 * - Personal export always works (rule 3): a person's own data is theirs
 *   whatever the workspace decides, so the switch never becomes a data-rights
 *   blocker.
 * - Duplication within the workspace still works with duplication off
 *   (rule 4): the policy guards the boundary, not the plumbing.
 * - Only the owner flips a switch, every flip is audited with the old and the
 *   new state, and nobody is mailed per flip (rule 5) - the refusal at the act
 *   is the notice.
 * - Role and policy compose, and when the role is what binds the refusal says
 *   so, never the policy (rule 6).
 */

export const POLICY_SWITCH_KEYS = ['publishing', 'export', 'duplication'] as const

export type PolicySwitchKey = (typeof POLICY_SWITCH_KEYS)[number]

export interface PolicySwitchDef {
  key: PolicySwitchKey
  /** Settings column the switch persists to. */
  settingKey: string
  /** The switch's own words: what turning it off stops. */
  label: string
  /** What stays working while it is off - stated on the switch, not only here. */
  keepsWorking: string
}

export const POLICY_SWITCHES: Readonly<Record<PolicySwitchKey, PolicySwitchDef>> = {
  publishing: {
    key: 'publishing',
    settingKey: 'policyPublishing',
    label: 'Allow publishing forms and sites publicly',
    keepsWorking: 'Anything already public keeps serving; nothing is taken down.',
  },
  export: {
    key: 'export',
    settingKey: 'policyExport',
    label: 'Allow exporting workspace content',
    keepsWorking: 'A member can still export their own data.',
  },
  duplication: {
    key: 'duplication',
    settingKey: 'policyDuplication',
    label: 'Allow duplicating content into another workspace',
    keepsWorking: 'Duplicating inside this workspace still works.',
  },
}

export type PolicyState = Readonly<Record<PolicySwitchKey, boolean>>

/** Every switch starts on (rule 1: each is on by default). */
export const DEFAULT_POLICY_STATE: PolicyState = {
  publishing: true,
  export: true,
  duplication: true,
}

/**
 * The acts the switches govern. `export-personal` and `duplicate-within` are
 * listed because the rules carve them out explicitly, not because a switch can
 * ever refuse them.
 */
export const POLICY_ACTS = [
  'publish',
  'export-workspace',
  'export-personal',
  'duplicate-out',
  'duplicate-within',
] as const

export type PolicyAct = (typeof POLICY_ACTS)[number]

/** Which switch, if any, governs an act. */
export function switchForAct(act: PolicyAct): PolicySwitchKey | null {
  switch (act) {
    case 'publish':
      return 'publishing'
    case 'export-workspace':
      return 'export'
    case 'duplicate-out':
      return 'duplication'
    case 'export-personal':
    case 'duplicate-within':
      return null
  }
}

export type PolicyActDecision =
  | { allowed: true; governedBy: PolicySwitchKey | null }
  | {
      allowed: false
      /** Which rule refused: the role first, then the policy (rule 6). */
      blame: 'role' | 'policy'
      governedBy: PolicySwitchKey
      reason: string
    }

/**
 * Decide one act. `roleAllows` is the capability model's answer (ADX-002); the
 * policy only narrows it. A role refusal is reported as the role's, even when
 * the switch is also off, because naming the policy there would send the member
 * to the owner over a permission they never had.
 */
export function decidePolicyAct(input: {
  act: PolicyAct
  policies: PolicyState
  roleAllows: boolean
}): PolicyActDecision {
  const governedBy = switchForAct(input.act)
  if (!input.roleAllows) {
    return {
      allowed: false,
      blame: 'role',
      governedBy: governedBy ?? 'publishing',
      reason: 'your role in this workspace does not include this',
    }
  }
  if (governedBy === null || input.policies[governedBy]) {
    return { allowed: true, governedBy }
  }
  return { allowed: false, blame: 'policy', governedBy, reason: policyRefusalText(governedBy) }
}

/** The refusal in the member's words: the policy, named (rule 2). */
export function policyRefusalText(key: PolicySwitchKey): string {
  switch (key) {
    case 'publishing':
      return "this workspace's owner has turned off public publishing"
    case 'export':
      return "this workspace's owner has turned off exporting workspace content"
    case 'duplication':
      return "this workspace's owner has turned off copying content to another workspace"
  }
}

export interface PolicyChangeAudit {
  action: 'policy.changed'
  switchKey: PolicySwitchKey
  from: boolean
  to: boolean
  actorId: string
}

export type PolicyChangeDecision =
  | {
      ok: true
      audit: PolicyChangeAudit
      /** Rule 5: no mail per flip; the refusal at the act is the notice. */
      notifiesMembers: false
      /** Rule 1: turning a switch off changes no existing public or exported item. */
      rewritesExisting: false
    }
  | { ok: false; reason: string }

/**
 * Flip one switch. Owner only (rule 5); a flip to the value it already holds is
 * refused as a no-op rather than written as a change nobody made.
 */
export function decidePolicyChange(input: {
  actorIsOwner: boolean
  actorId: string
  switchKey: PolicySwitchKey
  current: PolicyState
  next: boolean
}): PolicyChangeDecision {
  if (!input.actorIsOwner) {
    return { ok: false, reason: 'only the workspace owner can change these switches' }
  }
  const from = input.current[input.switchKey]
  if (from === input.next) {
    return { ok: false, reason: 'that switch is already ' + (from ? 'on' : 'off') }
  }
  return {
    ok: true,
    audit: {
      action: 'policy.changed',
      switchKey: input.switchKey,
      from,
      to: input.next,
      actorId: input.actorId,
    },
    notifiesMembers: false,
    rewritesExisting: false,
  }
}

/** Parse a stored policy row, hardening missing columns to on. */
export function parsePolicyState(
  raw: Partial<Record<PolicySwitchKey, boolean | null>> | null,
): PolicyState {
  const out: Record<PolicySwitchKey, boolean> = { ...DEFAULT_POLICY_STATE }
  if (raw) {
    for (const key of POLICY_SWITCH_KEYS) {
      const value = raw[key]
      if (typeof value === 'boolean') out[key] = value
    }
  }
  return out
}
