/**
 * What the wrap up must not do (spec 08 file 16, AMB-1606). The list a copy
 * review and a UI test check, so a calm moment cannot become a growth surface.
 */

/** Rules 1, 2, 3, 4, 5 and 6: nothing from this list may appear on the wrap up. */
export const PROHIBITED_WRAP_UP_ELEMENTS = [
  'upsell',
  'feature-promotion',
  'rating-request',
  'newsletter',
  'countdown',
  'streak-at-risk',
  'comparison',
  'confetti',
  'autoplay-audio',
  'permission-request',
  'hidden-default-action',
] as const

export type ProhibitedElement = (typeof PROHIBITED_WRAP_UP_ELEMENTS)[number]

/** Rule 7: what the UI test asserts is absent. */
export function violationsPresent(present: string[]): string[] {
  return PROHIBITED_WRAP_UP_ELEMENTS.filter((element) => present.includes(element))
}

/** Rule 3: celebration is one short text line, and only when a personal record fell. */
export function celebration(recordBeaten: boolean): 'text-line' | null {
  return recordBeaten ? 'text-line' : null
}

/** Rule 4: the wrap up never plays audio by itself. */
export function autoplayAudio(): false {
  return false
}

/** Rule 6: every action needs a deliberate press. */
export function requiresDeliberatePress(): true {
  return true
}

/** Rule 7: the copy checklist covers this screen. */
export function checklistCoversWrapUp(): true {
  return true
}
