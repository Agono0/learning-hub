/**
 * A script that reads the vault (spec 27.78, ENC-770..779).
 *
 * A service identity has its own key pair and reads only the items a person
 * granted, because each grant wraps those item keys to the identity's public key.
 * A withdrawal is a permission change; rotation is what makes it cryptographic.
 */

export const SCRIPT_GRANT_LIMITS = [
  'cannotProtectThePrivateKeyOnTheScriptsMachine',
  'cannotMakeAWithdrawalCompleteWithoutRotatingItemKeys',
  'cannotStopAScriptReadingEverythingItWasGranted',
  'cannotVerifyWhatTheScriptDoesWithThePlaintext',
  'cannotResolveAConflictOnTheScriptsBehalf',
  'cannotDetectACopiedPrivateKey',
] as const

export const GRANT_LEVELS = ['read', 'read-write'] as const
export const SCRIPT_RECORD_DAYS = 90
export const BAD_KEY_PAUSE_THRESHOLD = 3

export function scriptGrantLimits(): readonly string[] {
  return SCRIPT_GRANT_LIMITS
}

/** ENC-770: a script gets its own key, not a person's. */
export function serviceIdentity(input: { grantedItemIds: readonly string[]; itemId: string }): {
  hasItsOwnKeyPair: true
  privateKeyInTheVault: false
  canOpenTheItem: boolean
  grantIsSeparateFromAShare: true
  namesThePurposeLine: true
} {
  return {
    hasItsOwnKeyPair: true,
    privateKeyInTheVault: false,
    canOpenTheItem: input.grantedItemIds.includes(input.itemId),
    grantIsSeparateFromAShare: true,
    namesThePurposeLine: true,
  }
}

/** ENC-771: what a grant lets a script do. */
export function grantLevel(input: { level: 'read' | 'read-write' }): {
  levels: readonly string[]
  canWriteANewVersion: boolean
  canCreateAnItem: false
  canShare: false
  canDelete: false
  canMove: false
  notifiesReaders: false
} {
  const write = input.level === 'read-write'
  return {
    levels: GRANT_LEVELS,
    canWriteANewVersion: write,
    canCreateAnItem: false,
    canShare: false,
    canDelete: false,
    canMove: false,
    notifiesReaders: false,
  }
}

/** ENC-772: a grant that is withdrawn. */
export function withdrawnGrant(input: { itemKeyRotated: boolean }): {
  nextRequestDenied: true
  aFetchedWrappedKeyStillOpens: boolean
  rotationIsWhatMakesItReal: boolean
  statesBothFactsOnTheScreen: true
  offersRotationInTheSameScreen: true
} {
  return {
    nextRequestDenied: true,
    aFetchedWrappedKeyStillOpens: !input.itemKeyRotated,
    rotationIsWhatMakesItReal: input.itemKeyRotated,
    statesBothFactsOnTheScreen: true,
    offersRotationInTheSameScreen: true,
  }
}

/** ENC-773: a script that reads a whole folder. */
export function folderGrant(input: { coversFutureItems: boolean; itemAddedLater: boolean }): {
  coversCurrentItems: true
  coversFutureItems: boolean
  reachesAnItemAddedLater: boolean
  aLaggingClientLeavesItClosed: boolean
  changingTheChoiceAddsTheMissedWraps: true
} {
  return {
    coversCurrentItems: true,
    coversFutureItems: input.coversFutureItems,
    reachesAnItemAddedLater: input.coversFutureItems && input.itemAddedLater,
    aLaggingClientLeavesItClosed: input.itemAddedLater,
    changingTheChoiceAddsTheMissedWraps: true,
  }
}

/** ENC-774: a script on a machine someone else controls. */
export function scriptMachine(input: { knownOrigin: boolean }): {
  saysTheKeyLivesOnTheScriptsMachine: true
  showsLastUseAndOrigin: true
  holdsANewOriginAfterItsFirstRequest: boolean
  canReachAVaultTheGranterCannotRead: false
  rateLimitedPerIdentity: true
} {
  return {
    saysTheKeyLivesOnTheScriptsMachine: true,
    showsLastUseAndOrigin: true,
    holdsANewOriginAfterItsFirstRequest: !input.knownOrigin,
    canReachAVaultTheGranterCannotRead: false,
    rateLimitedPerIdentity: true,
  }
}

/** ENC-775: what the record says about a script. */
export function scriptRecord(): {
  fields: readonly string[]
  holdsTheName: false
  holdsTheBody: false
  readsCountedPerHour: true
  readableByAdminsAndTheGranter: true
  keptForDays: number
} {
  return {
    fields: ['identity', 'itemId', 'action', 'result', 'time'],
    holdsTheName: false,
    holdsTheBody: false,
    readsCountedPerHour: true,
    readableByAdminsAndTheGranter: true,
    keptForDays: SCRIPT_RECORD_DAYS,
  }
}

/** ENC-776: a script that fails to unwrap. */
export function failedUnwrap(input: { hasGrant: boolean; badKeyInAnHour: number }): {
  code: 'no-grant' | 'bad-key' | null
  carriesItemDetail: false
  pausesTheIdentity: boolean
  clearsThePauseByTheScript: false
} {
  const paused = input.hasGrant && input.badKeyInAnHour >= BAD_KEY_PAUSE_THRESHOLD
  let code: 'no-grant' | 'bad-key' | null = null
  if (!input.hasGrant) code = 'no-grant'
  else if (paused) code = 'bad-key'
  return {
    code,
    carriesItemDetail: false,
    pausesTheIdentity: paused,
    clearsThePauseByTheScript: false,
  }
}

/** ENC-777: a person who leaves and leaves a script behind. */
export function departingPerson(input: { adopted: boolean }): {
  listsTheIdentitiesWithCounts: true
  anAdminCanTakeOver: true
  unadoptedGrantsWithdrawn: boolean
  rotatesItemKeys: false
  offersRotation: true
  takeoverRecorded: boolean
} {
  return {
    listsTheIdentitiesWithCounts: true,
    anAdminCanTakeOver: true,
    unadoptedGrantsWithdrawn: !input.adopted,
    rotatesItemKeys: false,
    offersRotation: true,
    takeoverRecorded: input.adopted,
  }
}

/** ENC-778: a script and a person editing the same item. */
export function scriptAndPersonEdit(input: { divergent: boolean }): {
  carriesABaseVersion: true
  producesAConflict: boolean
  merges: false
  scriptCanResolve: false
  noticesNameTheIdentity: boolean
  tellsTheGranterOnce: boolean
} {
  return {
    carriesABaseVersion: true,
    producesAConflict: input.divergent,
    merges: false,
    scriptCanResolve: false,
    noticesNameTheIdentity: input.divergent,
    tellsTheGranterOnce: input.divergent,
  }
}
