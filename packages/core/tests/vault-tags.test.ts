import { describe, expect, it } from 'vitest'

import {
  FOLDER_MAX_DEPTH,
  TAGS_PER_ITEM,
  TAG_LIMITS,
  TAG_MAX_CHARS,
  autoTags,
  exportWithTags,
  folderBlob,
  mergeTags,
  renameTag,
  sharedFolder,
  tagCheck,
  tagLimits,
  tagScope,
  tagSearch,
  tagStorage,
} from '../src/private-vault/tags'

describe('tags are encrypted', () => {
  it('keeps the text inside the item and indexes it only while unlocked', () => {
    const storage = tagStorage()
    expect(storage.insideItem).toBe(true)
    expect(storage.serverStoresText).toBe(false)
    expect(storage.indexBuiltAtUnlock).toBe(true)
    expect(storage.indexClearedAtLock).toBe(true)
    expect(storage.tagsInMemoryWhileOpen).toBe(true)
  })

  it('caps a tag at forty characters and twenty per item', () => {
    expect(TAG_MAX_CHARS).toBe(40)
    expect(TAGS_PER_ITEM).toBe(20)
    expect(tagCheck({ text: 'x'.repeat(40), existing: 0 }).allowed).toBe(true)
    expect(tagCheck({ text: 'x'.repeat(41), existing: 0 }).reason).toBe('tooLong')
    expect(tagCheck({ text: 'ok', existing: 20 }).reason).toBe('tooMany')
  })
})

describe('folders', () => {
  it('is one blob capped at six levels, and a move changes the blob', () => {
    expect(FOLDER_MAX_DEPTH).toBe(6)
    const shallow = folderBlob({ depth: 6 })
    expect(shallow.allowed).toBe(true)
    expect(shallow.oneBlob).toBe(true)
    expect(shallow.moveChangesBlobNotItem).toBe(true)
    expect(shallow.serverSeesBlobSize).toBe(true)
    expect(folderBlob({ depth: 7 }).allowed).toBe(false)
  })

  it('gives a shared folder its own key', () => {
    expect(sharedFolder()).toEqual({ ownKey: true, encryptedWith: 'folderKey' })
  })
})

describe('shared tags', () => {
  it('encrypts a shared tag with the vault key and a private one with the personal key', () => {
    const shared = tagScope('shared')
    expect(shared.encryptedWith).toBe('vaultKey')
    expect(shared.visibleToMembers).toBe(true)
    const priv = tagScope('private')
    expect(priv.encryptedWith).toBe('personalKey')
    expect(priv.visibleToMembers).toBe(false)
    expect(priv.sameTextAllowedInBoth).toBe(true)
    expect(priv.toldWhichKind).toBe(true)
  })
})

describe('search by tag', () => {
  it('returns nothing while locked and counts after unlock', () => {
    expect(tagSearch({ locked: true, matches: 5 })).toEqual({
      results: 0,
      titlesOnly: true,
      logsTag: false,
      showsCount: false,
    })
    expect(tagSearch({ locked: false, matches: 5 })).toEqual({
      results: 5,
      titlesOnly: true,
      logsTag: false,
      showsCount: true,
    })
  })
})

describe('renaming and merging tags', () => {
  it('shows the item count, versions each item and retries a failure', () => {
    const rename = renameTag({ items: 12, failed: 1 })
    expect(rename.showsItemCount).toBe(12)
    expect(rename.perItemVersion).toBe(true)
    expect(rename.retriesFailedItems).toBe(true)
    expect(rename.keepsOldTextSomewhere).toBe(false)
  })

  it('keeps the older text unless another is chosen', () => {
    expect(mergeTags({ chosenText: null, olderText: 'work' }).text).toBe('work')
    expect(mergeTags({ chosenText: 'office', olderText: 'work' }).text).toBe('office')
  })
})

describe('auto tags', () => {
  it('never tags by content and cannot be enabled by a workspace', () => {
    expect(autoTags()).toEqual({
      modelReadsContent: false,
      manualOnly: true,
      templateMayAddFixedTag: true,
      workspaceCanEnableContentTagging: false,
    })
  })
})

describe('exporting with tags', () => {
  it('puts tags in plain text only after the confirm', () => {
    expect(exportWithTags({ encrypted: false, confirmed: false }).made).toBe(false)
    const plain = exportWithTags({ encrypted: false, confirmed: true })
    expect(plain.tagsInPlainText).toBe(true)
    const encrypted = exportWithTags({ encrypted: true, confirmed: false })
    expect(encrypted.made).toBe(true)
    expect(encrypted.tagsInsideCiphertext).toBe(true)
    expect(encrypted.tagsInPlainText).toBe(false)
  })
})

describe('what tags cannot promise', () => {
  it('states six limits', () => {
    expect(TAG_LIMITS).toHaveLength(6)
    expect(tagLimits()).toEqual([...TAG_LIMITS])
    expect(TAG_LIMITS).toContain('aTagCannotHideItsTopicFromASharedMember')
    expect(TAG_LIMITS).toContain('aTagCannotBePrivateInAPlainExport')
  })
})
