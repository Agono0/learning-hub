/**
 * A health check of the secrets a person keeps (spec 27.28, ENC-1228..1235).
 *
 * The check runs on the device, compares values in memory and drops them, and
 * sends nothing about them. It reports items and reason codes, never values,
 * and it never changes a secret by itself. Nothing here hashes or compares:
 * callers supply the comparison results, the ages and the counts.
 */

export const DEFAULT_SECRET_AGE_DAYS = 365
export const BREACH_PREFIX_CHARS = 5
export const SMALL_TEAM_COUNT_BELOW = 5

export const HEALTH_LIMITS = [
  'aHealthCheckCannotSeeSecretsKeptElsewhere',
  'aHealthCheckCannotJudgeEveryWeakValue',
  'aHealthCheckCannotHideWhichItemsShareASecret',
  'aHealthCheckCannotChangeASecretOnASite',
  'aHealthCheckCannotHideAPrefixFromALookupService',
  'aHealthCheckCannotMakeATeamReportFullyAnonymous',
] as const

export function healthLimits(): readonly string[] {
  return HEALTH_LIMITS
}

/** ENC-1228: the check runs on the device while the vault is open. */
export function checkRun(input: { vaultOpen: boolean; cancelled: boolean }): {
  runs: boolean
  comparesInMemory: true
  hashesDroppedAfter: true
  sendsAnything: false
  resultClearedAtLock: true
  cancelled: boolean
} {
  return {
    runs: input.vaultOpen && !input.cancelled,
    comparesInMemory: true,
    hashesDroppedAfter: true,
    sendsAnything: false,
    resultClearedAtLock: true,
    cancelled: input.cancelled,
  }
}

export type Finding = {
  itemId: string
  reason: 'reused' | 'short' | 'common' | 'pattern' | 'old'
  value?: string
}

export function findingShape(finding: Finding): {
  itemId: string
  reason: string
  includesValue: false
} {
  return { itemId: finding.itemId, reason: finding.reason, includesValue: false }
}

/** ENC-1229: reused secrets form groups of two or more items. */
export function reuseGroups(input: { groups: readonly (readonly string[])[] }): {
  groups: readonly { itemIds: readonly string[]; size: number }[]
  listsValues: false
  nearMatchGrouped: false
  markAccepted: true
} {
  const groups = input.groups
    .filter((group) => group.length >= 2)
    .map((group) => ({ itemIds: group, size: group.length }))
  return { groups, listsValues: false, nearMatchGrouped: false, markAccepted: true }
}

/** ENC-1230: weak secrets are flagged with a reason and no hint of the value. */
export function weakness(input: {
  length: number
  onCommonList: boolean
  hasRunOrKeyboardRow: boolean
}): {
  weak: boolean
  reasons: readonly ('short' | 'common' | 'pattern')[]
  revealsValue: false
  listBundled: true
} {
  const reasons: ('short' | 'common' | 'pattern')[] = []
  if (input.length < 12) reasons.push('short')
  if (input.onCommonList) reasons.push('common')
  if (input.hasRunOrKeyboardRow) reasons.push('pattern')
  return { weak: reasons.length > 0, reasons, revealsValue: false, listBundled: true }
}

/** ENC-1231: old secrets are flagged from the item's change date. */
export function age(input: {
  changedAt: number
  now: number
  ageDays?: number
  excludedByDesign: boolean
}): {
  days: number
  thresholdDays: number
  flagged: boolean
  revealsValue: false
} {
  const day = 24 * 60 * 60 * 1000
  const thresholdDays = input.ageDays ?? DEFAULT_SECRET_AGE_DAYS
  const days = Math.floor((input.now - input.changedAt) / day)
  return {
    days,
    thresholdDays,
    flagged: !input.excludedByDesign && days > thresholdDays,
    revealsValue: false,
  }
}

/** ENC-1232: a breach lookup sends at most a five character hash prefix, and is off by default. */
export function breachLookup(input: { enabled: boolean; hashHex: string }): {
  onByDefault: false
  sendsPrefix: string | null
  prefixChars: number
  serviceSees: readonly string[]
  toldBeforeTurningOn: true
} {
  const sendsPrefix = input.enabled ? input.hashHex.slice(0, BREACH_PREFIX_CHARS) : null
  return {
    onByDefault: false,
    sendsPrefix,
    prefixChars: BREACH_PREFIX_CHARS,
    serviceSees: input.enabled ? ['prefix', 'time'] : [],
    toldBeforeTurningOn: true,
  }
}

/** ENC-1233: a finding leads to the item and never changes it. */
export function actOnFinding(input: { markedDone: boolean }): {
  opensItem: true
  changesSecret: false
  cleared: boolean
  returnsIfCauseReturns: true
} {
  return {
    opensItem: true,
    changesSecret: false,
    cleared: input.markedDone,
    returnsIfCauseReturns: true,
  }
}

/** ENC-1234: a workspace owner sees counts, never names. */
export function reportToOthers(input: { counts: readonly number[] }): {
  memberSeesOwnReport: true
  ownerSeesCountsOnly: true
  ownerSeesNames: false
  smallCountsAsRange: readonly (number | string)[]
  ruleShownToMembers: true
} {
  return {
    memberSeesOwnReport: true,
    ownerSeesCountsOnly: true,
    ownerSeesNames: false,
    smallCountsAsRange: input.counts.map((count) =>
      count < SMALL_TEAM_COUNT_BELOW ? '<5' : count,
    ),
    ruleShownToMembers: true,
  }
}
