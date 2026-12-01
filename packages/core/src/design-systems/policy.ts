/**
 * The workspace design policy and how it is enforced (MKT-501).
 *
 * AS BUILT: applying a design safely stays in design-systems/selector.ts, the contrast gate in
 * design-systems/pairs.ts and workspace membership in workspaces/scope.ts. This module adds the
 * policy itself, the decision a request gets, the per member exception with its expiry, and the
 * fallback a member sees when their active design becomes forbidden.
 */

export const CONTRAST_LEVELS = ['AA', 'AAA'] as const
export type ContrastLevel = (typeof CONTRAST_LEVELS)[number]

export interface DesignPolicy {
  defaultDesignId: string | null
  allowMemberTheme: boolean
  allowSurfaceOverride: boolean
  minContrast: ContrastLevel
}

/** Nothing is locked until an admin sets something: members may theme and override, at AA. */
export const DEFAULT_POLICY: DesignPolicy = {
  defaultDesignId: null,
  allowMemberTheme: true,
  allowSurfaceOverride: true,
  minContrast: 'AA',
}

export interface PolicyException {
  memberId: string
  designId: string
  expiresAt: number
}

/** Rule 4: an exception never runs longer than 90 days. */
export const EXCEPTION_MAX_DAYS = 90

export function clampException(expiresAt: number, now: number): number {
  return Math.min(expiresAt, now + EXCEPTION_MAX_DAYS * 86_400_000)
}

export function exceptionApplies(
  exceptions: readonly PolicyException[],
  memberId: string,
  designId: string,
  now: number,
): boolean {
  return exceptions.some(
    (exception) =>
      exception.memberId === memberId &&
      exception.designId === designId &&
      exception.expiresAt > now,
  )
}

export type PolicyRefusal = 'member_theme' | 'surface_override' | 'contrast'

export interface PolicyRequest {
  memberId: string
  designId: string | null
  surfaceOverride: boolean
  /** The contrast level the chosen design actually reaches. */
  contrast: ContrastLevel
  now: number
}

export interface PolicyDecision {
  allowed: boolean
  refusal: PolicyRefusal | null
  /** The design the member ends up with when the request is refused. */
  effectiveDesignId: string | null
}

/**
 * Rules 1, 2 and 4: the server decides, an exception is per member and per design, and a refusal
 * still returns the design the member should see.
 */
export function decide(
  policy: DesignPolicy,
  exceptions: readonly PolicyException[],
  request: PolicyRequest,
): PolicyDecision {
  const excepted =
    request.designId !== null &&
    exceptionApplies(exceptions, request.memberId, request.designId, request.now)
  const refusal = (value: PolicyRefusal): PolicyDecision => ({
    allowed: false,
    refusal: value,
    effectiveDesignId: policy.defaultDesignId,
  })
  if (request.designId !== null && request.designId !== policy.defaultDesignId) {
    if (!policy.allowMemberTheme && !excepted) return refusal('member_theme')
  }
  if (request.surfaceOverride && !policy.allowSurfaceOverride && !excepted) {
    return refusal('surface_override')
  }
  const required: ContrastLevel = policy.minContrast
  if (required === 'AAA' && request.contrast !== 'AAA' && !excepted) return refusal('contrast')
  return {
    allowed: true,
    refusal: null,
    effectiveDesignId: request.designId ?? policy.defaultDesignId,
  }
}

export interface PolicyMessage {
  key: string
  /** Rule 3: the message names the admin role, never a person. */
  namesRole: 'admin'
  namesPerson: false
}

export function refusalMessage(refusal: PolicyRefusal): PolicyMessage {
  return { key: `design.policy.refused.${refusal}`, namesRole: 'admin', namesPerson: false }
}

export interface PolicyFallback {
  designId: string | null
  /** Rule 5: the member is told their design fell back, rather than silently losing it. */
  notice: boolean
}

/** Rule 5: a member whose active design becomes forbidden falls back to the default with a notice. */
export function fallbackOnPolicyChange(
  policy: DesignPolicy,
  activeDesignId: string | null,
  decision: PolicyDecision,
): PolicyFallback {
  if (decision.allowed) return { designId: activeDesignId, notice: false }
  return { designId: policy.defaultDesignId, notice: activeDesignId !== null }
}

/** Rule 7: a locked control carries a text label, not only an icon. */
export function lockBadge(
  policy: DesignPolicy,
): { icon: 'lock'; labelKey: 'design.policy.locked' } | null {
  const locked =
    !policy.allowMemberTheme ||
    !policy.allowSurfaceOverride ||
    policy.minContrast === 'AAA' ||
    policy.defaultDesignId !== null
  return locked ? { icon: 'lock', labelKey: 'design.policy.locked' } : null
}
