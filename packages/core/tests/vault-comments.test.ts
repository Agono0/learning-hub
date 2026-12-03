import { describe, expect, it } from 'vitest'

import {
  COMMENT_ATTACHMENT_CAP_BYTES,
  COMMENT_EARLIER_TEXT_DAYS,
  COMMENT_LIMITS,
  canComment,
  canMuteComments,
  commentAttachment,
  commentDigest,
  commentEnvelope,
  commentLimits,
  commentNotice,
  commentRotation,
  deleteComment,
  editComment,
  mention,
  reaction,
  removedMemberAfterRotation,
  removedMemberReactionsLeave,
} from '../src/private-vault/comments'

const MIB = 1024 * 1024

describe('a comment uses the item key', () => {
  it('puts the text and the time inside with its own nonce and a signature', () => {
    const envelope = commentEnvelope()
    expect(envelope.encryptedWith).toBe('itemKey')
    expect(envelope.ownNonce).toBe(true)
    expect(envelope.signedByAuthor).toBe(true)
    expect(envelope.textAndTimeInside).toBe(true)
    expect(envelope.serverSees).toEqual({ count: true, sizes: true, text: false })
  })

  it('refuses a comment from someone holding only ciphertext', () => {
    expect(canComment({ holdsItemKey: true }).allowed).toBe(true)
    expect(canComment({ holdsItemKey: false })).toEqual({
      allowed: false,
      ciphertextOnlyRefused: true,
    })
  })

  it('stops a removed member from opening new comments after a rotation', () => {
    expect(removedMemberAfterRotation()).toEqual({
      opensNewComments: false,
      keepsWhatTheyRead: true,
    })
  })
})

describe('notifications about a comment', () => {
  it('carries a fixed line and no author, item name or body', () => {
    const notice = commentNotice()
    expect(notice.fields).toEqual([])
    expect(notice.opensTo).toBe('locked')
    expect(notice.holdsText).toBe(false)
    expect(notice.holdsAuthor).toBe(false)
    expect(notice.holdsItemName).toBe(false)
    expect(notice.line.key).toBe('vault.comment.notice')
  })

  it('digests counts and lets a person mute', () => {
    expect(commentDigest()).toEqual({ countsOnly: true, holdsText: false })
    expect(canMuteComments()).toEqual({ perItem: true, perPerson: true })
  })
})

describe('mentions', () => {
  it('keeps the member id inside and routes by a hash', () => {
    const delivered = mention({ canReadItem: true, memberRemoved: false })
    expect(delivered).toEqual({
      memberIdInside: true,
      routedBy: 'hashOfMemberId',
      serverReadsName: false,
      delivered: true,
      dropped: false,
    })
  })

  it('drops a mention for someone who cannot read the item or was removed', () => {
    expect(mention({ canReadItem: false, memberRemoved: false }).dropped).toBe(true)
    expect(mention({ canReadItem: true, memberRemoved: true }).dropped).toBe(true)
  })
})

describe('editing and deleting a comment', () => {
  it('keeps the earlier text as a version for the owner for thirty days', () => {
    expect(COMMENT_EARLIER_TEXT_DAYS).toBe(30)
    const edit = editComment()
    expect(edit.replacesCiphertext).toBe(true)
    expect(edit.earlierTextIsVersion).toBe(true)
    expect(edit.ownerReadsEarlierForDays).toBe(30)
    expect(edit.readersSeeEditedMark).toBe(true)
  })

  it('makes a deleted comment unreadable after the period', () => {
    expect(deleteComment({ ageDays: 10 })).toEqual({ unreadable: false, ownerReadsEarlier: true })
    expect(deleteComment({ ageDays: 31 })).toEqual({ unreadable: true, ownerReadsEarlier: false })
  })
})

describe('reactions and attachments', () => {
  it('stores a reaction as a small record the server only counts', () => {
    expect(reaction()).toEqual({
      smallEncryptedRecord: true,
      serverSeesCountOnly: true,
      serverSeesSymbol: false,
      namesSettingFollowsItem: true,
    })
    expect(removedMemberReactionsLeave().leavesDisplay).toBe(true)
  })

  it('caps a comment attachment at twenty five mebibytes with the name inside', () => {
    expect(COMMENT_ATTACHMENT_CAP_BYTES).toBe(25 * MIB)
    const small = commentAttachment({ bytes: 2 * MIB })
    expect(small.allowed).toBe(true)
    expect(small.ownNonce).toBe(true)
    expect(small.fileNameInside).toBe(true)
    expect(small.sizeVisible).toBe(true)
    expect(small.removalDeletesBlob).toBe(true)
    expect(commentAttachment({ bytes: 25 * MIB + 1 }).allowed).toBe(false)
  })
})

describe('comments after a key rotation', () => {
  it('re-encrypts in the background without losing a comment', () => {
    const running = commentRotation({ count: 10, reencrypted: 4 })
    expect(running.runsInBackground).toBe(true)
    expect(running.countUnchanged).toBe(true)
    expect(running.oldKeyReadableUntilDone).toBe(true)
    expect(running.pending).toBe(6)
    expect(running.lost).toBe(0)
    const done = commentRotation({ count: 10, reencrypted: 10 })
    expect(done.oldKeyReadableUntilDone).toBe(false)
  })
})

describe('what comments cannot promise', () => {
  it('states six limits including the search trade off', () => {
    expect(COMMENT_LIMITS).toHaveLength(6)
    expect(commentLimits()).toEqual([...COMMENT_LIMITS])
    expect(COMMENT_LIMITS).toContain('aCommentCannotBeBothSearchableAndPrivate')
    expect(COMMENT_LIMITS).toContain('aCommentCannotStopAScreenshot')
  })
})
