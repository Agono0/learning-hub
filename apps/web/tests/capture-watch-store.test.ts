/**
 * The device store a watch keeps (`apps/web/src/lib/watch-store.ts`): the state that survives a visit,
 * and the transitions that keep the module's rules about pausing, failing and removing (spec 17.12,
 * WFD-001 to WFD-006).
 *
 * The rules themselves are `@learning-hub/core/watch`; what is checked here is that this store asks
 * the module rather than deciding anything itself, and that a broken stored value reads as no watch
 * instead of as a half-understood one.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  WATCH_RECORD_CAP,
  WATCH_STORAGE_KEY,
  clearStoredWatch,
  markScanFailed,
  markScanRead,
  pauseStoredWatch,
  readStoredWatch,
  recordImports,
  removeStoredWatch,
  resumeStoredWatch,
  startWatch,
  writeStoredWatch,
} from '../src/lib/watch-store'

const NOW = 1_780_000_000_000

function store() {
  const memory = new Map<string, string>()
  return {
    memory,
    localStorage: {
      getItem: (key: string) => memory.get(key) ?? null,
      setItem: (key: string, value: string) => {
        memory.set(key, value)
      },
      removeItem: (key: string) => {
        memory.delete(key)
      },
    },
  }
}

beforeEach(() => {
  vi.stubGlobal('window', { localStorage: store().localStorage })
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('the watch store', () => {
  it('starts a watch off, so pointing at a folder is not a decision to import it', () => {
    const started = startWatch({ id: 'watch-1', pathLabel: 'Course notes', now: NOW })
    expect(started.watch.enabled).toBe(false)
    expect(started.watch.pathLabel).toBe('Course notes')
    expect(started.records).toEqual([])
  })

  it('pauses without losing the folder or the records', () => {
    const started = startWatch({ id: 'watch-1', pathLabel: 'Course notes', now: NOW })
    const withRecords = recordImports(
      started,
      [{ watchId: 'watch-1', path: 'Course notes/a.md', hash: 'h1', documentId: 'doc-1', importedAt: NOW }],
      NOW,
    )
    const paused = pauseStoredWatch(withRecords)
    expect(paused.health.state).toBe('paused')
    expect(paused.watch.enabled).toBe(false)
    expect(paused.records).toHaveLength(1)
    expect(paused.watch.pathLabel).toBe('Course notes')
  })

  it('resumes a paused watch without touching what it already imported', () => {
    const started = startWatch({ id: 'watch-1', pathLabel: 'Course notes', now: NOW })
    const paused = pauseStoredWatch(started)
    const resumed = resumeStoredWatch(paused, NOW + 1000)
    expect(resumed.health.state).toBe('active')
    expect(resumed.watch.enabled).toBe(true)
    expect(resumed.watch.lastScanAt).toBe(NOW + 1000)
  })

  it('a successful scan clears the failure and does not revive a paused watch', () => {
    const started = startWatch({ id: 'watch-1', pathLabel: 'Course notes', now: NOW })
    const failed = markScanFailed(started, 'permission_revoked', NOW)
    expect(failed.state.health.state).toBe('failing')
    expect(failed.state.health.lastErrorKind).toBe('permission_revoked')
    // One notification per failure run, which is the module's rule 4.
    expect(failed.notify).toBe(true)
    expect(markScanFailed(failed.state, 'permission_revoked', NOW + 1000).notify).toBe(false)

    const read = markScanRead(failed.state, NOW + 2000)
    expect(read.health.state).toBe('active')
    expect(read.health.failureCount).toBe(0)

    const paused = markScanRead(pauseStoredWatch(started), NOW + 3000)
    expect(paused.health.state).toBe('paused')
  })

  it('backs the retries off, then to one an hour, and stops after seven days', () => {
    const started = startWatch({ id: 'watch-1', pathLabel: 'Course notes', now: NOW })
    const first = markScanFailed(started, 'drive_unmounted', NOW)
    expect(first.nextRetryAt).toBe(NOW + 5 * 60 * 1000)
    const second = markScanFailed(first.state, 'drive_unmounted', NOW + 1)
    const third = markScanFailed(second.state, 'drive_unmounted', NOW + 2)
    expect(third.nextRetryAt).toBe(NOW + 2 + 60 * 60 * 1000)

    const stale = {
      ...started,
      health: { state: 'failing' as const, failureCount: 1, lastErrorKind: 'drive_unmounted' as const, failingSince: NOW - 8 * 24 * 60 * 60 * 1000 },
    }
    const off = markScanFailed(stale, 'drive_unmounted', NOW)
    expect(off.state.health.state).toBe('off')
    expect(off.nextRetryAt).toBeNull()
  })

  it('keeps one record per path after an import', () => {
    const started = startWatch({ id: 'watch-1', pathLabel: 'Course notes', now: NOW })
    const once = recordImports(
      started,
      [{ watchId: 'watch-1', path: 'Course notes/a.md', hash: 'h1', documentId: 'doc-1', importedAt: NOW }],
      NOW,
    )
    const twice = recordImports(
      once,
      [{ watchId: 'watch-1', path: 'Course notes/a.md', hash: 'h2', documentId: 'doc-1', importedAt: NOW + 1 }],
      NOW + 1,
    )
    expect(twice.records).toHaveLength(1)
    expect(twice.records[0].hash).toBe('h2')
  })

  it('removing a watch drops its records and keeps the items', () => {
    const started = startWatch({ id: 'watch-1', pathLabel: 'Course notes', now: NOW })
    const withRecords = recordImports(
      started,
      [{ watchId: 'watch-1', path: 'Course notes/a.md', hash: 'h1', documentId: 'doc-1', importedAt: NOW }],
      NOW,
    )
    const removed = removeStoredWatch(withRecords)
    expect(removed.state.records).toEqual([])
    expect(removed.state.health.state).toBe('off')
    expect(removed.state.watch.enabled).toBe(false)
  })

  it('keeps at most the record cap, dropping the oldest file first', () => {
    let state = startWatch({ id: 'watch-1', pathLabel: 'Course notes', now: NOW })
    for (let index = 0; index <= WATCH_RECORD_CAP; index += 1) {
      state = recordImports(
        state,
        [
          {
            watchId: 'watch-1',
            path: `Course notes/${index}.md`,
            hash: `h${index}`,
            documentId: `doc-${index}`,
            importedAt: NOW + index,
          },
        ],
        NOW + index,
      )
    }
    expect(state.records).toHaveLength(WATCH_RECORD_CAP)
    expect(state.records.some((record) => record.path === 'Course notes/0.md')).toBe(false)
    expect(state.records.some((record) => record.path === `Course notes/${WATCH_RECORD_CAP}.md`)).toBe(
      true,
    )
  })

  it('round trips through the device store, and reads a broken value as no watch', () => {
    const started = startWatch({ id: 'watch-1', pathLabel: 'Course notes', now: NOW })
    expect(writeStoredWatch(started)).toBe(true)
    expect(readStoredWatch()).toEqual(started)

    window.localStorage.setItem(WATCH_STORAGE_KEY, '{"watch":')
    expect(readStoredWatch()).toBeNull()

    window.localStorage.setItem(WATCH_STORAGE_KEY, JSON.stringify({ watch: { id: 'x' } }))
    expect(readStoredWatch()).toBeNull()

    clearStoredWatch()
    expect(readStoredWatch()).toBeNull()
  })
})
