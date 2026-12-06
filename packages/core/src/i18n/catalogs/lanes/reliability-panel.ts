/**
 * Message keys for the reliability panel (ReliabilityPanel), moved out of the panel's own copy
 * module so every string resolves from the catalog like the rest of the app: the translator carries
 * the reader's numerals preference and bidi isolation, instead of the panel writing every quantity
 * into a <bdi dir="ltr"> of its own. Both locales live here and nowhere else, and no other lane
 * edits this file.
 */

const EN = {
  'reliability.title': 'Reliability',
  'reliability.intro':
    'Spend a surface against its error budget, decide whether a failure is an outage, read the nightly runs, and keep the targets with their sources. Type the numbers you measured; nothing is stored or sent.',
  'reliability.budgetHeading': 'Error budget',
  'reliability.surface': 'Surface',
  'reliability.total': 'Requests in the window',
  'reliability.failed': 'Failed',
  'reliability.targetLine': 'Target: {target}%.',
  'reliability.allowanceLine': 'Failures the target allows: {allowance}.',
  'reliability.spentLine': 'Share of the budget spent: {spent}%.',
  'reliability.budget.ship': 'The budget is healthy. Ship.',
  'reliability.budget.caution':
    'Half the budget is used. Ship, and name the budget in the release.',
  'reliability.budget.pause-features':
    'The budget is spent. Pause new features on this surface until it recovers.',
  'reliability.budget.fix-first': 'Over budget by half again. Fixing comes first.',
  'reliability.outageHeading': 'Is this an outage?',
  'reliability.minutes': 'Minutes it lasted',
  'reliability.outageYes': 'This meets the outage definition for the surface.',
  'reliability.outageNo': 'This does not meet the outage definition',
  'reliability.reason.too-short': 'it was too short',
  'reliability.reason.too-few-failures': 'too few requests failed',
  'reliability.reason.share-below-floor': 'the failed share is below the floor',
  'reliability.reason.no-definition': 'the surface has no definition',
  'reliability.classifyHeading': 'Classify a failure',
  'reliability.affected': 'Affected requests',
  'reliability.coreFailed': 'A core action could not complete',
  'reliability.verdict.outage': 'Outage. It spends the availability budget.',
  'reliability.verdict.degradation':
    'Degradation. Counted on its own, no availability budget spent.',
  'reliability.verdict.not-an-outage': 'Not an outage. Nothing failed.',
  'reliability.verdict.excluded-maintenance': 'Excluded: planned maintenance announced in time.',
  'reliability.shareLine': 'Affected share: {share}%.',
  'reliability.coreActions': 'Core actions',
  'reliability.nightlyHeading': 'Nightly runs (newest first)',
  'reliability.nightlyPassed': 'passed',
  'reliability.nightlyFailed': 'failed',
  'reliability.nightlyMissing': 'missing',
  'reliability.nightlyAdd': 'Add a run',
  'reliability.nightlyClear': 'Clear',
  'reliability.nightlyLine':
    'Failures in a row from the newest: {failures} / {escalate}. Missing runs: {missing}.',
  'reliability.nightlyEscalate': 'Escalate: the nightly has failed too many times in a row.',
  'reliability.nightlyOk': 'No escalation needed.',
  'reliability.targetsHeading': 'Targets',
  'reliability.minutesBudget': 'Allowed failure minutes in {days} days',
  'reliability.source': 'Where it is measured',
  'reliability.reason': 'Reason for the change',
  'reliability.addTarget': 'Save target',
  'reliability.refusal.unknown-surface': 'That surface is not one of the four.',
  'reliability.refusal.no-source': 'A target needs the place it is measured.',
  'reliability.refusal.negative-budget': 'The budget cannot be negative.',
  'reliability.refusal.change-needs-reason': 'Changing a target needs a reason.',
  'reliability.loosened': 'This change loosened the target. The next review will list it.',
  'reliability.untargeted': 'Surfaces with no target yet',
  'reliability.none': 'none',
} as const

/** Every key this lane defines. A locale map that misses one is a type error at the map. */
export type ReliabilityPanelKey = keyof typeof EN

export const en: Record<ReliabilityPanelKey, string> = EN
