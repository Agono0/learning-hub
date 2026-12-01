/**
 * Splitting a secret into shares (spec 27.82, ENC-810..819).
 *
 * A secret is split on the person's device into shares where a stated number
 * rebuild it and fewer reveal nothing. The product never holds every share, and a
 * rebuild shows the secret once.
 */

export const SHARE_SPLIT_LIMITS = [
  'cannotStopEnoughHoldersGatheringAndRebuilding',
  'cannotVerifyAHolderStillHasTheirShare',
  'cannotRecallAShareDeliveredToTheWrongPerson',
  'cannotProtectARebuildOnACompromisedDevice',
  'cannotChangeAThresholdWithoutARebuild',
  'cannotMakeALostShareReappear',
] as const

export const SPLIT_MIN_PARTS = 2
export const SPLIT_MAX_PARTS = 9
export const SPLIT_DEFAULT_THRESHOLD = 3
export const SPLIT_DEFAULT_COUNT = 5

export function shareSplitLimits(): readonly string[] {
  return SHARE_SPLIT_LIMITS
}

/** ENC-810: a secret split so that three of five can rebuild it. */
export function splitSecret(input: { threshold: number; count: number }): {
  accepted: boolean
  computedOnTheDevice: true
  fewerThanTheThresholdRevealNothing: true
  rebuildNeedsExactlyTheThreshold: true
  recordsTheThresholdAndCount: true
  recordsTheShares: false
} {
  const accepted =
    input.threshold >= SPLIT_MIN_PARTS &&
    input.count >= input.threshold &&
    input.count <= SPLIT_MAX_PARTS
  return {
    accepted,
    computedOnTheDevice: true,
    fewerThanTheThresholdRevealNothing: true,
    rebuildNeedsExactlyTheThreshold: true,
    recordsTheThresholdAndCount: true,
    recordsTheShares: false,
  }
}

/** ENC-811: choosing the threshold. */
export function thresholdChoice(input: { threshold: number; count: number }): {
  sharesThatCanBeLost: number
  offersAThresholdOfOne: false
  allowsCountEqualToThreshold: boolean
  defaultThreshold: number
  defaultCount: number
} {
  return {
    sharesThatCanBeLost: Math.max(0, input.count - input.threshold),
    offersAThresholdOfOne: false,
    allowsCountEqualToThreshold: input.count === input.threshold,
    defaultThreshold: SPLIT_DEFAULT_THRESHOLD,
    defaultCount: SPLIT_DEFAULT_COUNT,
  }
}

/** ENC-812: where the shares are kept. */
export function whereSharesAreKept(input: { sharesAlreadyInThisVault: number }): {
  offersADownload: true
  offersAVaultItem: true
  acceptsThisShare: boolean
  namesTheHolders: true
  namesWhichShareIsWhich: false
} {
  return {
    offersADownload: true,
    offersAVaultItem: true,
    acceptsThisShare: input.sharesAlreadyInThisVault < 1,
    namesTheHolders: true,
    namesWhichShareIsWhich: false,
  }
}

/** ENC-813: rebuilding a split secret. */
export function rebuild(input: { sharesGiven: number; threshold: number; wrongShare: boolean }): {
  rebuilt: boolean
  showsTheSecretOnce: true
  storesTheSecret: false
  wrongShareCountsTowardTheThreshold: false
  recordsTheActorAndTime: true
} {
  return {
    rebuilt: !input.wrongShare && input.sharesGiven >= input.threshold,
    showsTheSecretOnce: true,
    storesTheSecret: false,
    wrongShareCountsTowardTheThreshold: false,
    recordsTheActorAndTime: true,
  }
}

/** ENC-814: a share that a holder cannot find. */
export function lostShare(input: { available: number; threshold: number }): {
  markNeedsAReason: true
  remainingAgainstTheThreshold: number
  unrecoverable: boolean
  deletesTheSecret: false
  theMarkCanBeReversed: true
} {
  return {
    markNeedsAReason: true,
    remainingAgainstTheThreshold: input.available,
    unrecoverable: input.available < input.threshold,
    deletesTheSecret: false,
    theMarkCanBeReversed: true,
  }
}

/** ENC-815: a split secret that is a vault key. */
export function vaultKeySplit(input: {
  workspaceRecoveryKey: boolean
  fromCustodyScreen: boolean
}): {
  allowed: boolean
  needsTheCustodyScreen: boolean
  undoingNeedsARebuild: true
  makesTheVaultReadableAlone: false
  holdersSeeOnlyTheirShare: true
} {
  return {
    allowed: input.workspaceRecoveryKey ? input.fromCustodyScreen : true,
    needsTheCustodyScreen: input.workspaceRecoveryKey && !input.fromCustodyScreen,
    undoingNeedsARebuild: true,
    makesTheVaultReadableAlone: false,
    holdersSeeOnlyTheirShare: true,
  }
}

/** ENC-816: a split made on a device that is lost. */
export function splitterLosesTheDevice(): {
  recordSurvivesInTheVault: true
  sharesHeldOutsideTheSplitterVault: true
  rebuildNeedsTheRecord: false
  secretLeftInTheVault: false
} {
  return {
    recordSurvivesInTheVault: true,
    sharesHeldOutsideTheSplitterVault: true,
    rebuildNeedsTheRecord: false,
    secretLeftInTheVault: false,
  }
}

/** ENC-817: a share delivered to someone who is not a member. */
export function shareOutsideTheWorkspace(input: { hasAddress: boolean }): {
  needsAnAccount: false
  needsAnAddress: boolean
  sendsByEmail: false
  warnsOnceAboutDelivery: true
  verifiesTheHolder: false
  canBeRecalled: false
} {
  return {
    needsAnAccount: false,
    needsAnAddress: input.hasAddress,
    sendsByEmail: false,
    warnsOnceAboutDelivery: true,
    verifiesTheHolder: false,
    canBeRecalled: false,
  }
}

/** ENC-818: a split that someone asks to inspect. */
export function inspectedSplit(input: { personal: boolean }): {
  visibleToAnAdmin: boolean
  showsAThresholdAndLabels: boolean
  showsAShare: false
  adminCanRebuild: false
  recordedAsASensitiveAct: boolean
} {
  return {
    visibleToAnAdmin: !input.personal,
    showsAThresholdAndLabels: !input.personal,
    showsAShare: false,
    adminCanRebuild: false,
    recordedAsASensitiveAct: !input.personal,
  }
}
