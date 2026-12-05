/**
 * A file the server cannot scan (spec 27.84, ENC-830..839).
 *
 * A store cannot read encrypted bytes, so the scan runs on the client before
 * encryption and travels as a signed claim. The claim says who checked, which
 * check and when. It never says a file is safe.
 */

export const SCAN_CLAIM_LIMITS = [
  'cannotProveTheContentIsSafe',
  'cannotBeVerifiedByTheStore',
  'cannotComeFromAModifiedClientHonestly',
  'cannotCoverAFileTooLargeForTheTimeBudget',
  'cannotBeTransferredToAnotherVersionOrItem',
  'cannotBeMadeByTheServer',
] as const

export const SCAN_CLAIM_PATTERN_VERSION = 3

export function scanClaimLimits(): readonly string[] {
  return SCAN_CLAIM_LIMITS
}

/** ENC-830: a server side scan cannot see encrypted content. */
export function serverSideScan(): {
  storeScansEncryptedItems: false
  scansOnTheClientBeforeEncryption: true
  theResultIsASignedClaim: true
  aClientWithoutScanningMarksUnscanned: true
  aClientWithoutScanningMarksClean: false
} {
  return {
    storeScansEncryptedItems: false,
    scansOnTheClientBeforeEncryption: true,
    theResultIsASignedClaim: true,
    aClientWithoutScanningMarksUnscanned: true,
    aClientWithoutScanningMarksClean: false,
  }
}

/** ENC-831: what the client scan does. */
export function clientScan(input: {
  signatureMatchesTheExtension: boolean
  overTheTimeBudget: boolean
}): {
  flagged: boolean
  stillSaved: true
  patternSetIsPartOfTheBuild: true
  partial: boolean
  recordsThePatternVersion: true
} {
  return {
    flagged: !input.signatureMatchesTheExtension,
    stillSaved: true,
    patternSetIsPartOfTheBuild: true,
    partial: input.overTheTimeBudget,
    recordsThePatternVersion: true,
  }
}

/** ENC-832: a file that arrives unscanned from another client. */
export function unscannedFromAnotherClient(input: { policyRequiresAClaim: boolean }): {
  visibleToReaders: true
  aReadersScanIsLocal: true
  changesTheItemsClaim: false
  canReportTheResult: true
  strongerWarningUnderAPolicy: boolean
} {
  return {
    visibleToReaders: true,
    aReadersScanIsLocal: true,
    changesTheItemsClaim: false,
    canReportTheResult: true,
    strongerWarningUnderAPolicy: input.policyRequiresAClaim,
  }
}

/** ENC-833: a hold that waits for a scan claim. */
export function heldUntilScanned(input: { claimArrived: boolean }): {
  held: boolean
  reasonIsAMissingClaim: boolean
  retryNeedsAReUpload: false
  bytesStoredAndUnreadable: true
} {
  return {
    held: !input.claimArrived,
    reasonIsAMissingClaim: !input.claimArrived,
    retryNeedsAReUpload: false,
    bytesStoredAndUnreadable: true,
  }
}

/** ENC-834: a scan claim that contradicts the bytes. */
export function contradictoryClaim(input: { itemIdMatches: boolean; hashMatches: boolean }): {
  refused: boolean
  staysHeld: boolean
  storeReSignsTheClaim: false
  recordsTheRefusalWithoutContent: true
  provesTheCheckWasHonest: false
} {
  const ok = input.itemIdMatches && input.hashMatches
  return {
    refused: !ok,
    staysHeld: !ok,
    storeReSignsTheClaim: false,
    recordsTheRefusalWithoutContent: true,
    provesTheCheckWasHonest: false,
  }
}

/** ENC-835: a person who wants a stronger check. */
export function strongerCheck(input: { policyRequiresIt: boolean; claimUsedBasic: boolean }): {
  addsASecondPass: true
  holdsAnItemWithTheBasicClaim: boolean
  recordsWhichCheckRan: true
  runsOnTheClient: true
  canRequireAStoreSideScan: false
} {
  return {
    addsASecondPass: true,
    holdsAnItemWithTheBasicClaim: input.policyRequiresIt && input.claimUsedBasic,
    recordsWhichCheckRan: true,
    runsOnTheClient: true,
    canRequireAStoreSideScan: false,
  }
}

/** ENC-836: a claim made on a compromised client. */
export function claimFromARevokedKey(input: { keyRevoked: boolean }): {
  untrusted: boolean
  unholdsTheItem: false
  showsTheUntrustedState: boolean
  needsAFreshClaim: boolean
} {
  return {
    untrusted: input.keyRevoked,
    unholdsTheItem: false,
    showsTheUntrustedState: input.keyRevoked,
    needsAFreshClaim: input.keyRevoked,
  }
}

/** ENC-837: a scan claim kept with the item. */
export function claimPerVersion(input: { isANewVersion: boolean }): {
  perVersion: true
  aNewVersionStartsUnclaimed: boolean
  oldClaimsStayInHistory: true
  deletedWithItsVersion: true
  visibleToAReaderWhoCannotReadTheItem: false
} {
  return {
    perVersion: true,
    aNewVersionStartsUnclaimed: input.isANewVersion,
    oldClaimsStayInHistory: true,
    deletedWithItsVersion: true,
    visibleToAReaderWhoCannotReadTheItem: false,
  }
}

/** ENC-838: a person who asks whether a file was checked. */
export function checkedLine(input: { scanned: boolean; partial: boolean }): {
  saysWhoCheckedWhichCheckAndWhen: boolean
  saysSafe: false
  saysNoClientHasCheckedIt: boolean
  saysWhichPartWasSkipped: boolean
} {
  return {
    saysWhoCheckedWhichCheckAndWhen: input.scanned,
    saysSafe: false,
    saysNoClientHasCheckedIt: !input.scanned,
    saysWhichPartWasSkipped: input.partial,
  }
}
