/**
 * A secret that a script uses (spec 27.100, ENC-990..999).
 *
 * A script's secret is an ordinary item owned by a person, and the product offers
 * no machine credential for the vault. A person unlocks and hands the value over,
 * so the vault's rotation is only half of a rotation at the service.
 */

export const SCRIPT_SECRET_LIMITS = [
  'cannotGiveAScriptItsOwnAccess',
  'cannotReachASecretPastedIntoAConfigFileAnImageOrALog',
  'cannotCheckAValueAgainstTheService',
  'cannotVerifyThatEveryConsumerWasUpdated',
  'cannotRotateTheSecretAtTheService',
  'cannotExportAVaultForAScript',
] as const

export const SCRIPT_SECRET_ROTATION_DAYS = 90

export function scriptSecretLimits(): readonly string[] {
  return SCRIPT_SECRET_LIMITS
}

/** ENC-990: the item holds the secret and a note naming its consumer. */
export function scriptSecret(input: { consumers: number }): {
  ownedByAPerson: true
  machineCredentialOffered: false
  acceptsAServiceCredential: false
  needsAPersonToUnlock: true
  consumerNote: boolean
  rotationDays: number
} {
  return {
    ownedByAPerson: true,
    machineCredentialOffered: false,
    acceptsAServiceCredential: false,
    needsAPersonToUnlock: true,
    consumerNote: input.consumers > 0,
    rotationDays: SCRIPT_SECRET_ROTATION_DAYS,
  }
}

/** ENC-991: several jobs share one secret through a member list of people. */
export function sharedByJobs(input: { jobs: readonly string[] }): {
  membersArePeople: true
  noteListsEveryConsumer: boolean
  consumerCount: number
  rotationChangesTheServiceSecret: false
  removingAPersonRotatesTheVaultCopy: true
} {
  return {
    membersArePeople: true,
    noteListsEveryConsumer: input.jobs.length > 0,
    consumerCount: input.jobs.length,
    rotationChangesTheServiceSecret: false,
    removingAPersonRotatesTheVaultCopy: true,
  }
}

/** ENC-992: a value pasted into a config file is a plain copy on a disk. */
export function configFileHelp(): {
  places: readonly string[]
  alternative: string
  productWritesAConfigFile: false
  copyEventRecorded: true
  anImageCanBePushedToARegistry: true
} {
  return {
    places: ['a config file', 'a container image', 'a build log'],
    alternative: "the host's own secret store",
    productWritesAConfigFile: false,
    copyEventRecorded: true,
    anImageCanBePushedToARegistry: true,
  }
}

/** ENC-993: a rotation the service rejects keeps the old value and marks the item. */
export function rotationFailed(input: { serviceRejected: boolean; rotationSucceeded: boolean }): {
  keepsTheOldValue: boolean
  lineNamesTheService: boolean
  carriesErrorText: false
  needsAttention: boolean
  clearedByASuccessfulRotation: boolean
} {
  const failed = input.serviceRejected && !input.rotationSucceeded
  return {
    keepsTheOldValue: failed,
    lineNamesTheService: failed,
    carriesErrorText: false,
    needsAttention: failed,
    clearedByASuccessfulRotation: input.rotationSucceeded,
  }
}

/** ENC-994: a contractor gets the item through a grant with an end date. */
export function contractorGrant(input: { hasEndDate: boolean; endDatePassed: boolean }): {
  grantEnds: boolean
  rotationDue: boolean
  theContractorKeepsWorkingAccess: false
  copyAtTheServiceIsOutOfReach: true
} {
  const ended = input.hasEndDate && input.endDatePassed
  return {
    grantEnds: ended,
    rotationDue: ended,
    theContractorKeepsWorkingAccess: false,
    copyAtTheServiceIsOutOfReach: true,
  }
}

/** ENC-995: a shape rule catches a truncated paste and nothing more. */
export function shapeCheck(input: {
  value: string
  minLength: number
  maxLength: number
  charset: 'hex' | 'base64' | 'alnum'
}): {
  accepted: boolean
  namesTheRule: boolean
  checksAgainstTheService: false
  catchesAWrongSecretOfTheRightShape: false
} {
  const patterns = { hex: /^[0-9a-f]+$/i, base64: /^[A-Za-z0-9+/=]+$/, alnum: /^[A-Za-z0-9]+$/ }
  const lengthOk = input.value.length >= input.minLength && input.value.length <= input.maxLength
  const charsetOk = patterns[input.charset].test(input.value)
  return {
    accepted: lengthOk && charsetOk,
    namesTheRule: !(lengthOk && charsetOk),
    checksAgainstTheService: false,
    catchesAWrongSecretOfTheRightShape: false,
  }
}

/** ENC-996: a person who leaves the workspace sets the rotation due mark. */
export function leaverRotation(input: { personLeft: boolean; consumers: number }): {
  deletesTheWrap: boolean
  rotationDue: boolean
  namesTheConsumers: boolean
  activityLines: number
} {
  return {
    deletesTheWrap: input.personLeft,
    rotationDue: input.personLeft,
    namesTheConsumers: input.personLeft && input.consumers > 0,
    activityLines: input.personLeft ? 2 : 0,
  }
}

/** ENC-997: the note reads without an unlock and the value does not. */
export function noteWithoutUnlock(input: { unlocked: boolean }): {
  noteReadable: true
  valueReadable: boolean
  listShowsTheNotesFirstLine: true
  offersTheUnlock: boolean
} {
  return {
    noteReadable: true,
    valueReadable: input.unlocked,
    listShowsTheNotesFirstLine: true,
    offersTheUnlock: !input.unlocked,
  }
}

/** ENC-998: there is no bulk export, and a copy of one value is the handoff. */
export function exportRefused(): {
  bulkExportExists: false
  copiesOneValueAtATime: true
  refusalNamesTheCopyPath: true
  whyLineKey: string
} {
  return {
    bulkExportExists: false,
    copiesOneValueAtATime: true,
    refusalNamesTheCopyPath: true,
    whyLineKey: 'vault.script.export.why',
  }
}
