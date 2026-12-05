/** Offline editing queue (DSG-402). */
import { describe, expect, it } from 'vitest'
import {
  OFFLINE_CACHE_LAYOUTS,
  cachedWidgetData,
  enqueue,
  offlineCapability,
  queuedDelete,
  saveState,
  sendOrder,
  sendQueue,
  undoQueuedDelete,
} from '../src/designer/offline-queue'

const base = { deviceId: 'dev-1', kind: 'layout-save' as const, targetId: 'layout-1', payload: {} }

describe('queue', () => {
  it('numbers entries monotonically per device and sends in order', () => {
    let queue = enqueue([], { ...base, id: 'e1', createdAt: 10 })
    queue = enqueue(queue, { ...base, id: 'e2', createdAt: 20 })
    queue = enqueue(queue, { ...base, id: 'e3', deviceId: 'dev-2', createdAt: 15 })
    expect(queue.map((e) => e.seq)).toEqual([1, 2, 1])
    expect(sendOrder(queue).map((e) => e.id)).toEqual(['e1', 'e3', 'e2'])
    expect(OFFLINE_CACHE_LAYOUTS).toBe(20)
  })

  it('stops at the first rejection and keeps later entries pending', () => {
    const queue = ['e1', 'e2', 'e3'].reduce<ReturnType<typeof enqueue>>(
      (acc, id, index) => enqueue(acc, { ...base, id, createdAt: index }),
      [],
    )
    const result = sendQueue(queue, (entry) => (entry.id === 'e2' ? 'rejected' : 'ok'))
    expect(result.accepted.map((e) => e.id)).toEqual(['e1'])
    expect(result.rejected?.id).toBe('e2')
    expect(result.pending.map((e) => e.id)).toEqual(['e2', 'e3'])
  })

  it('sends everything when nothing is rejected', () => {
    const queue = enqueue([], { ...base, id: 'e1' })
    expect(sendQueue(queue, () => 'ok')).toMatchObject({ rejected: null, pending: [] })
  })
})

describe('saved state', () => {
  it('never says saved while an edit is only queued', () => {
    expect(saveState({ online: false, pending: 2, sending: false, failed: false })).toBe(
      'saved-on-device',
    )
    expect(saveState({ online: true, pending: 0, sending: false, failed: false })).toBe('saved')
    expect(saveState({ online: true, pending: 1, sending: true, failed: false })).toBe('saving')
    expect(saveState({ online: true, pending: 0, sending: false, failed: true })).toBe('failed')
  })

  it('marks cached widget data with its snapshot time', () => {
    expect(cachedWidgetData(false, 1234)).toEqual({ fromCache: true, snapshotAt: 1234 })
    expect(cachedWidgetData(true, 1234)).toEqual({ fromCache: false, snapshotAt: 1234 })
    expect(cachedWidgetData(false, null)).toEqual({ fromCache: false, snapshotAt: null })
  })
})

describe('queued deletes and offline capability', () => {
  it('hides a deleted layout immediately and stays reversible until sync', () => {
    const queue = enqueue([], { ...base, id: 'd1', kind: 'layout-delete', createdAt: 1 })
    expect(queuedDelete(queue, 'layout-1')).toEqual({ hidden: true, reversible: true })
    expect(undoQueuedDelete(queue, 'layout-1')).toHaveLength(0)
    expect(queuedDelete([], 'layout-1')).toEqual({ hidden: false, reversible: false })
  })

  it('disables install and network widgets offline with a reason', () => {
    expect(offlineCapability(false)).toEqual({
      marketplaceInstall: false,
      networkWidgets: false,
      reasonKey: 'offline.unavailable',
    })
    expect(offlineCapability(true).marketplaceInstall).toBe(true)
  })
})
