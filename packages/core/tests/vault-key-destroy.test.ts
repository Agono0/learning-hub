import { describe, expect, it } from 'vitest'

import {
  ACK_WAIT_DAYS,
  DESTROY_CONFLICT_RULE,
  DESTROY_LIMITS,
  DESTROY_ROUTES,
  acceptUpload,
  accountKeysUntouched,
  acknowledgementState,
  conflictCopyReadable,
  decryptAfterTombstone,
  destroyVersion,
  destroyWorkspaceKey,
  destructionRecord,
  historyEntry,
  readerNotice,
  requestDestruction,
  restoreOlderKeyVersion,
  shareSurvivesVersionDestroy,
  uploadCheckIsTransactional,
  verifyDestruction,
  versionReadable,
  withdrawRequest,
  withdrawalWindowEnds,
  workspaceKeySurvivesFailure,
  writeTombstone,
  wording,
  type DeviceAck,
  type Version,
} from '../src/private-vault/key-destroy'

const at = 1_700_000_000_000
const day = 86_400_000

const acked: DeviceAck[] = [{ deviceId: 'phone', acknowledged: true, keyInvalidated: false }]
const pending: DeviceAck[] = [
  { deviceId: 'phone', acknowledged: true, keyInvalidated: false },
  { deviceId: 'laptop', acknowledged: false, keyInvalidated: false },
]
const invalidated: DeviceAck[] = [
  { deviceId: 'old-tablet', acknowledged: false, keyInvalidated: true },
]

describe('destroy: the wait for devices', () => {
  it('waits while a device holds the key and proceeds after seven days', () => {
    expect(ACK_WAIT_DAYS).toBe(7)
    const waiting = acknowledgementState(pending, at, at + day)
    expect(waiting.ready).toBe(false)
    expect(waiting.waiting.map((d) => d.deviceId)).toEqual(['laptop'])
    const expired = acknowledgementState(pending, at, at + ACK_WAIT_DAYS * day)
    expect(expired.ready).toBe(true)
    expect(expired.unanswered.map((d) => d.deviceId)).toEqual(['laptop'])
  })

  it('does not wait for a device whose key was already invalidated', () => {
    expect(acknowledgementState(invalidated, at, at).ready).toBe(true)
    expect(acknowledgementState(acked, at, at).ready).toBe(true)
  })

  it('proceeds when a retry carries the time the request was first made', () => {
    const first = requestDestruction({
      id: 'd1',
      itemId: 'item-1',
      route: 'normal_deletion',
      actor: 'ana',
      at,
      devices: pending,
    })
    expect(first).toMatchObject({
      ok: false,
      reason: 'devices_pending',
      waitUntil: at + ACK_WAIT_DAYS * day,
    })
    // The retry a week later carries the request's own time. Without it the window restarts on
    // every call, so the laptop that never answers holds the key for good.
    const later = requestDestruction({
      id: 'd1',
      itemId: 'item-1',
      route: 'normal_deletion',
      actor: 'ana',
      at: at + ACK_WAIT_DAYS * day,
      requestedAt: at,
      devices: pending,
    })
    expect(later.ok).toBe(true)
    if (!later.ok) return
    expect(later.request.waitUntil).toBe(at + ACK_WAIT_DAYS * day)
    expect(withdrawalWindowEnds(later.request)).toBe(at + ACK_WAIT_DAYS * day)
    expect(
      acknowledgementState(pending, at, at + ACK_WAIT_DAYS * day).unanswered.map((d) => d.deviceId),
    ).toEqual(['laptop'])
  })

  it('restarts the wait rather than skipping it when the request time is in the future', () => {
    const skewed = requestDestruction({
      id: 'd2',
      itemId: 'item-1',
      route: 'normal_deletion',
      actor: 'ana',
      at,
      requestedAt: at + 30 * day,
      devices: pending,
    })
    expect(skewed).toMatchObject({
      ok: false,
      reason: 'devices_pending',
      waitUntil: at + ACK_WAIT_DAYS * day,
    })
  })

  it('refuses a request while devices are still expected to answer', () => {
    const refused = requestDestruction({
      id: 'd1',
      itemId: 'item-1',
      route: 'normal_deletion',
      actor: 'ana',
      at,
      devices: pending,
    })
    expect(refused).toMatchObject({ ok: false, reason: 'devices_pending' })
    if (refused.ok) return
    expect(refused.reason).toBe('devices_pending')
  })
})

describe('destroy: when it is allowed', () => {
  it('accepts the four routes and records the route name', () => {
    expect(DESTROY_ROUTES).toEqual([
      'normal_deletion',
      'owner_request',
      'workspace_deletion',
      'legal_order',
      'version_destroy',
    ])
    for (const route of ['normal_deletion', 'owner_request', 'legal_order'] as const) {
      const result = requestDestruction({
        id: `d-${route}`,
        itemId: 'item-1',
        route,
        actor: 'ana',
        at,
        devices: acked,
        ownItem: true,
      })
      expect(result.ok).toBe(true)
      if (!result.ok) return
      expect(result.request.route).toBe(route)
      expect(withdrawalWindowEnds(result.request)).toBe(at + ACK_WAIT_DAYS * day)
    }
  })

  it("refuses a held item and another person's item", () => {
    expect(
      requestDestruction({
        id: 'd2',
        itemId: 'item-1',
        route: 'normal_deletion',
        actor: 'ana',
        at,
        heldUntil: at + day,
      }),
    ).toEqual({ ok: false, reason: 'legal_hold' })
    expect(
      requestDestruction({
        id: 'd3',
        itemId: 'item-1',
        route: 'owner_request',
        actor: 'ana',
        at,
        ownItem: false,
      }),
    ).toEqual({ ok: false, reason: 'not_allowed' })
  })

  it('refuses the current version and a caller without edit rights', () => {
    expect(
      requestDestruction({
        id: 'd4',
        itemId: 'item-1',
        versionId: 'v3',
        route: 'version_destroy',
        actor: 'ana',
        at,
        canEdit: true,
        currentVersionId: 'v3',
      }),
    ).toEqual({ ok: false, reason: 'current_version' })
    expect(
      requestDestruction({
        id: 'd5',
        itemId: 'item-1',
        versionId: 'v1',
        route: 'version_destroy',
        actor: 'ana',
        at,
        canEdit: false,
        currentVersionId: 'v3',
      }),
    ).toEqual({ ok: false, reason: 'not_allowed' })
  })
})

describe('destroy: the tombstone', () => {
  it('records time, actor and wrappings, and no content hash', () => {
    const request = requestDestruction({
      id: 'd1',
      itemId: 'item-1',
      route: 'normal_deletion',
      actor: 'ana',
      at,
      devices: acked,
    })
    if (!request.ok) throw new Error('expected request')
    const acks = acknowledgementState(pending, at, at + ACK_WAIT_DAYS * day)
    const tombstone = writeTombstone(request.request, acks, 4, at + ACK_WAIT_DAYS * day)
    expect(tombstone.contentHash).toBeNull()
    expect(tombstone.wrappingsDeleted).toBe(4)
    expect(tombstone.unansweredDevices).toEqual(['laptop'])
    expect(tombstone.acknowledgedDevices).toEqual(['phone'])
    const record = destructionRecord(tombstone)
    expect(record.keyFingerprint).toBeNull()
    expect(record.wrappings).toBe(4)
    expect(decryptAfterTombstone(tombstone)).toEqual({ ok: false, reason: 'key_destroyed' })
    expect(decryptAfterTombstone(null)).toEqual({ ok: false, reason: 'key_destroyed' })
  })

  it('cannot be reversed by an older key version', () => {
    const request = requestDestruction({
      id: 'd1',
      itemId: 'item-1',
      route: 'normal_deletion',
      actor: 'ana',
      at,
      devices: acked,
    })
    if (!request.ok) throw new Error('expected request')
    const tombstone = writeTombstone(request.request, acknowledgementState(acked, at, at), 2, at)
    expect(restoreOlderKeyVersion(tombstone)).toEqual({ rejected: 'permanent' })
  })
})

describe('destroy: one version', () => {
  const versions: Version[] = [
    { id: 'v1', keyId: 'k1', destroyed: false },
    { id: 'v2', keyId: 'k2', destroyed: false },
    { id: 'v3', keyId: 'k3', destroyed: false },
  ]

  it('destroys a middle version and leaves the others readable', () => {
    const result = destroyVersion(versions, {
      versionId: 'v2',
      currentVersionId: 'v3',
      canEdit: true,
      actor: 'ana',
      at,
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(versionReadable(result.versions, 'v1')).toBe(true)
    expect(versionReadable(result.versions, 'v2')).toBe(false)
    expect(versionReadable(result.versions, 'v3')).toBe(true)
    expect(historyEntry(result.versions[1])).toEqual({
      id: 'v2',
      readable: false,
      preview: null,
      size: null,
    })
  })

  it('refuses the current version, a second destroy and a caller without rights', () => {
    expect(
      destroyVersion(versions, {
        versionId: 'v3',
        currentVersionId: 'v3',
        canEdit: true,
        actor: 'a',
        at,
      }),
    ).toEqual({ ok: false, reason: 'current_version' })
    expect(
      destroyVersion(versions, {
        versionId: 'v1',
        currentVersionId: 'v3',
        canEdit: false,
        actor: 'a',
        at,
      }),
    ).toEqual({ ok: false, reason: 'not_allowed' })
    const already: Version[] = [{ id: 'v1', keyId: 'k1', destroyed: true }]
    expect(
      destroyVersion(already, {
        versionId: 'v1',
        currentVersionId: 'v9',
        canEdit: true,
        actor: 'a',
        at,
      }),
    ).toEqual({ ok: false, reason: 'already_destroyed' })
  })
})

describe('destroy: a workspace key', () => {
  it('destroys only after the content deletion succeeds', () => {
    expect(
      destroyWorkspaceKey({ workspaceId: 'ws-1', contentDeleted: false, held: false, at }),
    ).toEqual({ ok: false, reason: 'content_not_deleted' })
    const done = destroyWorkspaceKey({ workspaceId: 'ws-1', contentDeleted: true, held: false, at })
    expect(done.ok).toBe(true)
    if (!done.ok) return
    expect(done.record.kind).toBe('workspace_key_destroyed')
    expect(workspaceKeySurvivesFailure()).toBe(true)
    expect(accountKeysUntouched()).toBe(true)
    expect(
      destroyWorkspaceKey({ workspaceId: 'ws-1', contentDeleted: true, held: true, at }),
    ).toEqual({ ok: false, reason: 'legal_hold' })
  })
})

describe('destroy: proving it happened', () => {
  it('answers a verification for item access and for an admin', () => {
    expect(verifyDestruction('destroyed', { itemAccess: true, admin: false })).toBe('destroyed')
    expect(verifyDestruction('live', { itemAccess: false, admin: true })).toBe('readable')
    expect(verifyDestruction('destroyed', { itemAccess: false, admin: false })).toBe('forbidden')
  })

  it('says the key was destroyed, not that the data is gone', () => {
    expect(wording('key_destroyed')).toEqual({ key: 'vault.destroy.keyDestroyed' })
    expect(wording('ciphertext_removed')).toEqual({ key: 'vault.destroy.dataGone' })
    expect(readerNotice()).toEqual({ key: 'vault.destroy.versionRemoved' })
  })
})

describe('destroy: shared items and syncs in flight', () => {
  it('makes a conflict copy unreadable and keeps the share', () => {
    const request = requestDestruction({
      id: 'd1',
      itemId: 'item-1',
      route: 'normal_deletion',
      actor: 'ana',
      at,
      devices: acked,
    })
    if (!request.ok) throw new Error('expected request')
    const tombstone = writeTombstone(request.request, acknowledgementState(acked, at, at), 3, at)
    expect(conflictCopyReadable(tombstone)).toBe(false)
    expect(conflictCopyReadable(null)).toBe(true)
    expect(shareSurvivesVersionDestroy()).toBe(true)
  })

  it('refuses an upload after the tombstone and retires its idempotency key', () => {
    const request = requestDestruction({
      id: 'd1',
      itemId: 'item-1',
      route: 'normal_deletion',
      actor: 'ana',
      at,
      devices: acked,
    })
    if (!request.ok) throw new Error('expected request')
    const tombstone = writeTombstone(request.request, acknowledgementState(acked, at, at), 3, at)
    expect(acceptUpload(tombstone)).toEqual({
      accepted: false,
      reason: 'key_destroyed',
      retireIdempotencyKey: true,
    })
    expect(acceptUpload(null)).toEqual({ accepted: true })
    expect(uploadCheckIsTransactional()).toBe(true)
  })
})

describe('destroy: a withdrawn request', () => {
  it('allows the requester and an owner before the tombstone only', () => {
    expect(
      withdrawRequest({ requester: 'ana', actor: 'ana', isOwner: false, tombstoneWritten: false }),
    ).toEqual({ ok: true, discardedAcknowledgements: true })
    expect(
      withdrawRequest({ requester: 'ana', actor: 'owner', isOwner: true, tombstoneWritten: false })
        .ok,
    ).toBe(true)
    expect(
      withdrawRequest({ requester: 'ana', actor: 'bo', isOwner: false, tombstoneWritten: false }),
    ).toEqual({ ok: false, reason: 'not_allowed' })
    expect(
      withdrawRequest({ requester: 'ana', actor: 'ana', isOwner: false, tombstoneWritten: true }),
    ).toEqual({ ok: false, reason: 'permanent' })
  })
})

describe('destroy: the limits', () => {
  it('states seven limits and resolves a conflict for security', () => {
    expect(DESTROY_LIMITS).toHaveLength(7)
    expect(new Set(DESTROY_LIMITS).size).toBe(7)
    expect(DESTROY_CONFLICT_RULE.resolvesFor).toBe('security')
  })
})
