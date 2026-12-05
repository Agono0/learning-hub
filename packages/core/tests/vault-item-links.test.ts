import { describe, expect, it } from 'vitest'
import {
  ITEM_LINK_LIMITS,
  backlinkPanel,
  deletedTargetLink,
  importedLink,
  itemLinkLimits,
  linkAndTheService,
  linkInSharedItem,
  linkTarget,
  notificationLink,
  unresolvableLink,
  versionLink,
} from '../src/private-vault'

describe('item link limits', () => {
  it('states the six things an encrypted link cannot promise', () => {
    expect(itemLinkLimits()).toEqual(ITEM_LINK_LIMITS)
    expect(ITEM_LINK_LIMITS.length).toBe(6)
    expect(ITEM_LINK_LIMITS).toContain('cannotRepairALinkBrokenByADeletion')
  })

  it('returns the same list on every call', () => {
    expect(itemLinkLimits()).toBe(ITEM_LINK_LIMITS)
  })
})

describe('linkTarget', () => {
  it('stores an id in the body and gives the service no edge', () => {
    const link = linkTarget({ readerCanResolveTheId: true })
    expect(link.storesAnIdInTheEncryptedBody).toBe(true)
    expect(link.serviceStoresAnEdge).toBe(false)
    expect(link.serviceKeepsAnInboundIndex).toBe(false)
    expect(link.survivesARenameOrAMove).toBe(true)
  })

  it('shows a plain id when the reader cannot resolve it, with no existence check', () => {
    const unresolved = linkTarget({ readerCanResolveTheId: false })
    expect(unresolved.resolvesTheTitleOnTheDevice).toBe(false)
    expect(unresolved.showsAPlainIdWithoutATitle).toBe(true)
    expect(unresolved.checksWhetherItExists).toBe(false)
  })
})

describe('unresolvableLink', () => {
  it('returns not found and asks for nothing', () => {
    const refusal = unresolvableLink()
    expect(refusal.returnsTheStandardNotFound).toBe(true)
    expect(refusal.asksForAccess).toBe(false)
    expect(refusal.sendsAnAccessRequestOnTheirBehalf).toBe(false)
    expect(refusal.cachesTheTargetsTitle).toBe(false)
  })

  it('is not counted as a denial against the reader', () => {
    expect(unresolvableLink().countedAsADenialAgainstTheReader).toBe(false)
    expect(unresolvableLink().offersAskTheOwnerAsAPlainMessage).toBe(true)
  })
})

describe('deletedTargetLink', () => {
  it('marks the link locally and clears the mark when the target returns', () => {
    expect(
      deletedTargetLink({ targetResolvesAgain: false }).marksTheLinkUnavailableOnThisDevice,
    ).toBe(true)
    expect(
      deletedTargetLink({ targetResolvesAgain: true }).marksTheLinkUnavailableOnThisDevice,
    ).toBe(false)
    expect(deletedTargetLink({ targetResolvesAgain: true }).clearsWhenTheTargetResolves).toBe(true)
  })

  it('never rewrites content and cannot tell deletion from destruction', () => {
    const dead = deletedTargetLink({ targetResolvesAgain: false })
    expect(dead.rewritesContent).toBe(false)
    expect(dead.rendersAsUnavailableNotAsAnError).toBe(true)
    expect(dead.tellsDeletionFromDestruction).toBe(false)
    expect(dead.revealsWhetherTheTargetEverExisted).toBe(false)
  })
})

describe('linkInSharedItem', () => {
  it('never grants the targets and shows a title only with access', () => {
    expect(linkInSharedItem({ recipientCanReadTheTarget: false }).shareGrantsAccessToTargets).toBe(
      false,
    )
    expect(linkInSharedItem({ recipientCanReadTheTarget: true }).recipientSeesTheTitle).toBe(true)
    expect(linkInSharedItem({ recipientCanReadTheTarget: false }).recipientSeesTheTitle).toBe(false)
  })

  it('counts the unreadable targets for the sender only', () => {
    const shared = linkInSharedItem({ recipientCanReadTheTarget: false })
    expect(shared.senderSeesTheCountTheyCannotRead).toBe(true)
    expect(shared.countComputedOnTheSendersDevice).toBe(true)
    expect(shared.countShownToTheRecipient).toBe(false)
    expect(shared.twoReadersMaySeeDifferentViews).toBe(true)
  })
})

describe('linkAndTheService', () => {
  it('sees a fetch and never the source id', () => {
    const service = linkAndTheService({ fetchesPerUserAction: 1 })
    expect(service.seesAFetch).toBe(true)
    expect(service.receivesTheSourceId).toBe(false)
    expect(service.canBuildTheEdge).toBe(false)
    expect(service.prefetchesTargets).toBe(false)
  })

  it('keeps the timing inference and resolves one target per action', () => {
    expect(linkAndTheService({ fetchesPerUserAction: 1 }).fetchesAtMostOneTargetPerAction).toBe(
      true,
    )
    expect(linkAndTheService({ fetchesPerUserAction: 5 }).fetchesAtMostOneTargetPerAction).toBe(
      false,
    )
    expect(linkAndTheService({ fetchesPerUserAction: 1 }).timingInferenceRemains).toBe(true)
  })
})

describe('importedLink', () => {
  it('creates a link on an exact title match only', () => {
    expect(
      importedLink({ exactTitleMatch: true, ambiguousMatch: false }).ambiguousMatchCreatesALink,
    ).toBe(true)
    expect(
      importedLink({ exactTitleMatch: true, ambiguousMatch: true }).ambiguousMatchCreatesALink,
    ).toBe(false)
    expect(
      importedLink({ exactTitleMatch: false, ambiguousMatch: false }).ambiguousMatchCreatesALink,
    ).toBe(false)
  })

  it('leaves an unmatched link as plain text and counts what happened', () => {
    const imported = importedLink({ exactTitleMatch: false, ambiguousMatch: false })
    expect(imported.unmatchedStaysPlainText).toBe(true)
    expect(imported.showsMatchedUnmatchedAndDropped).toBe(true)
    expect(imported.personCanDropAMatch).toBe(true)
    expect(imported.matchesOnTheDevice).toBe(true)
  })
})

describe('versionLink', () => {
  it('opens the named version and marks that it is not current', () => {
    const link = versionLink({
      kind: 'version',
      versionDestroyed: false,
      readerHasItemAccess: true,
    })
    expect(link.opensTheNamedVersion).toBe(true)
    expect(link.marksThatItIsNotCurrent).toBe(true)
    expect(link.grantsAccessToTheItem).toBe(false)
  })

  it('renders a destroyed version as unavailable and defaults to the item', () => {
    expect(
      versionLink({ kind: 'version', versionDestroyed: true, readerHasItemAccess: true })
        .rendersUnavailableWhenDestroyed,
    ).toBe(true)
    const itemLink = versionLink({
      kind: 'item',
      versionDestroyed: false,
      readerHasItemAccess: true,
    })
    expect(itemLink.opensTheNamedVersion).toBe(false)
    expect(itemLink.defaultIsTheItem).toBe(true)
  })
})

describe('backlinkPanel', () => {
  it('lists from the local index and states its scope', () => {
    const panel = backlinkPanel({ itemsOnThisDevice: 120, indexRebuilt: true })
    expect(panel.listsFromTheLocalIndex).toBe(true)
    expect(panel.statesItsScopeInOneLine).toBe(true)
    expect(panel.coveredItems).toBe(120)
    expect(panel.isAnInventoryOfTheVault).toBe(false)
  })

  it('shows nothing from another device before a rebuild and never blocks reading', () => {
    const stale = backlinkPanel({ itemsOnThisDevice: 120, indexRebuilt: false })
    expect(stale.includesAnotherDevicesLinkBeforeASync).toBe(false)
    expect(stale.coveredItems).toBe(0)
    expect(stale.rebuildIsResumable).toBe(true)
    expect(stale.rebuildBlocksReading).toBe(false)
  })
})

describe('notificationLink', () => {
  it('carries an id and no title', () => {
    const notification = notificationLink({ unlocked: true, titleResolvable: true })
    expect(notification.payloadCarriesTheItemIdAndEventKind).toBe(true)
    expect(notification.payloadCarriesATitle).toBe(false)
    expect(notification.genericLineIsTheSameForEveryItem).toBe(true)
  })

  it('shows a generic line before unlock and the id when no title resolves', () => {
    expect(
      notificationLink({ unlocked: false, titleResolvable: true }).beforeUnlockShowsAGenericLine,
    ).toBe(true)
    expect(
      notificationLink({ unlocked: true, titleResolvable: false })
        .showsTheIdWhenATitleCannotResolve,
    ).toBe(true)
    expect(notificationLink({ unlocked: true, titleResolvable: true }).canKeepOnlyABadge).toBe(true)
  })
})
