/**
 * Links between encrypted items (spec 27.61, ENC-600..609).
 *
 * A link stores a target id inside the encrypted body, so the service learns no
 * edge and holds no inbound index. Resolution happens on the reader's device,
 * backlinks come from a local index, and a link the reader cannot open gives
 * the standard not found response. These functions take the link and access
 * state as input and state what the reader sees and what the service learns.
 */

export const ITEM_LINK_LIMITS = [
  'cannotGiveABacklinkListThatCoversTheWholeVault',
  'cannotConfirmATargetExistsWithoutAFetch',
  'cannotKeepALinkWorkingWhenTheTargetsKeyIsDestroyed',
  'cannotStopAReaderWithBothItemsFromDrawingTheConnection',
  'cannotRepairALinkBrokenByADeletion',
  'cannotShowTheSameViewToTwoReaders',
] as const

export function itemLinkLimits(): readonly string[] {
  return ITEM_LINK_LIMITS
}

/** ENC-600: an id inside the body, resolved on the device. */
export function linkTarget(input: { readerCanResolveTheId: boolean }): {
  storesAnIdInTheEncryptedBody: true
  serviceStoresAnEdge: false
  serviceKeepsAnInboundIndex: false
  localIndexPerDevice: true
  resolvesTheTitleOnTheDevice: boolean
  showsAPlainIdWithoutATitle: boolean
  checksWhetherItExists: false
  survivesARenameOrAMove: true
} {
  return {
    storesAnIdInTheEncryptedBody: true,
    serviceStoresAnEdge: false,
    serviceKeepsAnInboundIndex: false,
    localIndexPerDevice: true,
    resolvesTheTitleOnTheDevice: input.readerCanResolveTheId,
    showsAPlainIdWithoutATitle: !input.readerCanResolveTheId,
    checksWhetherItExists: false,
    survivesARenameOrAMove: true,
  }
}

/** ENC-601: a link the reader cannot open looks like any other not found. */
export function unresolvableLink(): {
  returnsTheStandardNotFound: true
  saysTheTargetIsUnavailableToThisPerson: true
  asksForAccess: false
  offersAskTheOwnerAsAPlainMessage: true
  sendsAnAccessRequestOnTheirBehalf: false
  cachesTheTargetsTitle: false
  countedAsADenialAgainstTheReader: false
} {
  return {
    returnsTheStandardNotFound: true,
    saysTheTargetIsUnavailableToThisPerson: true,
    asksForAccess: false,
    offersAskTheOwnerAsAPlainMessage: true,
    sendsAnAccessRequestOnTheirBehalf: false,
    cachesTheTargetsTitle: false,
    countedAsADenialAgainstTheReader: false,
  }
}

/** ENC-602: a deleted target leaves a local mark, and content is not rewritten. */
export function deletedTargetLink(input: { targetResolvesAgain: boolean }): {
  marksTheLinkUnavailableOnThisDevice: boolean
  markIsLocal: true
  clearsWhenTheTargetResolves: boolean
  rewritesContent: false
  rendersAsUnavailableNotAsAnError: true
  tellsDeletionFromDestruction: false
  revealsWhetherTheTargetEverExisted: false
} {
  return {
    marksTheLinkUnavailableOnThisDevice: !input.targetResolvesAgain,
    markIsLocal: true,
    clearsWhenTheTargetResolves: input.targetResolvesAgain,
    rewritesContent: false,
    rendersAsUnavailableNotAsAnError: true,
    tellsDeletionFromDestruction: false,
    revealsWhetherTheTargetEverExisted: false,
  }
}

/** ENC-603: a share never carries the targets. */
export function linkInSharedItem(input: { recipientCanReadTheTarget: boolean }): {
  shareGrantsAccessToTargets: false
  recipientSeesTheTitle: boolean
  senderSeesTheCountTheyCannotRead: true
  countComputedOnTheSendersDevice: true
  countShownToTheRecipient: false
  twoReadersMaySeeDifferentViews: true
} {
  return {
    shareGrantsAccessToTargets: false,
    recipientSeesTheTitle: input.recipientCanReadTheTarget,
    senderSeesTheCountTheyCannotRead: true,
    countComputedOnTheSendersDevice: true,
    countShownToTheRecipient: false,
    twoReadersMaySeeDifferentViews: true,
  }
}

/** ENC-604: what the service can see. */
export function linkAndTheService(input: { fetchesPerUserAction: number }): {
  seesAFetch: true
  receivesTheSourceId: false
  canBuildTheEdge: false
  prefetchesTargets: false
  timingInferenceRemains: true
  fetchesAtMostOneTargetPerAction: boolean
} {
  return {
    seesAFetch: true,
    receivesTheSourceId: false,
    canBuildTheEdge: false,
    prefetchesTargets: false,
    timingInferenceRemains: true,
    fetchesAtMostOneTargetPerAction: input.fetchesPerUserAction <= 1,
  }
}

/** ENC-605: an import matches titles on the device and never guesses. */
export function importedLink(input: { exactTitleMatch: boolean; ambiguousMatch: boolean }): {
  matchesOnTheDevice: true
  ambiguousMatchCreatesALink: boolean
  unmatchedStaysPlainText: true
  showsMatchedUnmatchedAndDropped: true
  personCanDropAMatch: true
  serviceSeesTheImportedContent: true
} {
  return {
    matchesOnTheDevice: true,
    ambiguousMatchCreatesALink: input.exactTitleMatch && !input.ambiguousMatch,
    unmatchedStaysPlainText: true,
    showsMatchedUnmatchedAndDropped: true,
    personCanDropAMatch: true,
    serviceSeesTheImportedContent: true,
  }
}

/** ENC-606: a link to an item or to one version, never implied. */
export function versionLink(input: {
  kind: 'item' | 'version'
  versionDestroyed: boolean
  readerHasItemAccess: boolean
}): {
  opensTheNamedVersion: boolean
  marksThatItIsNotCurrent: boolean
  rendersUnavailableWhenDestroyed: boolean
  grantsAccessToTheItem: false
  defaultIsTheItem: true
  chosenWithOneControl: true
} {
  const isVersion = input.kind === 'version'
  return {
    opensTheNamedVersion: isVersion && !input.versionDestroyed,
    marksThatItIsNotCurrent: isVersion,
    rendersUnavailableWhenDestroyed: isVersion && input.versionDestroyed,
    grantsAccessToTheItem: false,
    defaultIsTheItem: true,
    chosenWithOneControl: true,
  }
}

/** ENC-607: backlinks are a local convenience. */
export function backlinkPanel(input: { itemsOnThisDevice: number; indexRebuilt: boolean }): {
  listsFromTheLocalIndex: true
  statesItsScopeInOneLine: true
  includesAnotherDevicesLinkBeforeASync: false
  rebuildIsResumable: true
  rebuildBlocksReading: false
  isAnInventoryOfTheVault: false
  coveredItems: number
} {
  return {
    listsFromTheLocalIndex: true,
    statesItsScopeInOneLine: true,
    includesAnotherDevicesLinkBeforeASync: false,
    rebuildIsResumable: true,
    rebuildBlocksReading: false,
    isAnInventoryOfTheVault: false,
    coveredItems: input.indexRebuilt ? input.itemsOnThisDevice : 0,
  }
}

/** ENC-608: a notification carries an id and no title. */
export function notificationLink(input: { unlocked: boolean; titleResolvable: boolean }): {
  payloadCarriesTheItemIdAndEventKind: true
  payloadCarriesATitle: false
  beforeUnlockShowsAGenericLine: boolean
  showsTheIdWhenATitleCannotResolve: boolean
  genericLineIsTheSameForEveryItem: true
  canKeepOnlyABadge: true
  timingStillRevealsThatSomethingChanged: true
} {
  return {
    payloadCarriesTheItemIdAndEventKind: true,
    payloadCarriesATitle: false,
    beforeUnlockShowsAGenericLine: !input.unlocked,
    showsTheIdWhenATitleCannotResolve: input.unlocked && !input.titleResolvable,
    genericLineIsTheSameForEveryItem: true,
    canKeepOnlyABadge: true,
    timingStillRevealsThatSomethingChanged: true,
  }
}
