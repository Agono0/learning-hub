'use client'

/**
 * Settings sync, the client half of `/api/settings/sync` (SET-2).
 *
 * Every write to an account or workspace scope setting on this device is queued and sent; the
 * writes other devices made come back with each answer and on a pull. A write that wins is applied
 * here, so sync works on every screen and not only while the settings shell is open. The shell
 * still hears each applied write through `receiveRemoteWrites`, which is where a lost write is
 * announced to the person.
 *
 * What this module never does: send a device-scope setting (the registry keeps them local, and the
 * server refuses them too), apply a write over a newer local one, or send the writes it just
 * applied back to the server.
 */
import { SETTINGS_REGISTRY } from '@learning-hub/core/settings/registry'
import { decodeValue, encodeValue } from '@learning-hub/core/settings/encoded-values'
import { mergeWrites, type SettingWrite } from '@learning-hub/core/state/sync'
import { getDeviceIdentity } from '@/lib/device'
import { receiveRemoteWrites } from '@/lib/settings-remote'
import { SETTINGS_CHANGED_EVENT, readStoredSetting, writeStoredSetting } from '@/lib/settings-store'
import { apiGet, apiSend } from '@/lib/transport'

const CURSOR_KEY = 'lh-settings-sync-cursor'
const LEDGER_KEY = 'lh-settings-sync-ledger'
const PUSH_DELAY_MS = 800
const PULL_EVERY_MS = 60_000

interface SyncAnswer {
  now: number
  writes: SettingWrite[]
}

let started = false
let applying = false
let timer: ReturnType<typeof setTimeout> | null = null
const queued = new Map<string, SettingWrite>()

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key)
    return raw === null ? fallback : (JSON.parse(raw) as T)
  } catch {
    return fallback
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Storage is full or blocked: the next answer re-sends from the server's side.
  }
}

/** What this device last wrote or accepted for each id, so a pull never overwrites a newer write. */
function ledger(): Record<string, SettingWrite> {
  return readJson<Record<string, SettingWrite>>(LEDGER_KEY, {})
}

/** Applies the writes that beat this device's own, and tells the settings shell about them. */
export function applyRemoteSettingWrites(writes: readonly SettingWrite[]): number {
  const mine = ledger()
  const winners: SettingWrite[] = []
  for (const remote of writes) {
    const def = SETTINGS_REGISTRY.get(remote.key)
    if (!def || def.scope === 'device') continue
    const local = mine[remote.key]
    const merged = mergeWrites(local ? [local, remote] : [remote])
    if (merged?.winner === remote) winners.push(remote)
  }
  if (winners.length === 0) return 0
  applying = true
  try {
    receiveRemoteWrites(winners)
    for (const write of winners) {
      const def = SETTINGS_REGISTRY.get(write.key)!
      const value = decodeValue(def, write.value)
      if (value === undefined) continue
      if (encodeValue(readStoredSetting(write.key)) !== write.value)
        writeStoredSetting(write.key, value)
      mine[write.key] = write
    }
  } finally {
    applying = false
  }
  writeJson(LEDGER_KEY, mine)
  return winners.length
}

function cursor(): number {
  const raw = Number(readJson<number>(CURSOR_KEY, 0))
  return Number.isFinite(raw) && raw >= 0 ? raw : 0
}

async function pull(): Promise<void> {
  const device = getDeviceIdentity().deviceId || 'this-device'
  const answer = await apiGet<SyncAnswer>(
    `/api/settings/sync?device=${encodeURIComponent(device)}&since=${cursor()}`,
  )
  applyRemoteSettingWrites(answer.writes)
  writeJson(CURSOR_KEY, answer.now)
}

async function push(): Promise<void> {
  timer = null
  if (queued.size === 0) return
  const batch = [...queued.values()]
  const device = getDeviceIdentity().deviceId || 'this-device'
  try {
    const answer = await apiSend<SyncAnswer & { refused: { key: string }[] }>(
      '/api/settings/sync',
      'POST',
      {
        device,
        since: cursor(),
        writes: batch.map((w) => ({ key: w.key, value: w.value, at: w.at })),
      },
    )
    for (const write of batch) if (queued.get(write.key) === write) queued.delete(write.key)
    applyRemoteSettingWrites(answer.writes)
    writeJson(CURSOR_KEY, answer.now)
  } catch {
    // The server is unreachable: the writes stay queued and go with the next change or pull.
  }
}

function onChanged(event: Event): void {
  if (applying) return
  const detail = (event as CustomEvent<{ id?: string; source?: string }>).detail
  // A catalog announcement reuses this event to re-render translators; it is not a write. Reading
  // it as one sent the interface language to the server on every page load, so an English page
  // pushed "en" and every Arabic page after it pulled that over its own stored "ar".
  if (detail?.source === 'catalog') return
  const id = detail?.id
  const def = id ? SETTINGS_REGISTRY.get(id) : undefined
  if (!id || !def || def.scope === 'device') return
  const write: SettingWrite = {
    device: getDeviceIdentity().deviceId || 'this-device',
    key: id,
    value: encodeValue(readStoredSetting(id)),
    at: Date.now(),
  }
  queued.set(id, write)
  const mine = ledger()
  mine[id] = write
  writeJson(LEDGER_KEY, mine)
  if (timer === null) timer = setTimeout(() => void push(), PUSH_DELAY_MS)
}

/** Starts syncing once per page; returns a stop function. Safe to call from several screens. */
export function startSettingsSync(): () => void {
  if (typeof window === 'undefined' || started) return () => {}
  started = true
  window.addEventListener(SETTINGS_CHANGED_EVENT, onChanged)
  const pullNow = () => {
    if (document.visibilityState === 'hidden') return
    void (queued.size > 0 ? push() : pull()).catch(() => {})
  }
  pullNow()
  const interval = setInterval(pullNow, PULL_EVERY_MS)
  document.addEventListener('visibilitychange', pullNow)
  return () => {
    started = false
    window.removeEventListener(SETTINGS_CHANGED_EVENT, onChanged)
    document.removeEventListener('visibilitychange', pullNow)
    clearInterval(interval)
    if (timer !== null) clearTimeout(timer)
    timer = null
  }
}
