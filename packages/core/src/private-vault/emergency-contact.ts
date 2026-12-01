/**
 * A family member who may need the vault (spec 27.94, ENC-930..939).
 *
 * A person names one emergency contact who can request access. The request starts
 * a fourteen day waiting period and a notice to the person, and at the end the
 * contact receives a share of the vault key, not the key.
 */

export const EMERGENCY_CONTACT_LIMITS = [
  'cannotVerifyThatAPersonCannotAct',
  'cannotReleaseAnythingWithoutAShareInTheVault',
  'cannotReachAVaultWhoseSecondCustodianRefuses',
  'cannotEmailKeyMaterial',
  'cannotKeepTheContactFromLearningARequestWasMade',
  'cannotProtectAVaultWhoseOnlyCopyIsOnALostDevice',
] as const

export const WAITING_DAYS = 14
export const WAITING_DAYS_LONGER = 30
export const REPEAT_REQUEST_DAYS = 30

export function emergencyContactLimits(): readonly string[] {
  return EMERGENCY_CONTACT_LIMITS
}

/** ENC-930: an emergency contact is a name and a request path. */
export function contactRequest(input: { daysWaited: number; cancelled: boolean }): {
  needsAnAccount: false
  startsAWatchingPeriod: true
  waitingDays: number
  released: boolean
  noticesThePerson: true
  theContactSeesTheVaultContents: false
} {
  return {
    needsAnAccount: false,
    startsAWatchingPeriod: true,
    waitingDays: WAITING_DAYS,
    released: input.daysWaited >= WAITING_DAYS && !input.cancelled,
    noticesThePerson: true,
    theContactSeesTheVaultContents: false,
  }
}

/** ENC-931: what the contact can reach at the end. */
export function releasedShare(): {
  releasesAShareNotTheKey: true
  aSecondCustodianMayStillBeNeeded: true
  sendsTheKeyByEmail: false
  recordsTheRelease: true
  theReleaseIsAccess: true
} {
  return {
    releasesAShareNotTheKey: true,
    aSecondCustodianMayStillBeNeeded: true,
    sendsTheKeyByEmail: false,
    recordsTheRelease: true,
    theReleaseIsAccess: true,
  }
}

/** ENC-932: a request that the person cancels. */
export function cancelledRequest(input: { previousRequestDaysAgo: number }): {
  needsAConfirmation: false
  tellsTheContactOnce: true
  revealsAReason: false
  aSecondRequestIsRefusedWithinDays: number
  secondRequestRefused: boolean
} {
  return {
    needsAConfirmation: false,
    tellsTheContactOnce: true,
    revealsAReason: false,
    aSecondRequestIsRefusedWithinDays: REPEAT_REQUEST_DAYS,
    secondRequestRefused: input.previousRequestDaysAgo < REPEAT_REQUEST_DAYS,
  }
}

/** ENC-933: a contact who is also a member. */
export function contactWhoIsAMember(input: { canReadTheVault: boolean }): {
  refused: boolean
  namesTheirExistingAccess: boolean
  theEmergencyPathAddsAnything: false
} {
  return {
    refused: input.canReadTheVault,
    namesTheirExistingAccess: input.canReadTheVault,
    theEmergencyPathAddsAnything: false,
  }
}

/** ENC-934: a person who names no contact. */
export function noContact(): {
  fieldIsOptional: true
  showsTheLineAtSetup: true
  nagsOnEveryOpen: false
  addingOneLaterUsesTheNormalPath: true
} {
  return {
    fieldIsOptional: true,
    showsTheLineAtSetup: true,
    nagsOnEveryOpen: false,
    addingOneLaterUsesTheNormalPath: true,
  }
}

/** ENC-935: the waiting period. */
export function waitingPeriod(input: { requestedDays: number }): {
  accepted: boolean
  shortestDays: number
  longestDays: number
  shownToBothSidesToTheDay: true
  pauses: false
} {
  return {
    accepted: input.requestedDays >= WAITING_DAYS && input.requestedDays <= WAITING_DAYS_LONGER,
    shortestDays: WAITING_DAYS,
    longestDays: WAITING_DAYS_LONGER,
    shownToBothSidesToTheDay: true,
    pauses: false,
  }
}

/** ENC-936: a contact whose request is refused by a custodian. */
export function custodianDecides(input: { custodianAgreed: boolean }): {
  oneShareOpens: false
  theCustodianDecides: true
  aRefusalEndsTheRequest: boolean
  theProductDecides: false
} {
  return {
    oneShareOpens: false,
    theCustodianDecides: true,
    aRefusalEndsTheRequest: !input.custodianAgreed,
    theProductDecides: false,
  }
}

/** ENC-937: a contact who has no account. */
export function oneTimeLink(input: { alreadyUsed: boolean }): {
  worksOnce: boolean
  expires: true
  offersAnAccount: false
  showsItemNames: false
  revealsAndPrints: true
} {
  return {
    worksOnce: !input.alreadyUsed,
    expires: true,
    offersAnAccount: false,
    showsItemNames: false,
    revealsAndPrints: true,
  }
}

/** ENC-938: a person who changes their emergency contact. */
export function changeOfContact(): {
  endsAnOpenRequest: true
  tellsTheOldContactOnce: true
  revealsAReason: false
  refusesTheOldLinkAtOnce: true
  recordsBothAddresses: true
} {
  return {
    endsAnOpenRequest: true,
    tellsTheOldContactOnce: true,
    revealsAReason: false,
    refusesTheOldLinkAtOnce: true,
    recordsBothAddresses: true,
  }
}
