/**
 * Tags and folders on a vault item (spec 27.28, ENC-1244..1251).
 *
 * A tag is a small word that can still say a great deal, so it lives inside
 * the encrypted item and the device builds its own index while the vault is
 * unlocked. A folder tree is one encrypted blob, and a move changes the blob
 * rather than the item. Nothing here encrypts or indexes: callers supply the
 * key and the item count.
 */

export const TAG_MAX_CHARS = 40
export const TAGS_PER_ITEM = 20
export const FOLDER_MAX_DEPTH = 6

export const TAG_LIMITS = [
  'aTagCannotHideItsTopicFromASharedMember',
  'aTagCannotBeIndexedWithoutMemory',
  'aTagCannotHideAFolderBlobSize',
  'aTagCannotBePrivateInAPlainExport',
  'aTagCannotBeRightWhenChosenWrongly',
  'aTagCannotBeRemovedFromAScreenshot',
] as const

export function tagLimits(): readonly string[] {
  return TAG_LIMITS
}

/** ENC-1244: tags are encrypted and indexed on the device. */
export function tagStorage(): {
  insideItem: true
  serverStoresText: false
  indexBuiltAtUnlock: true
  indexClearedAtLock: true
  tagsInMemoryWhileOpen: true
} {
  return {
    insideItem: true,
    serverStoresText: false,
    indexBuiltAtUnlock: true,
    indexClearedAtLock: true,
    tagsInMemoryWhileOpen: true,
  }
}

export type TagCheck = { allowed: boolean; reason: 'tooLong' | 'tooMany' | null }

export function tagCheck(input: { text: string; existing: number }): TagCheck {
  if ([...input.text].length > TAG_MAX_CHARS) {
    return { allowed: false, reason: 'tooLong' }
  }
  if (input.existing >= TAGS_PER_ITEM) {
    return { allowed: false, reason: 'tooMany' }
  }
  return { allowed: true, reason: null }
}

/** ENC-1245: folders are one encrypted blob with a depth cap. */
export function folderBlob(input: { depth: number }): {
  oneBlob: true
  moveChangesBlobNotItem: true
  serverSeesBlobSize: true
  allowed: boolean
  maxDepth: number
} {
  return {
    oneBlob: true,
    moveChangesBlobNotItem: true,
    serverSeesBlobSize: true,
    allowed: input.depth <= FOLDER_MAX_DEPTH,
    maxDepth: FOLDER_MAX_DEPTH,
  }
}

export function sharedFolder(): { ownKey: true; encryptedWith: 'folderKey' } {
  return { ownKey: true, encryptedWith: 'folderKey' }
}

/** ENC-1246: a shared tag lives in the shared state, a private one in the personal part. */
export function tagScope(scope: 'shared' | 'private'): {
  encryptedWith: 'vaultKey' | 'personalKey'
  visibleToMembers: boolean
  sameTextAllowedInBoth: true
  toldWhichKind: true
} {
  return {
    encryptedWith: scope === 'shared' ? 'vaultKey' : 'personalKey',
    visibleToMembers: scope === 'shared',
    sameTextAllowedInBoth: true,
    toldWhichKind: true,
  }
}

/** ENC-1247: search by tag uses the local index and shows nothing while locked. */
export function tagSearch(input: { locked: boolean; matches: number }): {
  results: number
  titlesOnly: true
  logsTag: false
  showsCount: boolean
} {
  if (input.locked) {
    return { results: 0, titlesOnly: true, logsTag: false, showsCount: false }
  }
  return { results: input.matches, titlesOnly: true, logsTag: false, showsCount: true }
}

/** ENC-1248: a rename rewrites every item, one encrypted step each. */
export function renameTag(input: { items: number; failed: number }): {
  showsItemCount: number
  perItemVersion: true
  retriesFailedItems: boolean
  keepsOldTextSomewhere: false
} {
  return {
    showsItemCount: input.items,
    perItemVersion: true,
    retriesFailedItems: input.failed > 0,
    keepsOldTextSomewhere: false,
  }
}

export function mergeTags(input: { chosenText: string | null; olderText: string }): {
  text: string
  keepsOlderUnlessChosen: true
} {
  return {
    text: input.chosenText ?? input.olderText,
    keepsOlderUnlessChosen: true,
  }
}

/** ENC-1249: the vault does not tag items by content on its own. */
export function autoTags(): {
  modelReadsContent: false
  manualOnly: true
  templateMayAddFixedTag: true
  workspaceCanEnableContentTagging: false
} {
  return {
    modelReadsContent: false,
    manualOnly: true,
    templateMayAddFixedTag: true,
    workspaceCanEnableContentTagging: false,
  }
}

/** ENC-1250: an export holds tags in plain text only after the confirm. */
export function exportWithTags(input: { encrypted: boolean; confirmed: boolean }): {
  made: boolean
  tagsInPlainText: boolean
  tagsInsideCiphertext: boolean
  confirmListsTagUse: true
} {
  return {
    made: input.encrypted || input.confirmed,
    tagsInPlainText: !input.encrypted && input.confirmed,
    tagsInsideCiphertext: input.encrypted,
    confirmListsTagUse: true,
  }
}
