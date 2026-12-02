/**
 * Presence fan-out and device grouping (COL-002, COL-016).
 *
 * The state machine in `collab-presence/state.ts` decides what a tab reports and how tabs collapse
 * into people. This module turns two participant snapshots into the events the page channel emits,
 * and applies the device rules: a device that has not synced in 30 days is not counted, a device name
 * is truncated at 24 characters, and the list keeps join order.
 */
import type { Participant, PresenceState } from '../collab-presence/state'

/** A device that has not synced for this long is left out of the session count (COL-016 rule 5). */
export const DEVICE_IDLE_DAYS = 30
export const DEVICE_IDLE_MS = DEVICE_IDLE_DAYS * 24 * 60 * 60 * 1000
/** Device names are truncated at this many characters in the tooltip (COL-016 rule 6). */
export const DEVICE_NAME_MAX = 24

export interface DeviceRow {
  deviceId: string
  name: string
  /** Last time this device synced, ms. */
  lastSyncedAt: number
  /** When this device joined the current session, ms. */
  joinedAt: number
}

export type PresenceEvent =
  | { type: 'presence.joined'; userId: string; state: PresenceState }
  | { type: 'presence.left'; userId: string }
  | { type: 'presence.state'; userId: string; state: PresenceState }

/**
 * The events that take the channel from `previous` to `next`. A participant who became invisible is
 * absent from `next` (the state machine drops it), so it appears here as `presence.left`.
 */
export function diffPresence(
  previous: readonly Participant[],
  next: readonly Participant[],
): PresenceEvent[] {
  const before = new Map(previous.map((p) => [p.userId, p]))
  const after = new Map(next.map((p) => [p.userId, p]))
  const events: PresenceEvent[] = []
  for (const [userId, p] of after) {
    const was = before.get(userId)
    if (!was) events.push({ type: 'presence.joined', userId, state: p.state })
    else if (was.state !== p.state) events.push({ type: 'presence.state', userId, state: p.state })
  }
  for (const userId of before.keys()) {
    if (!after.has(userId)) events.push({ type: 'presence.left', userId })
  }
  return events
}

/** Devices that still count: synced within 30 days, in join order (COL-016 rules 5 and 6). */
export function visibleDevices(devices: readonly DeviceRow[], now: number): DeviceRow[] {
  return devices
    .filter((d) => now - d.lastSyncedAt <= DEVICE_IDLE_MS)
    .sort((a, b) => a.joinedAt - b.joinedAt || a.deviceId.localeCompare(b.deviceId))
}

/** The device count badge for one person (COL-016 rule 5). */
export function deviceCount(devices: readonly DeviceRow[], now: number): number {
  return visibleDevices(devices, now).length
}

/** Truncate a device name at 24 characters, keeping a single ellipsis (COL-016 rule 6). */
export function deviceLabel(name: string): string {
  const trimmed = name.trim()
  if (trimmed.length <= DEVICE_NAME_MAX) return trimmed
  return `${trimmed.slice(0, DEVICE_NAME_MAX - 1)}…`
}

/**
 * Replace each participant's device list and count with the devices that still count. A person with
 * no device rows keeps what the state machine produced, so a caller that has not loaded devices does
 * not lose the count.
 */
export function applyDeviceRules(
  participants: readonly Participant[],
  devicesByUser: ReadonlyMap<string, readonly DeviceRow[]>,
  now: number,
): Participant[] {
  return participants.map((p) => {
    const devices = devicesByUser.get(p.userId)
    if (!devices) return p
    const visible = visibleDevices(devices, now)
    const deviceIds = visible.map((d) => d.deviceId)
    return { ...p, deviceIds, deviceCount: deviceIds.length }
  })
}
