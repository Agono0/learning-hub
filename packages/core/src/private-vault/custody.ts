/**
 * An encrypted item with no owner (spec 27.80, ENC-790..799).
 *
 * A workspace owned item carries a second wrap to the workspace recovery key,
 * whose two custodian shares are needed together to open it. A personal item has
 * one wrap and no custody path, by design.
 */

export const CUSTODY_LIMITS = [
  'cannotOpenAPersonalItem',
  'cannotOpenAnythingWhenBothCustodiansAreUnavailable',
  'cannotPreventTwoCustodiansReadingEveryWorkspaceItemTogether',
  'cannotAddACustodyWrapToAnOlderItemWithoutARewrite',
  'cannotOpenAnItemWhoseAlgorithmABuildDropped',
  'cannotMakeAnOwnerlessItemOwnedWithoutAnAdminAdoptingIt',
] as const

export const CUSTODIAN_SHARES = 2
export const CUSTODY_REFUSAL_REPORT_THRESHOLD = 3

export function custodyLimits(): readonly string[] {
  return CUSTODY_LIMITS
}

/** ENC-790: an ownerless item keeps its key wrapped for admins. */
export function wraps(input: { workspaceOwned: boolean }): {
  wraps: number
  secondWrapToTheRecoveryKey: boolean
  recoveryPrivateKeyInTheVault: false
  aMemberCanUseTheRecoveryWrap: false
} {
  return {
    wraps: input.workspaceOwned ? 2 : 1,
    secondWrapToTheRecoveryKey: input.workspaceOwned,
    recoveryPrivateKeyInTheVault: false,
    aMemberCanUseTheRecoveryWrap: false,
  }
}

/** ENC-791: who holds the recovery key. */
export function custodians(input: { sharesPresent: number }): {
  shares: number
  oneShareOpensNothing: true
  needsBothOnOneDevice: true
  opens: boolean
  useRecordedWithTheItemId: true
  twoCustodiansCanReadEverythingTogether: true
} {
  return {
    shares: CUSTODIAN_SHARES,
    oneShareOpensNothing: true,
    needsBothOnOneDevice: true,
    opens: input.sharesPresent >= CUSTODIAN_SHARES,
    useRecordedWithTheItemId: true,
    twoCustodiansCanReadEverythingTogether: true,
  }
}

/** ENC-792: a custodian who is unavailable. */
export function custodianUnavailable(input: { available: number; replaced: boolean }): {
  refusedWithOne: boolean
  namesTheAvailableCount: true
  aReplaceResplitsTheKey: boolean
  oldSharesStopWorking: boolean
  losingBothLosesTheRecoveryWrap: true
} {
  return {
    refusedWithOne: input.available < CUSTODIAN_SHARES,
    namesTheAvailableCount: true,
    aReplaceResplitsTheKey: input.replaced,
    oldSharesStopWorking: input.replaced,
    losingBothLosesTheRecoveryWrap: true,
  }
}

/** ENC-793: an item whose readers are all gone. */
export function noReaders(input: { openedThroughCustody: boolean }): {
  showsTheCustodyPath: true
  openerBecomesAReader: boolean
  deletesItself: false
  countedInTheWorkspaceReport: true
} {
  return {
    showsTheCustodyPath: true,
    openerBecomesAReader: input.openedThroughCustody,
    deletesItself: false,
    countedInTheWorkspaceReport: true,
  }
}

/** ENC-794: a personal item whose owner is gone. */
export function personalItemWithoutItsOwner(): {
  unreadable: true
  namesTheMissingKeyHolder: true
  anyAdminPath: false
  metadataSurvives: true
  anAdminCanDeleteIt: true
  noBackDoor: true
} {
  return {
    unreadable: true,
    namesTheMissingKeyHolder: true,
    anyAdminPath: false,
    metadataSurvives: true,
    anAdminCanDeleteIt: true,
    noBackDoor: true,
  }
}

/** ENC-795: adopting an ownerless item. */
export function adoption(input: { openedThroughCustody: boolean }): {
  allowed: boolean
  reWrapsForTheAdopterAndTheCustodyKey: boolean
  keepsTheExistingReaderWraps: true
  recordedWithTheAdopterAndTime: boolean
  keepsTheShares: true
} {
  return {
    allowed: input.openedThroughCustody,
    reWrapsForTheAdopterAndTheCustodyKey: input.openedThroughCustody,
    keepsTheExistingReaderWraps: true,
    recordedWithTheAdopterAndTime: input.openedThroughCustody,
    keepsTheShares: true,
  }
}

/** ENC-796: an ownerless item under a hold. */
export function heldOwnerlessItem(input: { personal: boolean; holdReleased: boolean }): {
  custodyOpenBlocked: false
  deletionBlocked: boolean
  adoptionAllowed: true
  showsBothLines: true
} {
  return {
    custodyOpenBlocked: false,
    deletionBlocked: input.personal && !input.holdReleased,
    adoptionAllowed: true,
    showsBothLines: true,
  }
}

/** ENC-797: a custody open that is refused. */
export function custodyRefusal(input: { refusalsInAMonth: number }): {
  needsOneReasonLine: true
  recordedWithTheCustodianAndItem: true
  tellsTheRequesterWhichCustodian: false
  blocksALaterRequest: false
  showsACountAtRefusals: number
} {
  return {
    needsOneReasonLine: true,
    recordedWithTheCustodianAndItem: true,
    tellsTheRequesterWhichCustodian: false,
    blocksALaterRequest: false,
    showsACountAtRefusals:
      input.refusalsInAMonth >= CUSTODY_REFUSAL_REPORT_THRESHOLD
        ? CUSTODY_REFUSAL_REPORT_THRESHOLD
        : Number.POSITIVE_INFINITY,
  }
}

/** ENC-798: a workspace with no custodians at all. */
export function noCustodians(): {
  warnsOncePerSession: true
  createsTheItemWithOneWrap: true
  offersTwoCustodianSlots: true
  laterSetupAddsWrapsToOldItems: false
  reportCountsItemsWithoutACustodyWrap: true
} {
  return {
    warnsOncePerSession: true,
    createsTheItemWithOneWrap: true,
    offersTwoCustodianSlots: true,
    laterSetupAddsWrapsToOldItems: false,
    reportCountsItemsWithoutACustodyWrap: true,
  }
}
