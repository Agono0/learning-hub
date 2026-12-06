/**
 * Real adapters for the pack import flow: WebAudio decoding and
 * IndexedDB storage for pack file bytes, localStorage for install
 * records (AMB-1904 rules 3, 5, 7 - everything stays on the device).
 *
 * Pack audio bytes live in IndexedDB because records in localStorage
 * would blow its small quota; the two stores reconcile through the
 * install record list (`ambient.packs.v1`): a record without its bytes
 * simply falls back to synthesized generators (AMB-102 rule 4).
 */

import { type InstalledPackRecord } from '@learning-hub/core/audio/packs'
import type { PackImportAdapters } from './pack-import'
import { noteDeviceStorageFailure, writeDeviceStorage } from '@/lib/device-storage'

export const PACKS_KEY = 'ambient.packs.v1'

const DB_NAME = 'learning-hub-ambient'
const STORE = 'packFiles'

export function readInstalledPacks(): InstalledPackRecord[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(PACKS_KEY)
    const parsed = raw ? (JSON.parse(raw) as unknown) : []
    return Array.isArray(parsed) ? (parsed as InstalledPackRecord[]) : []
  } catch {
    return []
  }
}

export function writeInstalledPacks(records: InstalledPackRecord[]): boolean {
  return writeDeviceStorage(PACKS_KEY, JSON.stringify(records))
}

/** Lazily shared AudioContext; decodeAudioData works while suspended. */
let decodeContext: AudioContext | null = null

async function decodeAudio(bytes: Uint8Array): Promise<void> {
  decodeContext ??= new AudioContext()
  // decodeAudioData detaches the buffer, so hand it a copy.
  await decodeContext.decodeAudioData(bytes.slice().buffer as ArrayBuffer)
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE)
    }
    req.onsuccess = () => resolve(req.result)
    // Same as the collab queue: the pack bytes cannot be written, so the failure is recorded and
    // the caller's own rejection path (the import report) is left exactly as it was.
    req.onblocked = () =>
      noteDeviceStorageFailure(DB_NAME, 'write', new Error('indexedDB open blocked'))
    req.onerror = () => {
      noteDeviceStorageFailure(DB_NAME, 'write', req.error)
      reject(req.error)
    }
  })
}

async function saveFile(packId: string, path: string, bytes: Uint8Array): Promise<void> {
  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).put(bytes.slice().buffer as ArrayBuffer, `${packId}/${path}`)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

async function deleteFiles(packId: string): Promise<void> {
  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    const cursorReq = tx.objectStore(STORE).openCursor()
    cursorReq.onsuccess = () => {
      const cursor = cursorReq.result
      if (!cursor) return
      if (String(cursor.key).startsWith(`${packId}/`)) cursor.delete()
      cursor.continue()
    }
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

/** App adapters wired to WebAudio + IndexedDB + localStorage. */
export function createPackImportAdapters(
  emit?: (event: 'soundpack.imported', packId: string) => void,
): PackImportAdapters {
  return {
    decodeAudio,
    saveFile,
    deleteFiles,
    readInstalled: readInstalledPacks,
    writeInstalled: writeInstalledPacks,
    now: () => new Date().toISOString(),
    emit,
  }
}
