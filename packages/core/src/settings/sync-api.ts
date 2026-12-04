/**
 * The rules behind the settings sync endpoint (SET-2). Pure: the route hands it what is stored and
 * what a device sent, and writes only what `accepted` names.
 *
 * - Only a setting the registry lets into sync is taken: unknown ids and device-scope ids are
 *   refused by name (`unknown`, `device-scope`), because a device setting that crossed would be
 *   another device's hardware choice.
 * - A value the registry would not load for that id is refused (`invalid-value`), so a stale or
 *   hand-made write cannot park a value the screen would then replace with the default.
 * - The write's time is the device's clock, held to at most five minutes ahead of the server so one
 *   wrong clock cannot pin a setting forever. A write older than the stored one for the same id
 *   loses (`older`), with a tie settled by device name like `mergeWrites` does.
 * - At most `SYNC_WRITE_LIMIT` writes per request, and one write per id per request (the newest).
 */
import { loadSetting, SETTINGS_REGISTRY } from './registry'
import { decodeValue } from './encoded-values'
import { mergeWrites, type SettingWrite } from '../state/sync'

export const SYNC_WRITE_LIMIT = 100
export const SYNC_CLOCK_SKEW_MS = 5 * 60 * 1000

export type SyncRefusal = 'unknown' | 'device-scope' | 'invalid-value' | 'older'

export interface SyncIncoming {
  key: string
  value: string
  at: number
}

export interface SyncPlan {
  /** Writes to store, stamped with the device and the clamped time. */
  accepted: SettingWrite[]
  refused: { key: string; reason: SyncRefusal }[]
  /** Ids where the stored write came from another device and lost to the incoming one. */
  conflicts: string[]
}

export function planSyncWrites(input: {
  device: string
  incoming: readonly SyncIncoming[]
  stored: ReadonlyMap<string, SettingWrite>
  now: number
}): SyncPlan {
  const newest = new Map<string, SyncIncoming>()
  for (const write of input.incoming.slice(0, SYNC_WRITE_LIMIT)) {
    const kept = newest.get(write.key)
    if (!kept || write.at >= kept.at) newest.set(write.key, write)
  }
  const plan: SyncPlan = { accepted: [], refused: [], conflicts: [] }
  for (const write of newest.values()) {
    const def = SETTINGS_REGISTRY.get(write.key)
    if (!def) {
      plan.refused.push({ key: write.key, reason: 'unknown' })
      continue
    }
    if (def.scope === 'device') {
      plan.refused.push({ key: write.key, reason: 'device-scope' })
      continue
    }
    const decoded = decodeValue(def, write.value)
    if (decoded === undefined || loadSetting(def, decoded).fellBack) {
      plan.refused.push({ key: write.key, reason: 'invalid-value' })
      continue
    }
    const at = Math.min(Math.max(0, Math.floor(write.at)), input.now + SYNC_CLOCK_SKEW_MS)
    const next: SettingWrite = { device: input.device, key: write.key, value: write.value, at }
    const current = input.stored.get(write.key)
    if (current) {
      const merged = mergeWrites([current, next])
      if (merged?.winner !== next) {
        plan.refused.push({ key: write.key, reason: 'older' })
        continue
      }
      if (current.device !== input.device && current.value !== next.value)
        plan.conflicts.push(write.key)
    }
    plan.accepted.push(next)
  }
  return plan
}

/** The writes a device has not seen: stored after `since`, and not written by the asking device. */
export function writesSince(
  stored: readonly SettingWrite[],
  since: number,
  device: string,
): SettingWrite[] {
  return stored
    .filter(
      (write) => write.at > since && write.device !== device && SETTINGS_REGISTRY.has(write.key),
    )
    .sort((a, b) => a.at - b.at || a.key.localeCompare(b.key))
}
