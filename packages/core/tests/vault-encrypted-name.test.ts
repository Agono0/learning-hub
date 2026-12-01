import { describe, expect, it } from 'vitest'
import {
  ENCRYPTED_NAME_LIMITS,
  INDEX_VALUE_BYTES,
  PARTIAL_SEARCH_PAGE,
  attachmentNames,
  duplicateNames,
  duplicateOnSave,
  encryptedNameLimits,
  exportedName,
  nameRecord,
  nameSearch,
  nameWithAPerson,
  rename,
  whatTheIndexReveals,
} from '../src/private-vault'

describe('encrypted name limits', () => {
  it('states the six things the design cannot promise', () => {
    expect(encryptedNameLimits()).toEqual(ENCRYPTED_NAME_LIMITS)
    expect(ENCRYPTED_NAME_LIMITS.length).toBe(6)
    expect(INDEX_VALUE_BYTES).toBe(16)
  })
})

describe('nameRecord', () => {
  it('stores the name encrypted and keeps the plain name off the store', () => {
    const record = nameRecord({ hasTheKey: true })
    expect(record.nameStoredEncrypted).toBe(true)
    expect(record.plainNameReachesTheStore).toBe(false)
    expect(record.indexIsATruncatedHashOfTheFoldedNameWithTheItemKey).toBe(true)
    expect(record.indexIsPerVault).toBe(true)
    expect(record.supportsPrefixMatching).toBe(false)
  })

  it('shows a placeholder without the key and rewrites both on rename', () => {
    expect(nameRecord({ hasTheKey: false }).showsAPlaceholderWithoutTheKey).toBe(true)
    expect(nameRecord({ hasTheKey: true }).showsAPlaceholderWithoutTheKey).toBe(false)
    expect(nameRecord({ hasTheKey: false }).renameRewritesBothAndRemovesTheOldValue).toBe(true)
  })
})

describe('whatTheIndexReveals', () => {
  it('reveals duplicates and how many items there are, and nothing ordered', () => {
    const index = whatTheIndexReveals({ items: 40, duplicateNames: 2 })
    expect(index.revealsADuplicate).toBe(true)
    expect(index.countOfIndexValues).toBe(40)
    expect(index.valueBytes).toBe(INDEX_VALUE_BYTES)
    expect(index.ordered).toBe(false)
    expect(index.sortableByTheStore).toBe(false)
    expect(index.letsAStoreCountAndGroup).toBe(true)
  })

  it('is rebuilt from the items', () => {
    const clean = whatTheIndexReveals({ items: 5, duplicateNames: 0 })
    expect(clean.revealsADuplicate).toBe(false)
    expect(clean.rebuiltFromItems).toBe(true)
  })
})

describe('nameWithAPerson', () => {
  it('warns once without blocking the save', () => {
    const flagged = nameWithAPerson({
      looksLikeAnIdentityNumber: true,
      matchesAMembersDisplayName: false,
    })
    expect(flagged.warningShown).toBe(true)
    expect(flagged.blocksTheSave).toBe(false)
    expect(flagged.oncePerItem).toBe(true)
    expect(flagged.offersAGenericRename).toBe(true)
    expect(flagged.checkedOnTheClient).toBe(true)
  })

  it('warns on a member display name and admits it catches no numberless name', () => {
    expect(
      nameWithAPerson({ looksLikeAnIdentityNumber: false, matchesAMembersDisplayName: true })
        .warningShown,
    ).toBe(true)
    expect(
      nameWithAPerson({ looksLikeAnIdentityNumber: false, matchesAMembersDisplayName: false })
        .warningShown,
    ).toBe(false)
    expect(
      nameWithAPerson({ looksLikeAnIdentityNumber: true, matchesAMembersDisplayName: false })
        .catchesNamesWithoutANumber,
    ).toBe(false)
  })
})

describe('rename', () => {
  it('removes the old index value and keeps no old name as a version', () => {
    const renamed = rename({ hasUpdatePermission: true })
    expect(renamed.keepsTheOldNameAsAVersion).toBe(false)
    expect(renamed.removesTheOldIndexValue).toBe(true)
    expect(renamed.recordsTheTimeAndActorOnly).toBe(true)
    expect(renamed.storesTheOldOrNewNameInActivity).toBe(false)
    expect(renamed.reachesACopyTheStoreKept).toBe(false)
  })

  it('refuses without update permission', () => {
    expect(rename({ hasUpdatePermission: false }).refusedWithoutPermission).toBe(true)
    expect(rename({ hasUpdatePermission: true }).refusedWithoutPermission).toBe(false)
  })
})

describe('duplicateNames', () => {
  it('keeps both items with their own ids and one index value', () => {
    const duplicates = duplicateNames({ items: 2 })
    expect(duplicates.addsACopySuffix).toBe(false)
    expect(duplicates.ids).toBe(2)
    expect(duplicates.indexValues).toBe(1)
    expect(duplicates.showsBothWithTheirDates).toBe(true)
    expect(duplicates.deletingOneLeavesTheIndexValueForTheOther).toBe(true)
  })
})

describe('nameSearch', () => {
  it('matches exactly on the index without decrypting', () => {
    const exact = nameSearch({ kind: 'exact' })
    expect(exact.decryptsNames).toBe(false)
    expect(exact.pageSize).toBe(0)
    expect(exact.saysWhetherItWasExactOrPartial).toBe(true)
    expect(exact.canMissAnItemOutsideThePages).toBe(false)
  })

  it('pages a partial search at two hundred and offers to go further', () => {
    const partial = nameSearch({ kind: 'partial' })
    expect(partial.decryptsNames).toBe(true)
    expect(partial.pageSize).toBe(PARTIAL_SEARCH_PAGE)
    expect(partial.offersToSearchFurther).toBe(true)
    expect(partial.canMissAnItemOutsideThePages).toBe(true)
    expect(partial.sendsTheTypedNameToTheServer).toBe(false)
  })
})

describe('attachmentNames', () => {
  it('stays inside the payload and out of the index', () => {
    const names = attachmentNames()
    expect(names.indexed).toBe(false)
    expect(names.searchable).toBe(false)
    expect(names.listedWithTheItem).toBe(false)
    expect(names.decryptedWhenTheItemOpens).toBe(true)
    expect(names.appearsInTheStoreRecord).toBe(false)
    expect(names.attachmentCountIsReadable).toBe(true)
  })
})

describe('duplicateOnSave', () => {
  it('shows one line naming the existing item and sends nothing', () => {
    const duplicate = duplicateOnSave({ matchesAnExistingIndexValue: true })
    expect(duplicate.showsOneLine).toBe(true)
    expect(duplicate.namesTheExistingItem).toBe(true)
    expect(duplicate.sendsNothing).toBe(true)
    expect(duplicate.blocksTheSave).toBe(false)
    expect(duplicate.offersToOpenTheExistingItem).toBe(true)
  })

  it('stays quiet for a near match', () => {
    const near = duplicateOnSave({ matchesAnExistingIndexValue: false })
    expect(near.showsOneLine).toBe(false)
    expect(near.triggersOnANearMatch).toBe(false)
  })
})

describe('exportedName', () => {
  it('writes names as they are and warns that they become readable', () => {
    const exported = exportedName({ collidesInTheExport: false })
    expect(exported.writesNamesAsTheyAre).toBe(true)
    expect(exported.warnsThatNamesBecomeReadable).toBe(true)
    expect(exported.suffixOnCollision).toBe(false)
    expect(exported.listFileMapsEveryWrittenNameToAnItemId).toBe(true)
    expect(exported.writesIndexValues).toBe(false)
    expect(exported.picksASharedFolderByDefault).toBe(false)
  })

  it('suffixes a name that collides in the export', () => {
    expect(exportedName({ collidesInTheExport: true }).suffixOnCollision).toBe(true)
  })
})
