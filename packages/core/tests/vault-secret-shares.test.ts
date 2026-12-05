import { describe, expect, it } from 'vitest'
import { rebuild } from '../src/private-vault/secret-shares'
import {
  SHARE_SPLIT_LIMITS,
  SPLIT_DEFAULT_COUNT,
  SPLIT_DEFAULT_THRESHOLD,
  SPLIT_MAX_PARTS,
  SPLIT_MIN_PARTS,
  inspectedSplit,
  lostShare,
  shareOutsideTheWorkspace,
  shareSplitLimits,
  splitSecret,
  splitterLosesTheDevice,
  thresholdChoice,
  vaultKeySplit,
  whereSharesAreKept,
} from '../src/private-vault'

describe('share split limits', () => {
  it('states the six things splitting cannot promise', () => {
    expect(shareSplitLimits()).toEqual(SHARE_SPLIT_LIMITS)
    expect(SHARE_SPLIT_LIMITS.length).toBe(6)
    expect(SPLIT_MIN_PARTS).toBe(2)
    expect(SPLIT_MAX_PARTS).toBe(9)
  })
})

describe('splitSecret', () => {
  it('accepts three of five and refuses a threshold below two', () => {
    expect(splitSecret({ threshold: 3, count: 5 }).accepted).toBe(true)
    expect(splitSecret({ threshold: 1, count: 5 }).accepted).toBe(false)
    expect(splitSecret({ threshold: 4, count: 3 }).accepted).toBe(false)
    expect(splitSecret({ threshold: 2, count: 10 }).accepted).toBe(false)
  })

  it('computes on the device and records no shares', () => {
    const split = splitSecret({ threshold: 3, count: 5 })
    expect(split.computedOnTheDevice).toBe(true)
    expect(split.fewerThanTheThresholdRevealNothing).toBe(true)
    expect(split.rebuildNeedsExactlyTheThreshold).toBe(true)
    expect(split.recordsTheThresholdAndCount).toBe(true)
    expect(split.recordsTheShares).toBe(false)
  })
})

describe('thresholdChoice', () => {
  it('shows how many shares can be lost', () => {
    expect(thresholdChoice({ threshold: 3, count: 5 }).sharesThatCanBeLost).toBe(2)
    expect(thresholdChoice({ threshold: 5, count: 5 }).sharesThatCanBeLost).toBe(0)
    expect(thresholdChoice({ threshold: 3, count: 5 }).offersAThresholdOfOne).toBe(false)
    expect(thresholdChoice({ threshold: 5, count: 5 }).allowsCountEqualToThreshold).toBe(true)
    expect(thresholdChoice({ threshold: 3, count: 5 }).defaultThreshold).toBe(
      SPLIT_DEFAULT_THRESHOLD,
    )
    expect(thresholdChoice({ threshold: 3, count: 5 }).defaultCount).toBe(SPLIT_DEFAULT_COUNT)
  })
})

describe('whereSharesAreKept', () => {
  it('refuses a second share in the same vault', () => {
    expect(whereSharesAreKept({ sharesAlreadyInThisVault: 0 }).acceptsThisShare).toBe(true)
    expect(whereSharesAreKept({ sharesAlreadyInThisVault: 1 }).acceptsThisShare).toBe(false)
  })

  it('names the holders and not which share is which', () => {
    const kept = whereSharesAreKept({ sharesAlreadyInThisVault: 0 })
    expect(kept.offersADownload).toBe(true)
    expect(kept.offersAVaultItem).toBe(true)
    expect(kept.namesTheHolders).toBe(true)
    expect(kept.namesWhichShareIsWhich).toBe(false)
  })
})

describe('rebuild', () => {
  it('needs the threshold and refuses a wrong share', () => {
    expect(rebuild({ sharesGiven: 2, threshold: 3, wrongShare: false }).rebuilt).toBe(false)
    expect(rebuild({ sharesGiven: 3, threshold: 3, wrongShare: false }).rebuilt).toBe(true)
    const wrong = rebuild({ sharesGiven: 3, threshold: 3, wrongShare: true })
    expect(wrong.rebuilt).toBe(false)
    expect(wrong.wrongShareCountsTowardTheThreshold).toBe(false)
    expect(wrong.showsTheSecretOnce).toBe(true)
    expect(wrong.storesTheSecret).toBe(false)
    expect(wrong.recordsTheActorAndTime).toBe(true)
  })
})

describe('lostShare', () => {
  it('marks a split unrecoverable below the threshold without deleting the secret', () => {
    const short = lostShare({ available: 2, threshold: 3 })
    expect(short.remainingAgainstTheThreshold).toBe(2)
    expect(short.unrecoverable).toBe(true)
    expect(short.deletesTheSecret).toBe(false)
    expect(short.markNeedsAReason).toBe(true)
    expect(short.theMarkCanBeReversed).toBe(true)
    expect(lostShare({ available: 3, threshold: 3 }).unrecoverable).toBe(false)
  })
})

describe('vaultKeySplit', () => {
  it('sends a workspace recovery split through the custody screen', () => {
    const refused = vaultKeySplit({ workspaceRecoveryKey: true, fromCustodyScreen: false })
    expect(refused.allowed).toBe(false)
    expect(refused.needsTheCustodyScreen).toBe(true)
    expect(vaultKeySplit({ workspaceRecoveryKey: true, fromCustodyScreen: true }).allowed).toBe(
      true,
    )
    expect(vaultKeySplit({ workspaceRecoveryKey: false, fromCustodyScreen: false }).allowed).toBe(
      true,
    )
  })

  it('never makes the vault readable by the split alone', () => {
    const split = vaultKeySplit({ workspaceRecoveryKey: false, fromCustodyScreen: false })
    expect(split.makesTheVaultReadableAlone).toBe(false)
    expect(split.undoingNeedsARebuild).toBe(true)
    expect(split.holdersSeeOnlyTheirShare).toBe(true)
  })
})

describe('splitterLosesTheDevice', () => {
  it('rebuilds from the shares without the record', () => {
    const lost = splitterLosesTheDevice()
    expect(lost.recordSurvivesInTheVault).toBe(true)
    expect(lost.sharesHeldOutsideTheSplitterVault).toBe(true)
    expect(lost.rebuildNeedsTheRecord).toBe(false)
    expect(lost.secretLeftInTheVault).toBe(false)
  })
})

describe('shareOutsideTheWorkspace', () => {
  it('needs no account and warns about delivery', () => {
    const share = shareOutsideTheWorkspace({ hasAddress: false })
    expect(share.needsAnAccount).toBe(false)
    expect(share.needsAnAddress).toBe(false)
    expect(share.sendsByEmail).toBe(false)
    expect(share.warnsOnceAboutDelivery).toBe(true)
    expect(share.verifiesTheHolder).toBe(false)
    expect(share.canBeRecalled).toBe(false)
  })
})

describe('inspectedSplit', () => {
  it('shows an admin the threshold and labels and no share', () => {
    const workspace = inspectedSplit({ personal: false })
    expect(workspace.visibleToAnAdmin).toBe(true)
    expect(workspace.showsAThresholdAndLabels).toBe(true)
    expect(workspace.showsAShare).toBe(false)
    expect(workspace.adminCanRebuild).toBe(false)
    expect(workspace.recordedAsASensitiveAct).toBe(true)
  })

  it('keeps a personal split invisible to an admin', () => {
    const personal = inspectedSplit({ personal: true })
    expect(personal.visibleToAnAdmin).toBe(false)
    expect(personal.showsAThresholdAndLabels).toBe(false)
    expect(personal.recordedAsASensitiveAct).toBe(false)
  })
})
