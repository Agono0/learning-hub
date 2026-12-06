'use client'

/**
 * Writes that reach this device from another one (BIN-006).
 *
 * The settings shell listens for {@link REMOTE_WRITES_EVENT} and resolves each write against what
 * this device last wrote with `core/state/sync`. The settings sync layer calls
 * {@link receiveRemoteWrites} when a pull brings writes; until that layer lands, a write made in
 * another window on this profile reaches the same entry through the browser `storage` event, so the
 * shell has a real second writer to resolve today.
 */
import { SETTINGS_REGISTRY } from '@learning-hub/core/settings/registry'
import type { SettingWrite } from '@learning-hub/core/state/sync'

export const REMOTE_WRITES_EVENT = 'lh-settings-remote-writes'

export function receiveRemoteWrites(writes: readonly SettingWrite[]): void {
  if (typeof window === 'undefined' || writes.length === 0) return
  window.dispatchEvent(
    new CustomEvent<readonly SettingWrite[]>(REMOTE_WRITES_EVENT, { detail: writes }),
  )
}

/** Turns a browser `storage` event for a registry id into a remote write, or null. */
export function writeFromStorageEvent(
  event: Pick<StorageEvent, 'key' | 'newValue'>,
  now: number,
  device = 'other-window',
): SettingWrite | null {
  if (!event.key || event.newValue === null || !SETTINGS_REGISTRY.has(event.key)) return null
  return { device, key: event.key, value: event.newValue, at: now }
}
