import { describe, expect, it } from 'vitest'
import {
  CUSTODIAN_SHARES,
  CUSTODY_LIMITS,
  CUSTODY_REFUSAL_REPORT_THRESHOLD,
  adoption,
  custodianUnavailable,
  custodians,
  custodyLimits,
  custodyRefusal,
  heldOwnerlessItem,
  noCustodians,
  noReaders,
  personalItemWithoutItsOwner,
  wraps,
} from '../src/private-vault'

describe('custody limits', () => {
  it('states the six things custody cannot promise', () => {
    expect(custodyLimits()).toEqual(CUSTODY_LIMITS)
    expect(CUSTODY_LIMITS.length).toBe(6)
    expect(CUSTODIAN_SHARES).toBe(2)
  })
})

describe('wraps', () => {
  it('gives a workspace item two wraps and a personal item one', () => {
    const workspace = wraps({ workspaceOwned: true })
    expect(workspace.wraps).toBe(2)
    expect(workspace.secondWrapToTheRecoveryKey).toBe(true)
    expect(workspace.recoveryPrivateKeyInTheVault).toBe(false)
    expect(workspace.aMemberCanUseTheRecoveryWrap).toBe(false)
    expect(wraps({ workspaceOwned: false }).wraps).toBe(1)
  })
})

describe('custodians', () => {
  it('needs both shares on one device', () => {
    expect(custodians({ sharesPresent: 1 }).opens).toBe(false)
    expect(custodians({ sharesPresent: 2 }).opens).toBe(true)
    const both = custodians({ sharesPresent: 2 })
    expect(both.oneShareOpensNothing).toBe(true)
    expect(both.needsBothOnOneDevice).toBe(true)
    expect(both.useRecordedWithTheItemId).toBe(true)
    expect(both.twoCustodiansCanReadEverythingTogether).toBe(true)
  })
})

describe('custodianUnavailable', () => {
  it('refuses with one available custodian and re-splits on a replacement', () => {
    const one = custodianUnavailable({ available: 1, replaced: false })
    expect(one.refusedWithOne).toBe(true)
    expect(one.namesTheAvailableCount).toBe(true)
    expect(one.aReplaceResplitsTheKey).toBe(false)
    expect(one.losingBothLosesTheRecoveryWrap).toBe(true)
    expect(custodianUnavailable({ available: 2, replaced: false }).refusedWithOne).toBe(false)
  })

  it('stops the old shares working after a re-split', () => {
    const replaced = custodianUnavailable({ available: 1, replaced: true })
    expect(replaced.aReplaceResplitsTheKey).toBe(true)
    expect(replaced.oldSharesStopWorking).toBe(true)
  })
})

describe('noReaders', () => {
  it('opens through custody and never deletes itself', () => {
    const empty = noReaders({ openedThroughCustody: true })
    expect(empty.showsTheCustodyPath).toBe(true)
    expect(empty.openerBecomesAReader).toBe(true)
    expect(empty.deletesItself).toBe(false)
    expect(empty.countedInTheWorkspaceReport).toBe(true)
    expect(noReaders({ openedThroughCustody: false }).openerBecomesAReader).toBe(false)
  })
})

describe('personalItemWithoutItsOwner', () => {
  it('has no admin path and keeps its metadata', () => {
    const personal = personalItemWithoutItsOwner()
    expect(personal.unreadable).toBe(true)
    expect(personal.namesTheMissingKeyHolder).toBe(true)
    expect(personal.anyAdminPath).toBe(false)
    expect(personal.metadataSurvives).toBe(true)
    expect(personal.anAdminCanDeleteIt).toBe(true)
    expect(personal.noBackDoor).toBe(true)
  })
})

describe('adoption', () => {
  it('needs a custody open first and keeps the shares', () => {
    expect(adoption({ openedThroughCustody: false }).allowed).toBe(false)
    const adopted = adoption({ openedThroughCustody: true })
    expect(adopted.allowed).toBe(true)
    expect(adopted.reWrapsForTheAdopterAndTheCustodyKey).toBe(true)
    expect(adopted.keepsTheExistingReaderWraps).toBe(true)
    expect(adopted.keepsTheShares).toBe(true)
    expect(adopted.recordedWithTheAdopterAndTime).toBe(true)
  })
})

describe('heldOwnerlessItem', () => {
  it('blocks the deletion of a held personal item and allows adoption', () => {
    const held = heldOwnerlessItem({ personal: true, holdReleased: false })
    expect(held.custodyOpenBlocked).toBe(false)
    expect(held.deletionBlocked).toBe(true)
    expect(held.adoptionAllowed).toBe(true)
    expect(held.showsBothLines).toBe(true)
  })

  it('lets a release free the deletion', () => {
    expect(heldOwnerlessItem({ personal: true, holdReleased: true }).deletionBlocked).toBe(false)
    expect(heldOwnerlessItem({ personal: false, holdReleased: false }).deletionBlocked).toBe(false)
  })
})

describe('custodyRefusal', () => {
  it('records the refusal without naming the custodian to the requester', () => {
    const refused = custodyRefusal({ refusalsInAMonth: 1 })
    expect(refused.needsOneReasonLine).toBe(true)
    expect(refused.recordedWithTheCustodianAndItem).toBe(true)
    expect(refused.tellsTheRequesterWhichCustodian).toBe(false)
    expect(refused.blocksALaterRequest).toBe(false)
    expect(refused.showsACountAtRefusals).toBe(Number.POSITIVE_INFINITY)
  })

  it('shows a count at three refusals in a month', () => {
    expect(
      custodyRefusal({ refusalsInAMonth: CUSTODY_REFUSAL_REPORT_THRESHOLD }).showsACountAtRefusals,
    ).toBe(3)
  })
})

describe('noCustodians', () => {
  it('warns once and creates the item with one wrap', () => {
    const none = noCustodians()
    expect(none.warnsOncePerSession).toBe(true)
    expect(none.createsTheItemWithOneWrap).toBe(true)
    expect(none.offersTwoCustodianSlots).toBe(true)
    expect(none.laterSetupAddsWrapsToOldItems).toBe(false)
    expect(none.reportCountsItemsWithoutACustodyWrap).toBe(true)
  })
})
