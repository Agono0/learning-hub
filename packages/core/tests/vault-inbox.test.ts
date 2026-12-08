import { describe, expect, it } from 'vitest'

import {
  INBOX_AUDIT_KINDS,
  INBOX_AUDIT_READERS,
  INBOX_CONFLICT_RULE,
  INBOX_ENVELOPE_FIELDS,
  INBOX_LIMITS,
  INBOX_ROTATION_DAYS,
  READS_RECORDED,
  SERVER_SCAN_AVAILABLE,
  SERVER_SEARCH_ENDPOINTS,
  SUBJECT_IN_ENVELOPE,
  addMember,
  addToThread,
  attachmentKeyId,
  auditRow,
  canDecrypt,
  canDecryptAttachment,
  choosePlainReply,
  deletionRecord,
  deviceScan,
  forward,
  hasWrap,
  indexedThreadIds,
  inboxKeyId,
  initialInbox,
  outsideMessage,
  perMessageRetentionSupported,
  planRetention,
  rebuildEstimate,
  removeMember,
  replyDecision,
  restrictionState,
  requestReadReport,
  restrictThread,
  rotateForLostDevice,
  searchHit,
  setRetention,
  threadView,
  type InboxMessage,
  type InboxState,
} from '../src/private-vault/inbox'

const at = 1_700_000_000_000

function inbox(): InboxState {
  return initialInbox(
    'inbox-1',
    [
      { id: 'ana', deviceId: 'dev-a' },
      { id: 'bo', deviceId: 'dev-b' },
      { id: 'cy', deviceId: 'dev-c' },
    ],
    at,
  )
}

const message: InboxMessage = {
  id: 'msg-1',
  threadId: 'th-1',
  keyId: 'inbox:inbox-1:e1',
  sender: 'outside@example.com',
  sentAt: at,
  sizeBand: 'under_100kb',
  recipients: ['ana', 'bo'],
  heldUntil: null,
}

describe('inbox: membership and the inbox key', () => {
  it('keeps one inbox key per inbox and epoch', () => {
    const state = inbox()
    expect(inboxKeyId(state)).toBe('inbox:inbox-1:e1')
    expect(inboxKeyId(state, 2)).toBe('inbox:inbox-1:e2')
    expect(INBOX_ROTATION_DAYS).toBe(90)
  })

  it('refuses a non member even with the message id', () => {
    const state = inbox()
    expect(canDecrypt(state, 'stranger', message.threadId)).toBe(false)
    expect(canDecrypt(state, 'ana', message.threadId)).toBe(true)
  })

  it('tells a new member they read the whole history', () => {
    const state = inbox()
    const result = addMember(state, { id: 'dee', deviceId: 'dev-d' })
    expect(result.statement).toEqual({ key: 'vault.inbox.memberReadsHistory' })
    expect(canDecrypt(result.state, 'dee', message.threadId)).toBe(true)
    expect(canDecrypt(result.state, 'dee', 'th-old')).toBe(true)
  })

  it('refuses a thread it holds no entry for when the state does not say the set is complete', () => {
    const state = inbox()
    // The marker is what separates "no restriction exists" from "the restriction did not arrive".
    // Without it, a missing entry is missing information, and the answer is no (#7995).
    const partial: InboxState = { ...state, restrictionsComplete: undefined }
    expect(canDecrypt(partial, 'ana', 'th-old')).toBe(false)
    expect(restrictionState(partial, 'th-old')).toBe('unknown')

    // The same state, saying it holds the whole set, is the ordinary case: nobody restricted it.
    expect(canDecrypt(state, 'ana', 'th-old')).toBe(true)
    expect(restrictionState(state, 'th-old')).toBe('open')
  })

  it('drops a departing member and says what that does not reach', () => {
    const state = inbox()
    const result = removeMember(state, 'bo')
    expect(result.statement).toEqual({ key: 'vault.inbox.memberRemovedDevice' })
    expect(canDecrypt(result.state, 'bo', message.threadId)).toBe(false)
    expect(hasWrap(result.state, 'bo')).toBe(false)
  })
})

describe('inbox: restricted threads', () => {
  it('lets only the owner or the thread starter restrict', () => {
    const state = inbox()
    expect(
      restrictThread(state, {
        threadId: 'th-1',
        actor: 'cy',
        isOwner: false,
        startedThread: false,
        members: ['ana'],
        at,
      }),
    ).toEqual({ ok: false, error: 'not_allowed' })
    expect(
      restrictThread(state, {
        threadId: 'th-1',
        actor: 'bo',
        isOwner: false,
        startedThread: true,
        members: ['ana'],
        at,
      }).ok,
    ).toBe(true)
  })

  it('refuses a restriction naming a non member or nobody', () => {
    const state = inbox()
    expect(
      restrictThread(state, {
        threadId: 'th-1',
        actor: 'ana',
        isOwner: true,
        startedThread: false,
        members: ['stranger'],
        at,
      }),
    ).toEqual({ ok: false, error: 'not_member' })
    expect(
      restrictThread(state, {
        threadId: 'th-1',
        actor: 'ana',
        isOwner: true,
        startedThread: false,
        members: [],
        at,
      }),
    ).toEqual({ ok: false, error: 'no_members' })
  })

  it('shows the subject and not the body to a member without the thread key', () => {
    const state = inbox()
    const restricted = restrictThread(state, {
      threadId: 'th-1',
      actor: 'ana',
      isOwner: true,
      startedThread: false,
      members: ['ana'],
      at,
    })
    if (!restricted.ok) throw new Error('expected restriction')
    const hidden = threadView(restricted.state, 'bo', 'th-1', 'Payroll')
    expect(hidden.subject).toBe('Payroll')
    expect(hidden.body).toBe('unavailable')
    if (hidden.body === 'unavailable') {
      expect(hidden.line).toEqual({ key: 'vault.inbox.bodyUnavailable' })
    }
    expect(threadView(restricted.state, 'ana', 'th-1', 'Payroll').body).toBe('available')
    expect(canDecrypt(restricted.state, 'bo', 'th-1')).toBe(false)
  })

  it('wraps a thread key for a member added later', () => {
    const state = inbox()
    const restricted = restrictThread(state, {
      threadId: 'th-1',
      actor: 'ana',
      isOwner: true,
      startedThread: false,
      members: ['ana'],
      at,
    })
    if (!restricted.ok) throw new Error('expected restriction')
    const added = addToThread(restricted.state, 'th-1', 'bo')
    expect(added.ok).toBe(true)
    expect(canDecrypt(added.state, 'bo', 'th-1')).toBe(true)
    expect(addToThread(restricted.state, 'th-1', 'stranger').ok).toBe(false)
    expect(addToThread(restricted.state, 'missing', 'bo').ok).toBe(false)
  })

  it('keeps the two rotations independent', () => {
    const state = inbox()
    const restricted = restrictThread(state, {
      threadId: 'th-1',
      actor: 'ana',
      isOwner: true,
      startedThread: false,
      members: ['ana', 'bo'],
      at,
    })
    if (!restricted.ok) throw new Error('expected restriction')
    const threadKey = restricted.state.restrictedThreads['th-1'].keyId
    const rotated = rotateForLostDevice(restricted.state, 'cy', at + 1000)
    expect(rotated.state.keyEpoch).toBe(2)
    expect(rotated.state.restrictedThreads['th-1'].keyId).toBe(threadKey)
  })
})

describe('inbox: attachments', () => {
  it('derives the attachment key from the message key', () => {
    const key = attachmentKeyId('msgkey-1', 'att-9')
    expect(canDecryptAttachment(key, 'msgkey-1', 'att-9')).toBe(true)
    expect(canDecryptAttachment(key, 'msgkey-2', 'att-9')).toBe(false)
  })

  it('scans on the device and refuses a dangerous file once', () => {
    expect(SERVER_SCAN_AVAILABLE).toBe(false)
    expect(deviceScan('clean')).toEqual({ open: true, line: null })
    expect(deviceScan('dangerous')).toEqual({
      open: false,
      line: { key: 'vault.inbox.attachmentRefused' },
    })
    expect(deviceScan('unknown').open).toBe(true)
  })
})

describe('inbox: outside senders and replies', () => {
  it('marks an outside message and shows the raw address', () => {
    const outside = outsideMessage('someone@example.com', 'Accounts Team')
    expect(outside.outside).toBe(true)
    expect(outside.address).toBe('someone@example.com')
    expect(outside.headerName).toEqual({ label: 'unverified', text: 'Accounts Team' })
    expect(outside.keyRelationship).toBe(false)
    expect(outsideMessage('a@b.c').headerName).toBeNull()
  })

  it('refuses a secret reply without a key relationship and offers plain with a warning', () => {
    expect(replyDecision(true)).toEqual({ mode: 'encrypted' })
    const refused = replyDecision(false)
    expect(refused.mode).toBe('refused')
    if (refused.mode === 'refused') {
      expect(refused.offer).toBe('plain_with_warning')
      expect(refused.line).toEqual({ key: 'vault.inbox.plainReplyWarning' })
    }
    expect(choosePlainReply().recorded).toBe(true)
  })
})

describe('inbox: forwarding', () => {
  it('makes a new message and leaves the original recipients alone', () => {
    const before = [...message.recipients]
    const result = forward(message, {
      id: 'msg-2',
      recipient: 'dee',
      keyId: 'inbox:inbox-1:e1',
      at: at + 5000,
      hasKeyRelationship: true,
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.message.id).toBe('msg-2')
    expect(result.message.recipients).toEqual(['dee'])
    expect(result.message.threadId).not.toBe(message.threadId)
    expect(result.provenance).toEqual({
      forwarded: true,
      originalSender: 'outside@example.com',
      originalSentAt: at,
    })
    expect(message.recipients).toEqual(before)
  })

  it('refuses a forward without a key relationship', () => {
    const result = forward(message, {
      id: 'msg-3',
      recipient: 'someone@example.com',
      keyId: 'inbox:inbox-1:e1',
      at: at + 5000,
      hasKeyRelationship: false,
    })
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.refusal.mode).toBe('refused')
  })
})

describe('inbox: search', () => {
  it('indexes only what the device can read and has no server endpoint', () => {
    const state = inbox()
    const restricted = restrictThread(state, {
      threadId: 'th-secret',
      actor: 'ana',
      isOwner: true,
      startedThread: false,
      members: ['ana'],
      at,
    })
    if (!restricted.ok) throw new Error('expected restriction')
    const indexed = indexedThreadIds(restricted.state, 'bo', ['th-1', 'th-secret'])
    expect(indexed).toEqual(['th-1'])
    expect(SERVER_SEARCH_ENDPOINTS).toHaveLength(0)
  })

  it('returns the subject and no snippet for a restricted thread', () => {
    const state = inbox()
    const restricted = restrictThread(state, {
      threadId: 'th-secret',
      actor: 'ana',
      isOwner: true,
      startedThread: false,
      members: ['ana'],
      at,
    })
    if (!restricted.ok) throw new Error('expected restriction')
    expect(searchHit(restricted.state, 'bo', 'th-secret', 'Payroll', 'raise approved')).toEqual({
      threadId: 'th-secret',
      subject: 'Payroll',
      snippet: null,
    })
    expect(
      searchHit(restricted.state, 'ana', 'th-secret', 'Payroll', 'raise approved').snippet,
    ).toBe('raise approved')
  })

  it('states a rebuild time for a new device', () => {
    expect(rebuildEstimate(1000)).toBe(8000)
    expect(rebuildEstimate(500)).toBe(4000)
    expect(rebuildEstimate(0)).toBe(0)
  })
})

describe('inbox: retention', () => {
  it('deletes past the period, keeps a held message and its key', () => {
    const state = setRetention(inbox(), 30)
    const old: InboxMessage = {
      ...message,
      id: 'old',
      keyId: 'k-old',
      sentAt: at - 31 * 86_400_000,
    }
    const held: InboxMessage = {
      ...message,
      id: 'held',
      keyId: 'k-held',
      sentAt: at - 60 * 86_400_000,
      heldUntil: at + 86_400_000,
    }
    const fresh: InboxMessage = { ...message, id: 'fresh', keyId: 'k-fresh', sentAt: at }
    const plan = planRetention(state, [old, held, fresh], at)
    expect(plan.deleteIds).toEqual(['old'])
    expect(plan.keepIds).toEqual(['held', 'fresh'])
    expect(plan.heldIds).toEqual(['held'])
    expect(plan.destroyKeyIds).toEqual(['k-old'])
  })

  it('keeps a key while any message under it remains', () => {
    const state = setRetention(inbox(), 30)
    const old: InboxMessage = {
      ...message,
      id: 'old',
      keyId: 'k-shared',
      sentAt: at - 40 * 86_400_000,
    }
    const fresh: InboxMessage = { ...message, id: 'fresh', keyId: 'k-shared', sentAt: at }
    expect(planRetention(state, [old, fresh], at).destroyKeyIds).toEqual([])
  })

  it('sets retention per inbox only and records a deletion with a band and no subject', () => {
    expect(perMessageRetentionSupported()).toBe(false)
    const record = deletionRecord(message)
    expect(record).toEqual({ messageId: 'msg-1', sizeBand: 'under_100kb', at })
    expect(Object.keys(record)).not.toContain('subject')
  })
})

describe('inbox: a lost device', () => {
  it('rotates the key without changing membership', () => {
    const state = inbox()
    const rotated = rotateForLostDevice(state, 'cy', at + 10_000)
    expect(rotated.state.keyEpoch).toBe(2)
    expect(rotated.state.members.map((m) => m.id)).toEqual(['ana', 'bo', 'cy'])
    expect(rotated.record).toEqual({
      inboxId: 'inbox-1',
      reason: 'device_lost',
      at: at + 10_000,
      epoch: 2,
    })
    expect(rotated.notices).toEqual([{ key: 'vault.inbox.rotatedAfterLostDevice' }])
    expect(inboxKeyId(rotated.state)).toBe('inbox:inbox-1:e2')
  })
})

describe('inbox: the audit', () => {
  it('records five kinds of change and no read', () => {
    expect(INBOX_AUDIT_KINDS).toEqual([
      'member_added',
      'member_removed',
      'restriction_set',
      'key_rotated',
      'retention_changed',
    ])
    expect(READS_RECORDED).toBe(false)
    expect(INBOX_AUDIT_READERS).toEqual(['inbox_owner', 'workspace_admin'])
  })

  it('carries no subject in any row', () => {
    for (const kind of INBOX_AUDIT_KINDS) {
      const row = auditRow(kind, 'inbox-1', 'ana', at)
      expect(Object.keys(row).sort()).toEqual(['actor', 'at', 'inboxId', 'kind'])
    }
  })

  it('needs a reason and a thirty day window for a read report', () => {
    expect(requestReadReport('ana', 30, '')).toEqual({ ok: false, error: 'reason_required' })
    expect(requestReadReport('ana', 31, 'audit')).toEqual({ ok: false, error: 'window_too_long' })
    const ok = requestReadReport('ana', 30, 'audit')
    expect(ok.ok).toBe(true)
    if (!ok.ok) return
    expect(ok.audited).toBe(true)
    expect(ok.request.params).toEqual({ member: 'ana', days: 30 })
  })
})

describe('inbox: the limits', () => {
  it('states seven limits and resolves a conflict for security', () => {
    expect(INBOX_ENVELOPE_FIELDS).toEqual(['sender', 'recipient', 'sentAt', 'sizeBand', 'threadId'])
    expect(SUBJECT_IN_ENVELOPE).toBe(true)
    expect(INBOX_LIMITS).toHaveLength(7)
    expect(new Set(INBOX_LIMITS).size).toBe(7)
    expect(INBOX_CONFLICT_RULE.resolvesFor).toBe('security')
  })
})
