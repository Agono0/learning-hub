/**
 * A password policy per workspace (PWC-001 to PWC-003, spec 15.31).
 *
 * The password rules a workspace can require of its members: the policy, when it
 * bites, and the honest limits of what a password rule can buy.
 *
 * The rules this module holds:
 *
 * - The rules offered are a stated, closed set - minimum length, a breach check,
 *   and a count of previous passwords a new one must differ from - with no
 *   arbitrary composition rules, because forced symbol soup buys length-theatre,
 *   not strength (rule 1).
 * - Each rule shows its reason in one line (rule 2), so an owner configures
 *   understanding, not superstition.
 * - The policy applies to password sign-in for the workspace's members; SSO
 *   members are governed by their provider and excluded, with the exclusion
 *   stated on the screen (rule 3).
 */

export const PASSWORD_POLICY_RULE_IDS = ['min-length', 'breach-check', 'reuse-horizon'] as const
export type PasswordPolicyRuleId = (typeof PASSWORD_POLICY_RULE_IDS)[number]

export interface PasswordPolicyRule {
  id: PasswordPolicyRuleId
  /** One line next to the control (rule 2). */
  reason: string
  /** Stated bounds for the rule's value. */
  min: number
  max: number
}

export const PASSWORD_POLICY_RULES: Readonly<Record<PasswordPolicyRuleId, PasswordPolicyRule>> = {
  'min-length': {
    id: 'min-length',
    reason: 'Length is the only rule that reliably slows guessing down.',
    min: 8,
    max: 64,
  },
  'breach-check': {
    id: 'breach-check',
    reason: 'A password already in a breach list is a password someone else already has.',
    min: 0,
    max: 1,
  },
  'reuse-horizon': {
    id: 'reuse-horizon',
    reason: 'Reusing a recent password makes an old leak work again.',
    min: 0,
    max: 10,
  },
}

export type PasswordPolicy = {
  minLength: number
  breachCheck: boolean
  reuseHorizon: number
}

export const DEFAULT_PASSWORD_POLICY: PasswordPolicy = {
  minLength: 8,
  breachCheck: true,
  reuseHorizon: 0,
}

export type PolicyChangeDecision =
  | {
      ok: true
      policy: PasswordPolicy
      /** Rule 1: nothing outside the closed set can be configured. */
      offersCompositionRules: false
      audit: { action: 'workspace.password_policy.changed'; actorId: string }
      /** Rule: the policy bites at the next password change, not by force. */
      bitesAt: 'next-password-change'
      /** Rule 3. */
      appliesToSsoMembers: false
    }
  | {
      ok: false
      /** The server's own sentence: the CLI, MCP and the headless server print it as it stands. */
      reason: string
      /** The same refusal as a catalog key, so a translated screen can say it in its own language. */
      reasonKey: PasswordPolicyRefusalKey
      /** The numbers the refusal names, for the key's placeholders. */
      params?: Record<string, string>
    }

/**
 * The refusals a policy change can return, as catalog keys (#4229).
 *
 * A template literal in core is a string no catalog can reach, so the form showed an English
 * sentence beside its own translated hints. `reason` stays for the surfaces that print it as it
 * stands; `reasonKey` is for the one that translates.
 */
export type PasswordPolicyRefusalKey =
  | 's39.pw.refusal.ownerOnly'
  | 's39.pw.refusal.minLength'
  | 's39.pw.refusal.reuseHorizon'

/** Set the policy. Owner only, bounds from the closed set (rule 1). */
export function decidePasswordPolicy(input: {
  actorIsOwner: boolean
  actorId: string
  next: PasswordPolicy
}): PolicyChangeDecision {
  if (!input.actorIsOwner)
    return {
      ok: false,
      reason: 'only the owner sets the password policy',
      reasonKey: 's39.pw.refusal.ownerOnly',
    }
  const minRule = PASSWORD_POLICY_RULES['min-length']
  const reuseRule = PASSWORD_POLICY_RULES['reuse-horizon']
  if (
    !Number.isInteger(input.next.minLength) ||
    input.next.minLength < minRule.min ||
    input.next.minLength > minRule.max
  ) {
    return {
      ok: false,
      reason: `the minimum length is between ${minRule.min} and ${minRule.max}`,
      reasonKey: 's39.pw.refusal.minLength',
      params: { min: String(minRule.min), max: String(minRule.max) },
    }
  }
  if (
    !Number.isInteger(input.next.reuseHorizon) ||
    input.next.reuseHorizon < reuseRule.min ||
    input.next.reuseHorizon > reuseRule.max
  ) {
    return {
      ok: false,
      reason: `the reuse horizon is between ${reuseRule.min} and ${reuseRule.max}`,
      reasonKey: 's39.pw.refusal.reuseHorizon',
      params: { min: String(reuseRule.min), max: String(reuseRule.max) },
    }
  }
  return {
    ok: true,
    policy: { ...input.next },
    offersCompositionRules: false,
    audit: { action: 'workspace.password_policy.changed', actorId: input.actorId },
    bitesAt: 'next-password-change',
    appliesToSsoMembers: false,
  }
}

/**
 * One refusal: the rule, the catalog key and its params, and the English text for a caller with no
 * catalog. The screen renders `key`; `message` is the fallback the way `retakeNoticeKey` keeps one.
 */
export interface PasswordFailure {
  rule: PasswordPolicyRuleId
  /** The catalog key the screen renders. Never a template built from `rule` at the call site. */
  key: string
  params: Record<string, number>
  /** English, for callers with no catalog. */
  message: string
}

export type PasswordCheck = { ok: true } | { ok: false; failures: PasswordFailure[] }

/** Check a candidate password against the policy and the member's own history. */
export function checkPassword(input: {
  candidate: string
  policy: PasswordPolicy
  previousPasswords: readonly string[]
  knownBreached: boolean
}): PasswordCheck {
  const failures: PasswordFailure[] = []
  if (input.candidate.length < input.policy.minLength) {
    failures.push({
      rule: 'min-length',
      key: 's39.pw.fail.min-length',
      params: { n: input.policy.minLength },
      message: `Use at least ${input.policy.minLength} characters.`,
    })
  }
  if (input.policy.breachCheck && input.knownBreached) {
    failures.push({
      rule: 'breach-check',
      key: 's39.pw.fail.breach-check',
      params: {},
      message: 'That password appears in a known breach. Choose another.',
    })
  }
  if (input.policy.reuseHorizon > 0) {
    const recent = input.previousPasswords.slice(-input.policy.reuseHorizon)
    if (recent.includes(input.candidate)) {
      failures.push({
        rule: 'reuse-horizon',
        key: 's39.pw.fail.reuse-horizon',
        params: { n: input.policy.reuseHorizon },
        // Names the unit: the same sentence without it said "in your last 5" and nothing said five
        // of what (#2982).
        message: `Choose a password you have not used in your last ${input.policy.reuseHorizon} passwords.`,
      })
    }
  }
  return failures.length === 0 ? { ok: true } : { ok: false, failures }
}

/**
 * Rule 3's exclusion, in the settings screen's own words, plus the honest limits
 * the screen states about what a policy can and cannot buy.
 */
export function policyScreenNotes(): {
  ssoExclusion: string
  honestLimits: readonly string[]
} {
  return {
    ssoExclusion:
      'Members who sign in through your identity provider are governed by its password rules, not these.',
    honestLimits: [
      'A password policy cannot stop a phished password; two-factor can.',
      'Composition rules are not offered because they push people toward predictable patterns.',
    ],
  }
}
