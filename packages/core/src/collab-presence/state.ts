/**
 * Presence states and heartbeat rules (COL-002).
 *
 * One row exists per tab. `deriveTabState` is what a client reports, `effectiveState` is what the
 * server believes after missed heartbeats, and `collapseParticipants` turns many tabs into one entry
 * per person for the avatar stack. A person who chose to be invisible is absent from the result, not
 * shown as a hidden state.
 */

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

/** One validation problem: where it is, and what is wrong. */
export interface PresenceIssue {
  path: (string | number)[]
  message: string
}

export type PresenceParse<T> =
  | { success: true; data: T }
  | { success: false; error: { issues: PresenceIssue[] } }

export interface PresenceValidator<T> {
  safeParse(raw: unknown): PresenceParse<T>
  parse(raw: unknown): T
}

type Path = (string | number)[]

type Answer<T> = { ok: true; value: T } | { ok: false; issues: PresenceIssue[] }

const ok = <T>(value: T): Answer<T> => ({ ok: true, value })
const no = <T>(issues: PresenceIssue[]): Answer<T> => ({ ok: false, issues })

const at = (path: Path, key: string | number): Path => [...path, key]

function isPlainObject(raw: unknown): raw is Record<string, unknown> {
  return typeof raw === 'object' && raw !== null && !Array.isArray(raw)
}

function received(raw: unknown): string {
  if (raw === null) return 'null'
  if (Array.isArray(raw)) return 'array'
  if (typeof raw === 'number' && Number.isNaN(raw)) return 'NaN'
  return typeof raw
}

const wrongType = (path: Path, expected: string, raw: unknown): PresenceIssue => ({
  path,
  message: `Invalid input: expected ${expected}, received ${received(raw)}`,
})

const wrongOption = (path: Path, allowed: readonly string[]): PresenceIssue => ({
  path,
  message: `Invalid option: expected one of ${allowed.map((v) => `"${v}"`).join('|')}`,
})

function validator<T>(parseShape: (raw: unknown, path: Path) => Answer<T>): PresenceValidator<T> {
  return {
    safeParse(raw: unknown): PresenceParse<T> {
      const answer = parseShape(raw, [])
      return answer.ok
        ? { success: true, data: answer.value }
        : { success: false, error: { issues: answer.issues } }
    },
    parse(raw: unknown): T {
      const answer = parseShape(raw, [])
      if (answer.ok) return answer.value
      throw Object.assign(
        new Error(`Invalid presence document: ${JSON.stringify(answer.issues)}`),
        { issues: answer.issues },
      )
    },
  }
}

function stringField(
  raw: unknown,
  path: Path,
  opts: { min?: number; max?: number } = {},
): Answer<string> {
  if (typeof raw !== 'string') return no([wrongType(path, 'string', raw)])
  if (opts.min !== undefined && raw.length < opts.min) {
    return no([{ path, message: `Too small: expected string to have >=${opts.min} characters` }])
  }
  if (opts.max !== undefined && raw.length > opts.max) {
    return no([{ path, message: `Too big: expected string to have <=${opts.max} characters` }])
  }
  return ok(raw)
}

function intField(
  raw: unknown,
  path: Path,
  opts: { min?: number; max?: number } = {},
): Answer<number> {
  if (typeof raw !== 'number' || Number.isNaN(raw)) return no([wrongType(path, 'number', raw)])
  if (!Number.isInteger(raw)) {
    return no([{ path, message: 'Invalid input: expected int, received number' }])
  }
  if (opts.min !== undefined && raw < opts.min) {
    return no([{ path, message: `Too small: expected number to be >=${opts.min}` }])
  }
  if (opts.max !== undefined && raw > opts.max) {
    return no([{ path, message: `Too big: expected number to be <=${opts.max}` }])
  }
  return ok(raw)
}

function enumField<T extends string>(raw: unknown, path: Path, allowed: readonly T[]): Answer<T> {
  if (typeof raw === 'string' && (allowed as readonly string[]).includes(raw)) return ok(raw as T)
  return no([wrongOption(path, allowed)])
}

/** What a `.strict()` object says about keys it does not declare. */
function unrecognizedKeys(path: Path, extra: string[]): PresenceIssue[] {
  if (extra.length === 0) return []
  const quoted = extra.map((k) => `"${k}"`).join(', ')
  return [
    {
      path,
      message: extra.length === 1 ? `Unrecognized key: ${quoted}` : `Unrecognized keys: ${quoted}`,
    },
  ]
}

function strictObject<T>(
  raw: unknown,
  path: Path,
  keys: readonly string[],
  shape: (fields: Record<string, unknown>, path: Path) => Answer<T>,
): Answer<T> {
  if (!isPlainObject(raw)) return no([wrongType(path, 'object', raw)])
  const answer = shape(raw, path)
  const extraIssues = unrecognizedKeys(
    path,
    Object.keys(raw).filter((key) => !keys.includes(key)),
  )
  if (extraIssues.length === 0) return answer
  return answer.ok ? no(extraIssues) : no([...answer.issues, ...extraIssues])
}

function objectField<T>(
  raw: unknown,
  path: Path,
  shape: (fields: Record<string, unknown>, path: Path) => Answer<T>,
): Answer<T> {
  if (!isPlainObject(raw)) return no([wrongType(path, 'object', raw)])
  return shape(raw, path)
}

export const presenceStateSchema: PresenceValidator<PresenceState> = validator((raw, path) =>
  enumField(raw, path, PRESENCE_STATES),
)

/** States a client may report, as a validator of its own. */
export const reportableStateSchema: PresenceValidator<(typeof REPORTABLE_STATES)[number]> =
  validator((raw, path) => enumField(raw, path, REPORTABLE_STATES))

const idSchema = { min: 1, max: 128 } as const

export interface HeartbeatCursor {
  blockId: string
  anchor: number
  head: number
}

export interface Heartbeat {
  pageId: string
  deviceId: string
  tabId: string
  state: (typeof REPORTABLE_STATES)[number]
  cursor?: HeartbeatCursor | null
}

const HEARTBEAT_KEYS = ['pageId', 'deviceId', 'tabId', 'state', 'cursor'] as const

function parseCursor(raw: unknown, path: Path): Answer<HeartbeatCursor> {
  // The cursor was a plain `z.object`, not `.strict()`: unknown keys are dropped here.
  return objectField(raw, path, (f, p) => {
    const blockId = stringField(f.blockId, at(p, 'blockId'), idSchema)
    const anchor = intField(f.anchor, at(p, 'anchor'), { min: 0, max: 1_000_000 })
    const head = intField(f.head, at(p, 'head'), { min: 0, max: 1_000_000 })
    const issues = [
      ...(blockId.ok ? [] : blockId.issues),
      ...(anchor.ok ? [] : anchor.issues),
      ...(head.ok ? [] : head.issues),
    ]
    if (issues.length > 0) return no<HeartbeatCursor>(issues)
    return ok<HeartbeatCursor>({
      blockId: (blockId as { value: string }).value,
      anchor: (anchor as { value: number }).value,
      head: (head as { value: number }).value,
    })
  })
}

/** The heartbeat body. The caller identity never comes from here, only the device and tab. */
export const heartbeatSchema: PresenceValidator<Heartbeat> = validator((raw, path) =>
  strictObject(raw, path, HEARTBEAT_KEYS, (f, p) => {
    const pageId = stringField(f.pageId, at(p, 'pageId'), idSchema)
    const deviceId = stringField(f.deviceId, at(p, 'deviceId'), idSchema)
    const tabId = stringField(f.tabId, at(p, 'tabId'), idSchema)
    const state = enumField(f.state, at(p, 'state'), REPORTABLE_STATES)
    const cursor =
      f.cursor === undefined || f.cursor === null
        ? ok(undefined)
        : parseCursor(f.cursor, at(p, 'cursor'))
    const issues = [
      ...(pageId.ok ? [] : pageId.issues),
      ...(deviceId.ok ? [] : deviceId.issues),
      ...(tabId.ok ? [] : tabId.issues),
      ...(state.ok ? [] : state.issues),
      ...(cursor.ok ? [] : cursor.issues),
    ]
    if (issues.length > 0) return no<Heartbeat>(issues)
    const heartbeat: Heartbeat = {
      pageId: (pageId as { value: string }).value,
      deviceId: (deviceId as { value: string }).value,
      tabId: (tabId as { value: string }).value,
      state: (state as { value: (typeof REPORTABLE_STATES)[number] }).value,
    }
    // `null` is a value the schema kept: only an absent key is left out.
    if (f.cursor === null) heartbeat.cursor = null
    else if (f.cursor !== undefined) heartbeat.cursor = (cursor as { value: HeartbeatCursor }).value
    return ok(heartbeat)
  }),
)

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
