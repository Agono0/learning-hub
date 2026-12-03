import { describe, expect, it } from 'vitest'
import {
  SCAN_CLAIM_LIMITS,
  SCAN_CLAIM_PATTERN_VERSION,
  checkedLine,
  claimFromARevokedKey,
  claimPerVersion,
  clientScan,
  contradictoryClaim,
  heldUntilScanned,
  scanClaimLimits,
  serverSideScan,
  strongerCheck,
  unscannedFromAnotherClient,
} from '../src/private-vault'

describe('scan claim limits', () => {
  it('states the six things a scan claim cannot promise', () => {
    expect(scanClaimLimits()).toEqual(SCAN_CLAIM_LIMITS)
    expect(SCAN_CLAIM_LIMITS.length).toBe(6)
    expect(SCAN_CLAIM_PATTERN_VERSION).toBe(3)
  })
})

describe('serverSideScan', () => {
  it('never scans encrypted items in the store', () => {
    const scan = serverSideScan()
    expect(scan.storeScansEncryptedItems).toBe(false)
    expect(scan.scansOnTheClientBeforeEncryption).toBe(true)
    expect(scan.theResultIsASignedClaim).toBe(true)
    expect(scan.aClientWithoutScanningMarksUnscanned).toBe(true)
    expect(scan.aClientWithoutScanningMarksClean).toBe(false)
  })
})

describe('clientScan', () => {
  it('flags a mismatched extension and still saves the item', () => {
    const flagged = clientScan({ signatureMatchesTheExtension: false, overTheTimeBudget: false })
    expect(flagged.flagged).toBe(true)
    expect(flagged.stillSaved).toBe(true)
    expect(flagged.patternSetIsPartOfTheBuild).toBe(true)
    expect(flagged.partial).toBe(false)
    expect(flagged.recordsThePatternVersion).toBe(true)
  })

  it('marks a file over the time budget as partially scanned', () => {
    expect(
      clientScan({ signatureMatchesTheExtension: true, overTheTimeBudget: true }).partial,
    ).toBe(true)
    expect(
      clientScan({ signatureMatchesTheExtension: true, overTheTimeBudget: false }).flagged,
    ).toBe(false)
  })
})

describe('unscannedFromAnotherClient', () => {
  it('stays unscanned for readers and leaves the claim alone', () => {
    const unscanned = unscannedFromAnotherClient({ policyRequiresAClaim: false })
    expect(unscanned.visibleToReaders).toBe(true)
    expect(unscanned.aReadersScanIsLocal).toBe(true)
    expect(unscanned.changesTheItemsClaim).toBe(false)
    expect(unscanned.canReportTheResult).toBe(true)
    expect(unscanned.strongerWarningUnderAPolicy).toBe(false)
  })

  it('warns harder under a workspace policy', () => {
    expect(
      unscannedFromAnotherClient({ policyRequiresAClaim: true }).strongerWarningUnderAPolicy,
    ).toBe(true)
  })
})

describe('heldUntilScanned', () => {
  it('holds an item with no claim and names the reason', () => {
    const held = heldUntilScanned({ claimArrived: false })
    expect(held.held).toBe(true)
    expect(held.reasonIsAMissingClaim).toBe(true)
    expect(held.retryNeedsAReUpload).toBe(false)
    expect(held.bytesStoredAndUnreadable).toBe(true)
    expect(heldUntilScanned({ claimArrived: true }).held).toBe(false)
  })
})

describe('contradictoryClaim', () => {
  it('refuses a claim for another item and keeps the item held', () => {
    const wrong = contradictoryClaim({ itemIdMatches: false, hashMatches: true })
    expect(wrong.refused).toBe(true)
    expect(wrong.staysHeld).toBe(true)
    expect(wrong.storeReSignsTheClaim).toBe(false)
    expect(wrong.recordsTheRefusalWithoutContent).toBe(true)
    expect(wrong.provesTheCheckWasHonest).toBe(false)
    expect(contradictoryClaim({ itemIdMatches: true, hashMatches: true }).refused).toBe(false)
  })
})

describe('strongerCheck', () => {
  it('holds an item whose claim used the basic check', () => {
    expect(
      strongerCheck({ policyRequiresIt: true, claimUsedBasic: true }).holdsAnItemWithTheBasicClaim,
    ).toBe(true)
    expect(
      strongerCheck({ policyRequiresIt: false, claimUsedBasic: true }).holdsAnItemWithTheBasicClaim,
    ).toBe(false)
    const stronger = strongerCheck({ policyRequiresIt: true, claimUsedBasic: false })
    expect(stronger.addsASecondPass).toBe(true)
    expect(stronger.recordsWhichCheckRan).toBe(true)
    expect(stronger.runsOnTheClient).toBe(true)
    expect(stronger.canRequireAStoreSideScan).toBe(false)
  })
})

describe('claimFromARevokedKey', () => {
  it('marks the claim untrusted without unholding the item', () => {
    const revoked = claimFromARevokedKey({ keyRevoked: true })
    expect(revoked.untrusted).toBe(true)
    expect(revoked.unholdsTheItem).toBe(false)
    expect(revoked.showsTheUntrustedState).toBe(true)
    expect(revoked.needsAFreshClaim).toBe(true)
    expect(claimFromARevokedKey({ keyRevoked: false }).untrusted).toBe(false)
  })
})

describe('claimPerVersion', () => {
  it('starts a new version unclaimed', () => {
    expect(claimPerVersion({ isANewVersion: true }).aNewVersionStartsUnclaimed).toBe(true)
    expect(claimPerVersion({ isANewVersion: false }).aNewVersionStartsUnclaimed).toBe(false)
    const claim = claimPerVersion({ isANewVersion: true })
    expect(claim.perVersion).toBe(true)
    expect(claim.oldClaimsStayInHistory).toBe(true)
    expect(claim.deletedWithItsVersion).toBe(true)
    expect(claim.visibleToAReaderWhoCannotReadTheItem).toBe(false)
  })
})

describe('checkedLine', () => {
  it('says who checked and never says safe', () => {
    const line = checkedLine({ scanned: true, partial: false })
    expect(line.saysWhoCheckedWhichCheckAndWhen).toBe(true)
    expect(line.saysSafe).toBe(false)
    expect(line.saysNoClientHasCheckedIt).toBe(false)
    expect(line.saysWhichPartWasSkipped).toBe(false)
  })

  it('says no client has checked it when unscanned', () => {
    const unscanned = checkedLine({ scanned: false, partial: false })
    expect(unscanned.saysNoClientHasCheckedIt).toBe(true)
    expect(unscanned.saysWhoCheckedWhichCheckAndWhen).toBe(false)
    expect(checkedLine({ scanned: true, partial: true }).saysWhichPartWasSkipped).toBe(true)
  })
})
