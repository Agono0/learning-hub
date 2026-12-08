'use client'

/**
 * The directory handle a watch keeps, and the two things a handle can tell you about permission
 * (WFD-001, WFD-005; spec 17.12).
 *
 * A handle is not JSON: `localStorage` holds strings, and a `FileSystemDirectoryHandle` survives
 * structured clone and nothing else, so it lives in IndexedDB. That is the only reason this module
 * exists - the rules about what a watch may do live in `@learning-hub/core/watch`, and the panel that
 * renders them lives next to it.
 *
 * Two things this file does not pretend about, because the platform does not:
 *
 * - A stored handle comes back with its permission *not* granted after a reload. `queryPermission`
 *   answers `prompt`, and only a person's gesture can turn that into `granted`
 *   (`requestPermission`). So a watch that survives a reload still needs one click to start reading
 *   again, and the panel shows that click as the failure line rather than as silence.
 * - There is no background access. A watch scans while a page that holds it is open; closing the tab
 *   stops it, and no service worker can take over.
 */

import type { FailureKind } from '@learning-hub/core/watch/index'

/** The part of a directory handle this surface uses. */
export interface DirectoryHandleLike {
  name: string
  values(): AsyncIterableIterator<FileHandleLike>
  queryPermission?(options?: { mode?: 'read' | 'readwrite' }): Promise<PermissionState>
  requestPermission?(options?: { mode?: 'read' | 'readwrite' }): Promise<PermissionState>
}

export interface FileHandleLike {
  kind: 'file' | 'directory'
  name: string
  getFile(): Promise<File>
}

export const WATCH_DB_NAME = 'lh-capture-watch'
export const WATCH_HANDLE_STORE = 'handles'

function openDb(factory: IDBFactory): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = factory.open(WATCH_DB_NAME, 1)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(WATCH_HANDLE_STORE)) db.createObjectStore(WATCH_HANDLE_STORE)
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('watch handle store refused'))
  })
}

function factoryOrNull(): IDBFactory | null {
  try {
    return typeof indexedDB === 'undefined' ? null : indexedDB
  } catch {
    return null
  }
}

/** Keeps the handle for a watch. False means this browser kept nothing, and the panel says so by
 *  asking for the folder again rather than by pretending the watch is still attached. */
export async function saveWatchHandle(id: string, handle: DirectoryHandleLike): Promise<boolean> {
  const factory = factoryOrNull()
  if (factory === null) return false
  try {
    const db = await openDb(factory)
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(WATCH_HANDLE_STORE, 'readwrite')
      tx.objectStore(WATCH_HANDLE_STORE).put(handle, id)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error ?? new Error('watch handle write refused'))
      tx.onabort = () => reject(tx.error ?? new Error('watch handle write aborted'))
    })
    db.close()
    return true
  } catch {
    return false
  }
}

/** The handle stored for a watch, or null when there is none (no IndexedDB, or it was cleared). */
export async function loadWatchHandle(id: string): Promise<DirectoryHandleLike | null> {
  const factory = factoryOrNull()
  if (factory === null) return null
  try {
    const db = await openDb(factory)
    const value = await new Promise<unknown>((resolve, reject) => {
      const tx = db.transaction(WATCH_HANDLE_STORE, 'readonly')
      const request = tx.objectStore(WATCH_HANDLE_STORE).get(id)
      request.onsuccess = () => resolve(request.result ?? null)
      request.onerror = () => reject(request.error ?? new Error('watch handle read refused'))
    })
    db.close()
    if (value === null || typeof value !== 'object') return null
    const handle = value as DirectoryHandleLike
    return typeof handle.name === 'string' && typeof handle.values === 'function' ? handle : null
  } catch {
    return null
  }
}

/** Forgets the handle. Called when a watch is removed and when a folder is replaced by another. */
export async function clearWatchHandle(id: string): Promise<void> {
  const factory = factoryOrNull()
  if (factory === null) return
  try {
    const db = await openDb(factory)
    await new Promise<void>((resolve) => {
      const tx = db.transaction(WATCH_HANDLE_STORE, 'readwrite')
      tx.objectStore(WATCH_HANDLE_STORE).delete(id)
      tx.oncomplete = () => resolve()
      tx.onerror = () => resolve()
      tx.onabort = () => resolve()
    })
    db.close()
  } catch {
    // A handle that cannot be deleted is not a reason to fail the removal; the config goes anyway.
  }
}

/**
 * The browser's own errors, as the module's four failure cases. Nothing here invents a case it cannot
 * see: an error that matches none of them is reported as the folder being gone, which is the one a
 * person can act on by choosing again.
 */
export function failureFromError(error: unknown): FailureKind {
  const name =
    typeof error === 'object' && error !== null && 'name' in error
      ? String((error as { name: unknown }).name)
      : ''
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'permission_revoked'
  if (name === 'NotReadableError') return 'drive_unmounted'
  if (name === 'TypeMismatchError') return 'folder_replaced_by_file'
  return 'folder_missing'
}
