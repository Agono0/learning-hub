/**
 * Presence states and heartbeat rules (COL-002).
 *
 * One row exists per tab. `deriveTabState` is what a client reports, `effectiveState` is what the
 * server believes after missed heartbeats, and `collapseParticipants` turns many tabs into one entry
 * per person for the avatar stack. A person who chose to be invisible is absent from the result, not
 * shown as a hidden state.
 */
import { z } from 'zod'

export const PRESENCE_STATES = [
  'active',
  'idle',
  'away',
  'viewing',
  'editing',
  'offline',
  'invisible',
] as const
export type PresenceState = (typeof PRESENCE_STATES)[number]

/** States a client may report. `offline` is only ever decided by the server. */
export const REPORTABLE_STATES = [
  'active',
  'idle',
  'away',
  'viewing',
  'editing',
  'invisible',
] as const

export const HEARTBEAT_MS = 15_000
/** A missed heartbeat changes nothing until this long has passed, then the tab is offline. */
export const OFFLINE_AFTER_MS = 30_000
/** The server forgets a tab this long after its last heartbeat, so a crashed client leaves no ghost. */
export const EXPIRE_AFTER_MS = 60_000
export const IDLE_AFTER_MS = 60_000
/** A focused block counts as editing only while the last input is newer than this. */
export const EDITING_WINDOW_MS = 5_000
/** Access revoked: the person leaves the list within this long even if the client keeps beating. */
export const REVOKE_WITHIN_MS = 30_000
export const AVATAR_CAP = 8

export const presenceStateSchema = z.enum(PRESENCE_STATES)

const idSchema = z.string().min(1).max(128)

/** The heartbeat body. The caller identity never comes from here, only the device and tab. */
export const heartbeatSchema = z
  .object({
    pageId: idSchema,
    deviceId: idSchema,
    tabId: idSchema,
    state: z.enum(REPORTABLE_STATES),
    cursor: z
      .object({
        blockId: idSchema,
        anchor: z.number().int().min(0).max(1_000_000),
        head: z.number().int().min(0).max(1_000_000),
      })
      .nullable()
      .optional(),
  })
  .strict()
export type Heartbeat = z.infer<typeof heartbeatSchema>

export interface TabSignals {
  /** The tab is visible (document.visibilityState). */
  visible: boolean
  /** A block has focus. */
  focusedBlockId: string | null
  /** Time of the last keyboard, pointer or scroll input, ms. */
  lastInputAt: number
  /** Time of the last text input in the focused block, ms. */
  lastTypedAt?: number | null
  /** The viewer's right on this page. Read-only viewers never become `editing`. */
  canEdit: boolean
  invisible?: boolean
  now: number
}

/** What a client reports for one tab (rules 1 to 4 and 9). */
export function deriveTabState(s: TabSignals): PresenceState {
  if (s.invisible) return 'invisible'
  if (!s.visible) return 'away'
  const idle = s.now - s.lastInputAt >= IDLE_AFTER_MS
  if (s.focusedBlockId === null) return idle ? 'idle' : 'viewing'
  if (idle) return 'idle'
  const typedAt = s.lastTypedAt ?? s.lastInputAt
  if (s.canEdit && s.now - typedAt < EDITING_WINDOW_MS) return 'editing'
  return 'active'
}

export interface TabRow {
  userId: string
  deviceId: string
  tabId: string
  state: PresenceState
  lastSeenAt: number
  joinedAt: number
}

export function isExpired(lastSeenAt: number, now: number): boolean {
  return now - lastSeenAt >= EXPIRE_AFTER_MS
}

/** The state the server shows: a tab that has not beaten for 30 s is offline whatever it last said. */
export function effectiveState(
  row: Pick<TabRow, 'state' | 'lastSeenAt'>,
  now: number,
): PresenceState {
  return now - row.lastSeenAt >= OFFLINE_AFTER_MS ? 'offline' : row.state
}

/** Higher is more active. Used to pick the state a person with two tabs shows. */
const RANK: Record<PresenceState, number> = {
  editing: 6,
  active: 5,
  viewing: 4,
  idle: 3,
  away: 2,
  offline: 1,
  invisible: 0,
}

export function moreActive(a: PresenceState, b: PresenceState): PresenceState {
  return RANK[b] > RANK[a] ? b : a
}

export interface Participant {
  userId: string
  state: PresenceState
  deviceIds: string[]
  tabIds: string[]
  deviceCount: number
  tabCount: number
  joinedAt: number
  lastSeenAt: number
}

export interface CollapseOptions {
  now: number
  /** People who may no longer see the page: dropped whatever their tabs say. */
  revokedUserIds?: ReadonlySet<string>
  /** People who can only read: `editing` is clamped to `active`. */
  readOnlyUserIds?: ReadonlySet<string>
}

/**
 * One entry per person, ordered by join time. Expired tabs, invisible tabs and revoked people are
 * left out. Two tabs of one person show the most active state with both tab ids. Two devices of one
 * person are one avatar with a device count.
 */
export function collapseParticipants(
  rows: readonly TabRow[],
  opts: CollapseOptions,
): Participant[] {
  const byUser = new Map<string, Participant>()
  for (const row of rows) {
    if (opts.revokedUserIds?.has(row.userId)) continue
    if (isExpired(row.lastSeenAt, opts.now)) continue
    if (row.state === 'invisible') continue
    let state = effectiveState(row, opts.now)
    if (state === 'editing' && opts.readOnlyUserIds?.has(row.userId)) state = 'active'
    const prev = byUser.get(row.userId)
    if (!prev) {
      byUser.set(row.userId, {
        userId: row.userId,
        state,
        deviceIds: [row.deviceId],
        tabIds: [row.tabId],
        deviceCount: 1,
        tabCount: 1,
        joinedAt: row.joinedAt,
        lastSeenAt: row.lastSeenAt,
      })
      continue
    }
    prev.state = moreActive(prev.state, state)
    if (!prev.deviceIds.includes(row.deviceId)) prev.deviceIds.push(row.deviceId)
    if (!prev.tabIds.includes(row.tabId)) prev.tabIds.push(row.tabId)
    prev.deviceCount = prev.deviceIds.length
    prev.tabCount = prev.tabIds.length
    prev.joinedAt = Math.min(prev.joinedAt, row.joinedAt)
    prev.lastSeenAt = Math.max(prev.lastSeenAt, row.lastSeenAt)
  }
  return [...byUser.values()].sort(
    (a, b) => a.joinedAt - b.joinedAt || a.userId.localeCompare(b.userId),
  )
}

/** The header shows 8 avatars and a count; the panel lists everyone. */
export function stackLayout<T>(participants: readonly T[], cap = AVATAR_CAP) {
  return {
    shown: participants.slice(0, cap),
    overflow: Math.max(0, participants.length - cap),
  }
}
