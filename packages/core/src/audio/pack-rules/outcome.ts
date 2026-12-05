/**
 * What the rules do not promise (spec 08 file 35, AMB-3306). Form checks only,
 * measured on the reference device, and no quality claim.
 */

/** Rule 1: the outcome says what passed and nothing about taste. */
export function reviewOutcomeTemplate(passed: string[]): { passed: string[]; quality: null } {
  return { passed, quality: null }
}

/** Rule 2: no listing claims optimisation, testing on all devices or guaranteed smoothness. */
export const PROHIBITED_LISTING_CLAIMS = [
  'optimised',
  'optimized',
  'tested on all devices',
  'guaranteed smooth',
  'runs anywhere',
] as const

export function listingClaimViolations(text: string): string[] {
  const lower = text.toLowerCase()
  return PROHIBITED_LISTING_CLAIMS.filter((phrase) => lower.includes(phrase))
}

/** Rule 3: measurements are reported as measured on the reference device. */
export const MEASUREMENT_PHRASE = 'measured on the reference device'

/** Rule 4: no health, sleep or concentration benefit may appear in a description. */
export function benefitClaim(text: string): boolean {
  return /sleep|stress|concentrat|therapy|health/i.test(text)
}

/** Rule 5: the rules are described as form checks in the publisher help. */
export const PUBLISHER_HELP_INTRO =
  'These are form checks: they say what a pack must contain, not whether it is good.'

/** Rule 7: the outcome template has no quality field. */
export function qualityField(): null {
  return null
}
