/**
 * Password policy per workspace (PWC-001 to PWC-003, spec 15.31).
 *
 * A short closed set of rules with a reason each, the points where the policy bites, and
 * the honest statement of what a password rule cannot do.
 *
 * The rules this module holds:
 *
 * - The rule set is minimum length, a breached-password check and a reuse horizon, each
 *   with its one-line reason, and no composition rules or rotation (PWC-001 rules 1, 2 and
 *   5), with SSO members excluded and the exclusion stated (rule 3).
 * - Enforcement happens at set and change, a refusal names the failed rule, and tightening
 *   graces rather than locking anyone out unless the owner asks for an immediate change,
 *   which signs people out and says so (PWC-002).
 * - The screen says above the rules what passwords cannot do, and points at the two-factor
 *   requirement as the control that covers a stolen password (PWC-003).
 */

export interface PasswordPolicy {
  minLength: number
  breachCheck: boolean
  reuseHorizon: number
}

export const POLICY_RULES = [
  {
    key: 'minLength',
    label: 'Minimum length',
    reason: 'Length is the one thing that reliably makes guessing expensive.',
  },
  {
    key: 'breachCheck',
    label: 'Refuse known breached passwords',
    reason: 'A password already in a public breach list is a password attackers try first.',
  },
  {
    key: 'reuseHorizon',
    label: 'Must differ from recent passwords',
    reason: 'A reused password turns one old leak into a current one.',
  },
] as const

/** PWC-001 rule 5: the option that is deliberately absent, with the why. */
export const NO_ROTATION = {
  offered: false,
  why: 'Scheduled expiry is not offered. Forced rotation is the rule with the best-documented backfire: people add a number and a season.',
} as const

/** PWC-001 rules 2, 3 and 5: the screen, its reasons, the exclusion and the absence. */
export function policyScreen(policy: PasswordPolicy): {
  rules: readonly { key: string; label: string; reason: string; value: string }[]
  ssoExclusion: string
  noRotation: { offered: false; why: string }
} {
  return {
    rules: [
      {
        key: 'minLength',
        label: POLICY_RULES[0].label,
        reason: POLICY_RULES[0].reason,
        value: `at least ${policy.minLength} characters`,
      },
      {
        key: 'breachCheck',
        label: POLICY_RULES[1].label,
        reason: POLICY_RULES[1].reason,
        value: policy.breachCheck ? 'on' : 'off',
      },
      {
        key: 'reuseHorizon',
        label: POLICY_RULES[2].label,
        reason: POLICY_RULES[2].reason,
        value: `the last ${policy.reuseHorizon} passwords`,
      },
    ],
    ssoExclusion:
      "Members who sign in through your identity provider follow that provider's password rules. This policy does not apply to them.",
    noRotation: NO_ROTATION,
  }
}

/** PWC-001 rule 1: a closed set with stated bounds, refused with the bound named. */
export function validatePolicy(
  policy: PasswordPolicy,
): { ok: true } | { ok: false; reason: string } {
  if (!Number.isInteger(policy.minLength) || policy.minLength < 8 || policy.minLength > 64) {
    return { ok: false, reason: 'Minimum length is a whole number between 8 and 64.' }
  }
  if (
    !Number.isInteger(policy.reuseHorizon) ||
    policy.reuseHorizon < 0 ||
    policy.reuseHorizon > 24
  ) {
    return { ok: false, reason: 'The reuse horizon is a whole number between 0 and 24 passwords.' }
  }
  return { ok: true }
}

export type PasswordCheck =
  | { ok: true }
  | { ok: false; failedRule: 'minLength' | 'breachCheck' | 'reuseHorizon'; line: string }

/** PWC-002 rules 1 and 4: the failed rule is named, never a vague "not allowed". */
export function checkPassword(input: {
  password: string
  policy: PasswordPolicy
  breached: boolean
  previousPasswords: readonly string[]
}): PasswordCheck {
  if (input.password.length < input.policy.minLength) {
    return {
      ok: false,
      failedRule: 'minLength',
      line: `This password is shorter than the ${input.policy.minLength} characters this workspace requires.`,
    }
  }
  if (input.policy.breachCheck && input.breached) {
    return {
      ok: false,
      failedRule: 'breachCheck',
      line: 'This password appears in a known breach list. Choose one that has not been exposed.',
    }
  }
  if (input.policy.reuseHorizon > 0) {
    const recent = input.previousPasswords.slice(-input.policy.reuseHorizon)
    if (recent.includes(input.password)) {
      return {
        ok: false,
        failedRule: 'reuseHorizon',
        line: `This password was used in the last ${input.policy.reuseHorizon} changes. Choose a different one.`,
      }
    }
  }
  return { ok: true }
}

/** PWC-002 rule 2 and 3: tightening graces by default, and an immediate change says it signs people out. */
export function tighten(input: {
  membersBelow: number
  graceEndsAt: string
  forceImmediate: boolean
  sessionsEnded: number
}): { count: number; graceEndsAt: string; signsOut: boolean; line: string } {
  if (input.forceImmediate) {
    return {
      count: input.membersBelow,
      graceEndsAt: input.graceEndsAt,
      signsOut: true,
      line: `Changing now signs ${input.sessionsEnded} session${input.sessionsEnded === 1 ? '' : 's'} out and asks ${input.membersBelow} member${input.membersBelow === 1 ? '' : 's'} to set a compliant password at next sign-in.`,
    }
  }
  return {
    count: input.membersBelow,
    graceEndsAt: input.graceEndsAt,
    signsOut: false,
    line: `${input.membersBelow} member${input.membersBelow === 1 ? '' : 's'} are below the new rule. They are asked to change at next sign-in, before ${input.graceEndsAt}. Nobody is signed out.`,
  }
}

/** PWC-002 rule 4: the breach check's mechanism, said honestly in one line. */
export function breachMechanism(): { line: string } {
  return {
    line: 'Your password is checked against a list of known breached passwords by a hash prefix. The password itself never leaves the service in the clear.',
  }
}

/** PWC-002 rule 5: an invite under a policy states the rules on the accept screen. */
export function inviteRulesLine(policy: PasswordPolicy): { line: string } {
  return {
    line: `This workspace requires at least ${policy.minLength} characters${policy.breachCheck ? ', refuses known breached passwords' : ''}${policy.reuseHorizon > 0 ? `, and keeps the last ${policy.reuseHorizon} passwords out of use` : ''}.`,
  }
}

/** PWC-003 rules 1, 2 and 4: the note above the rules, its link, and what it claims. */
export function limitsNote(): {
  placement: 'above the rules'
  line: string
  effects: readonly string[]
  link: { to: string; line: string }
} {
  return {
    placement: 'above the rules',
    line: 'A password policy defends against guessing and reuse. It does nothing against a stolen password.',
    effects: ['makes guessing expensive', 'stops reuse of a leaked password'],
    link: {
      to: 'workspace-security/two-factor',
      line: 'Requiring a second factor covers the case this policy cannot: someone else holding the password.',
    },
  }
}

/** PWC-003 rule 3: when both controls are on, the posture reads as one line. */
export function combinedLine(input: { passwordPolicyOn: boolean; twoFactorOn: boolean }): string {
  if (input.passwordPolicyOn && input.twoFactorOn) {
    return "Passwords must meet this workspace's rules, and every member signs in with a second factor."
  }
  if (input.passwordPolicyOn) {
    return "Passwords must meet this workspace's rules. A second factor is not required."
  }
  if (input.twoFactorOn) {
    return 'Every member signs in with a second factor. No password rules are set.'
  }
  return 'No password rules are set and no second factor is required.'
}
