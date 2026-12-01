/**
 * The platform mark on a public form (PMK-001/PMK-002, spec 14.115).
 *
 * Our own name on someone else's form. Free-plan forms carry one small credit
 * line in the footer; a paid plan gains the switch that removes it. The mark is
 * one line of text with a link: never a logo banner, never animated, never
 * injected mid-form, because a host's mark should read as a credit rather than
 * a billboard.
 *
 * Two rules shape the code here. The screen tells the truth on every plan: on
 * free the mark is shown as on, with the paid plan named as the way to remove
 * it, and there is no disabled toggle that teases (ENT-003's refusal
 * discipline). And the credit belongs on the page, not in the respondent's
 * artifacts: it never appears in an export, an email, a receipt, a QR payload
 * or a printed blank form.
 */
import { resolveEntitlements, type EntitlementSet } from '../plans/resolve'

/** The feature key a plan gates the switch on. It sits in the resolver's
 * hosted-feature list, so a grant or a restriction can reach it like any other
 * (ENT-002 rule 2: checks read the resolved set, never the plan name). */
export const PLATFORM_MARK_FEATURE = 'remove_platform_mark'

/** Our name, as the credit prints it. Latin in every locale: a translated
 * product name is a different product. */
export const PLATFORM_MARK_NAME = 'Learning HUB'

/** Where the credit links. SIT-006's referrer discipline applies to the page
 * that hosts it, not to this constant. */
export const PLATFORM_MARK_URL = 'https://learninghub.app'

/**
 * The surfaces the credit is allowed on. Only the page: everything else is
 * somebody's artifact, and a credit line on a classroom handout is advertising
 * to the wrong audience (rules 4 and 5).
 */
export const PLATFORM_MARK_SURFACES = ['page', 'export', 'email', 'receipt', 'qr', 'print'] as const
export type PlatformMarkSurface = (typeof PLATFORM_MARK_SURFACES)[number]

/** True only for the page. Stated as a function so every other surface has to
 * say its name to opt in, and none does. */
export function markAllowedOn(surface: PlatformMarkSurface): boolean {
  return surface === 'page'
}

/** What the render needs to know: show the line, and may this workspace hide
 * it at all. */
export interface PlatformMarkState {
  show: boolean
  /** True when the resolved set carries the feature, which is what the
   * settings screen reads to decide between a switch and a truthful sentence. */
  canHide: boolean
}

/**
 * The state of the mark for one workspace.
 *
 * `hideMark` is the workspace's own setting. On a plan without the feature it
 * is ignored rather than honoured quietly: the free screen says the mark is on
 * and names the paid plan, so a stale flag from a downgrade can never make the
 * page and the settings disagree.
 */
export function platformMarkState(input: {
  /** The resolved set, or the plan id to resolve. A resolved set wins, because
   * grants and restrictions live there and a plan name cannot carry them. */
  entitlements?: EntitlementSet
  planId?: string
  hideMark?: boolean
  now?: string
}): PlatformMarkState {
  const set =
    input.entitlements ??
    resolveEntitlements({
      planId: input.planId ?? 'free',
      now: input.now ?? new Date().toISOString(),
    })
  const canHide = set.features[PLATFORM_MARK_FEATURE] === true
  return { show: canHide ? input.hideMark !== true : true, canHide }
}

/**
 * The owner's branding may not imitate ours (PMK-002 rule 2): a form that looks
 * operated by us is a trust problem with a stylesheet, and respondents should
 * never think their answers go to the platform.
 *
 * Returns the refusal code, or null when the branding is the owner's own.
 */
export function brandingImitationRefusal(input: {
  /** The branding name or text the owner typed. */
  text?: string
  /** True when the uploaded mark is our logo (matched by the caller, which has
   * the image; this module only holds the decision). */
  usesOurMark?: boolean
}): 'branding_name_ours' | 'branding_mark_ours' | null {
  if (input.usesOurMark === true) return 'branding_mark_ours'
  const text = (input.text ?? '').toLowerCase()
  // The product's name in any of the shapes an owner would type it, plus the
  // bare host, because "learninghub" on a form reads as operated by us too.
  const ours = ['learning hub', 'learninghub', 'learning-hub']
  return ours.some((name) => text.includes(name)) ? 'branding_name_ours' : null
}
