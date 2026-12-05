/**
 * The status store one page's session publishes into: a reader sees the last snapshot, a second
 * page's status never leaks into the first, and publishing the same thing twice does not notify.
 */
import { describe, expect, it, vi } from 'vitest'
import {
  pageStatusKey,
  publishCollabStatus,
  readCollabStatus,
  subscribeCollabStatus,
} from '../src/components/collab/collab-status-store'

describe('collab status store', () => {
  it('reads the inert snapshot before anything publishes', () => {
    const key = pageStatusKey('w9', 'p9')
    const snapshot = readCollabStatus(key)
    expect(snapshot.status).toBe('off')
    expect(snapshot.localOps).toEqual([])
    expect(snapshot.errorCode).toBeNull()
  })

  it('hands a subscriber the snapshot the session published', () => {
    const key = pageStatusKey('w1', 'p1')
    const listener = vi.fn()
    const stop = subscribeCollabStatus(key, listener)
    publishCollabStatus(key, { status: 'live', seq: 12 })
    expect(listener).toHaveBeenCalledTimes(1)
    expect(readCollabStatus(key).status).toBe('live')
    expect(readCollabStatus(key).seq).toBe(12)
    stop()
  })

  it('keeps one page separate from another', () => {
    const a = pageStatusKey('w1', 'p1')
    const b = pageStatusKey('w1', 'p2')
    publishCollabStatus(a, { status: 'failed', errorCode: 'page_forbidden' })
    expect(readCollabStatus(b).status).toBe('off')
    expect(readCollabStatus(b).errorCode).toBeNull()
  })

  it('does not notify when the published snapshot is unchanged', () => {
    const key = pageStatusKey('w2', 'p2')
    const listener = vi.fn()
    const stop = subscribeCollabStatus(key, listener)
    publishCollabStatus(key, { status: 'connecting' })
    publishCollabStatus(key, { status: 'connecting' })
    expect(listener).toHaveBeenCalledTimes(1)
    stop()
  })
})
