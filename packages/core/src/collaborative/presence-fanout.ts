/**
 * Presence fan-out and device grouping (COL-002, COL-016).
 *
 * The state machine in `collab-presence/state.ts` decides what a tab reports and how tabs collapse
 * into people. This module turns two participant snapshots into the events the page channel emits,
 * and applies the device rules: a device that has not synced in 30 days is not counted, a device name
 * is truncated at 24 characters, and the list keeps join order.
 */
import {
  effectiveState,
  moreActive,
  type Participant,
  type PresenceState,
} from '../collab-presence/state'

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

/** One row per tab, as the presence route reads it out of `presence_sessions`. */
export interface SessionTabRow {
  userId: string
  deviceId: string
  tabId: string
  state: PresenceState
  lastSeenAt: number
  joinedAt: number
}

/** One row per device, for the device list under a person in the presence panel. */
export interface DeviceSessionRow {
  deviceId: string
  /** The most active state of this device's tabs. */
  state: PresenceState
  tabCount: number
  lastSeenAt: number
}

/**
 * Group the page's session rows into one row per device per person (COL-016 rules 5 and 6).
 *
 * A device's state is the most active of its tabs, its tab count is how many tabs it has open, and
 * its last-seen is the newest of them. Invisible tabs are left out, as they are for the avatar
 * stack. Devices keep join order, which is the order `visibleDevices` already gives, and a device
 * whose last sync is older than the idle cut is dropped.
 *
 * The row carries no name: `presence_sessions` has no name column, so a surface must lead with the
 * state and the last-seen time rather than print the id as if it were a label.
 */
export function groupDeviceRows(
  rows: readonly SessionTabRow[],
  now: number,
): Map<string, DeviceSessionRow[]> {
  const byUser = new Map<string, Map<string, { row: DeviceSessionRow; joinedAt: number }>>()
  for (const row of rows) {
    if (row.state === 'invisible') continue
    let devices = byUser.get(row.userId)
    if (!devices) {
      devices = new Map()
      byUser.set(row.userId, devices)
    }
    const state = effectiveState({ state: row.state, lastSeenAt: row.lastSeenAt }, now)
    const previous = devices.get(row.deviceId)
    if (!previous) {
      devices.set(row.deviceId, {
        row: { deviceId: row.deviceId, state, tabCount: 1, lastSeenAt: row.lastSeenAt },
        joinedAt: row.joinedAt,
      })
      continue
    }
    previous.row.state = moreActive(previous.row.state, state)
    previous.row.tabCount += 1
    previous.row.lastSeenAt = Math.max(previous.row.lastSeenAt, row.lastSeenAt)
    previous.joinedAt = Math.min(previous.joinedAt, row.joinedAt)
  }
  const out = new Map<string, DeviceSessionRow[]>()
  for (const [userId, devices] of byUser) {
    out.set(
      userId,
      [...devices.values()]
        .filter((entry) => now - entry.row.lastSeenAt <= DEVICE_IDLE_MS)
        .sort((a, b) => a.joinedAt - b.joinedAt || a.row.deviceId.localeCompare(b.row.deviceId))
        .map((entry) => entry.row),
    )
  }
  return out
}
