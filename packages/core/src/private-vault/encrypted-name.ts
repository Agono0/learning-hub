/**
 * A name that is also secret (spec 27.72, ENC-710..719).
 *
 * The name is stored encrypted and the store holds only a truncated hash of the
 * folded name with the item key, which supports equality and not prefix search.
 * The index lets a store count and group, and the product says so. These
 * functions take the name and index state as input; no plain name passes here.
 */

export const ENCRYPTED_NAME_LIMITS = [
  'cannotHideThatTwoItemsShareAName',
  'cannotHideHowManyItemsAVaultHolds',
  'cannotStopAStoreThatKeptAnOldIndexValueFromMatching',
  'cannotHideAnAttachmentsCountOrAnItemsSize',
  'cannotMakeAPartialNameSearchComplete',
  'cannotKeepANameOutOfAnExportAScreenshotOrACopy',
] as const

export const INDEX_VALUE_BYTES = 16
export const PARTIAL_SEARCH_PAGE = 200

export function encryptedNameLimits(): readonly string[] {
  return ENCRYPTED_NAME_LIMITS
}

/** ENC-710: an encrypted name and an equality index. */
export function nameRecord(input: { hasTheKey: boolean }): {
  nameStoredEncrypted: true
  plainNameReachesTheStore: false
  indexIsATruncatedHashOfTheFoldedNameWithTheItemKey: true
  indexIsPerVault: true
  supportsPrefixMatching: false
  showsAPlaceholderWithoutTheKey: boolean
  renameRewritesBothAndRemovesTheOldValue: true
} {
  return {
    nameStoredEncrypted: true,
    plainNameReachesTheStore: false,
    indexIsATruncatedHashOfTheFoldedNameWithTheItemKey: true,
    indexIsPerVault: true,
    supportsPrefixMatching: false,
    showsAPlaceholderWithoutTheKey: !input.hasTheKey,
    renameRewritesBothAndRemovesTheOldValue: true,
  }
}

/** ENC-711: what the index reveals, stated plainly. */
export function whatTheIndexReveals(input: { items: number; duplicateNames: number }): {
  revealsADuplicate: boolean
  countOfIndexValues: number
  valueBytes: number
  ordered: false
  sortableByTheStore: false
  rebuiltFromItems: true
  letsAStoreCountAndGroup: true
} {
  return {
    revealsADuplicate: input.duplicateNames > 0,
    countOfIndexValues: input.items,
    valueBytes: INDEX_VALUE_BYTES,
    ordered: false,
    sortableByTheStore: false,
    rebuiltFromItems: true,
    letsAStoreCountAndGroup: true,
  }
}

/** ENC-712: a name with a person in it. */
export function nameWithAPerson(input: {
  looksLikeAnIdentityNumber: boolean
  matchesAMembersDisplayName: boolean
}): {
  warningShown: boolean
  blocksTheSave: false
  oncePerItem: true
  offersAGenericRename: boolean
  checkedOnTheClient: true
  catchesNamesWithoutANumber: false
} {
  const flagged = input.looksLikeAnIdentityNumber || input.matchesAMembersDisplayName
  return {
    warningShown: flagged,
    blocksTheSave: false,
    oncePerItem: true,
    offersAGenericRename: flagged,
    checkedOnTheClient: true,
    catchesNamesWithoutANumber: false,
  }
}

/** ENC-713: a rename hides what it was. */
export function rename(input: { hasUpdatePermission: boolean }): {
  keepsTheOldNameAsAVersion: false
  removesTheOldIndexValue: true
  recordsTheTimeAndActorOnly: true
  storesTheOldOrNewNameInActivity: false
  refusedWithoutPermission: boolean
  reachesACopyTheStoreKept: false
} {
  return {
    keepsTheOldNameAsAVersion: false,
    removesTheOldIndexValue: true,
    recordsTheTimeAndActorOnly: true,
    storesTheOldOrNewNameInActivity: false,
    refusedWithoutPermission: !input.hasUpdatePermission,
    reachesACopyTheStoreKept: false,
  }
}

/** ENC-714: the name is not unique and the id is. */
export function duplicateNames(input: { items: number }): {
  addsACopySuffix: false
  ids: number
  indexValues: number
  showsBothWithTheirDates: true
  deletingOneLeavesTheIndexValueForTheOther: true
} {
  return {
    addsACopySuffix: false,
    ids: input.items,
    indexValues: 1,
    showsBothWithTheirDates: true,
    deletingOneLeavesTheIndexValueForTheOther: true,
  }
}

/** ENC-715: exact search by index, partial search over a page. */
export function nameSearch(input: { kind: 'exact' | 'partial' }): {
  decryptsNames: boolean
  pageSize: number
  sendsTheTypedNameToTheServer: false
  saysWhetherItWasExactOrPartial: true
  offersToSearchFurther: boolean
  canMissAnItemOutsideThePages: boolean
} {
  const exact = input.kind === 'exact'
  return {
    decryptsNames: !exact,
    pageSize: exact ? 0 : PARTIAL_SEARCH_PAGE,
    sendsTheTypedNameToTheServer: false,
    saysWhetherItWasExactOrPartial: true,
    offersToSearchFurther: !exact,
    canMissAnItemOutsideThePages: !exact,
  }
}

/** ENC-716: attachment names live inside the payload. */
export function attachmentNames(): {
  indexed: false
  searchable: false
  listedWithTheItem: false
  decryptedWhenTheItemOpens: true
  appearsInTheStoreRecord: false
  attachmentCountIsReadable: true
} {
  return {
    indexed: false,
    searchable: false,
    listedWithTheItem: false,
    decryptedWhenTheItemOpens: true,
    appearsInTheStoreRecord: false,
    attachmentCountIsReadable: true,
  }
}

/** ENC-717: a name typed in a hurry. */
export function duplicateOnSave(input: { matchesAnExistingIndexValue: boolean }): {
  showsOneLine: boolean
  namesTheExistingItem: boolean
  sendsNothing: true
  blocksTheSave: false
  offersToOpenTheExistingItem: boolean
  triggersOnANearMatch: false
} {
  return {
    showsOneLine: input.matchesAnExistingIndexValue,
    namesTheExistingItem: input.matchesAnExistingIndexValue,
    sendsNothing: true,
    blocksTheSave: false,
    offersToOpenTheExistingItem: input.matchesAnExistingIndexValue,
    triggersOnANearMatch: false,
  }
}

/** ENC-718: a name on an exported file. */
export function exportedName(input: { collidesInTheExport: boolean }): {
  writesNamesAsTheyAre: true
  warnsThatNamesBecomeReadable: true
  suffixOnCollision: boolean
  listFileMapsEveryWrittenNameToAnItemId: true
  writesIndexValues: false
  picksASharedFolderByDefault: false
} {
  return {
    writesNamesAsTheyAre: true,
    warnsThatNamesBecomeReadable: true,
    suffixOnCollision: input.collidesInTheExport,
    listFileMapsEveryWrittenNameToAnItemId: true,
    writesIndexValues: false,
    picksASharedFolderByDefault: false,
  }
}
