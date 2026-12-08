/**
 * Group roles and delegation (spec SOC-1801 to 1806). Pure rules: the permission table, promote
 * and demote with the last-leader guard, officer mutes with a fixed period set, role-change
 * notices, and a leader leaving or closing. A role never reaches private messages or XP.
 */

export const GROUP_ROLES = ['leader', 'officer', 'member'] as const
export type GroupRole = (typeof GROUP_ROLES)[number]

export const GROUP_ACTIONS = [
  'promote',
  'demote',
  'remove_member',
  'retire_group',
  'rename_group',
  'remove_message',
  'mute_member',
  'post',
  'invite',
  'leave',
] as const
export type GroupAction = (typeof GROUP_ACTIONS)[number]

const ALLOWED: Record<GroupRole, readonly GroupAction[]> = {
  leader: GROUP_ACTIONS,
  officer: ['remove_message', 'mute_member', 'post', 'invite', 'leave'],
  member: ['post', 'invite', 'leave'],
}

/** A missing or unknown role is `member`, matching the column default. */
export function normalizeRole(role: string | null | undefined): GroupRole {
  return (GROUP_ROLES as readonly string[]).includes(role ?? '') ? (role as GroupRole) : 'member'
}

export function can(role: string | null | undefined, action: GroupAction): boolean {
  return ALLOWED[normalizeRole(role)].includes(action)
}

export function allowedActions(role: string | null | undefined): readonly GroupAction[] {
  return ALLOWED[normalizeRole(role)]
}

export interface RoleMember {
  alias: string
  role: GroupRole
}

export type RoleError =
  | { code: 'forbidden' }
  | { code: 'not_member' }
  | { code: 'last_leader'; fix: 'promote_someone_first' }
  | { code: 'bad_target' }

export interface RoleChange {
  members: RoleMember[]
  /** Told to the person changed. */
  toPerson: string
  /** Announced to the group, or null. A demotion is never announced. */
  announce: string | null
}

const find = (m: RoleMember[], alias: string) => m.find((x) => x.alias === alias)

export function promote(
  members: RoleMember[],
  actor: string,
  target: string,
  to: 'officer' | 'leader',
  groupName: string,
): { ok: true; change: RoleChange } | { ok: false; error: RoleError } {
  const a = find(members, actor)
  if (!a || !can(a.role, 'promote')) return { ok: false, error: { code: 'forbidden' } }
  const t = find(members, target)
  if (!t) return { ok: false, error: { code: 'not_member' } }
  if (t.role === to || (to === 'officer' && t.role === 'leader'))
    return { ok: false, error: { code: 'bad_target' } }
  return {
    ok: true,
    change: {
      members: members.map((m) => (m.alias === target ? { ...m, role: to } : m)),
      toPerson: `${actor} made you ${to} of ${groupName}.`,
      announce: `${target} is now ${to}.`,
    },
  }
}

export function demote(
  members: RoleMember[],
  actor: string,
  target: string,
  groupName: string,
): { ok: true; change: RoleChange } | { ok: false; error: RoleError } {
  const a = find(members, actor)
  // A refusal never discloses the target's current role.
  if (!a || !can(a.role, 'demote')) return { ok: false, error: { code: 'forbidden' } }
  const t = find(members, target)
  if (!t) return { ok: false, error: { code: 'not_member' } }
  if (t.role === 'member') return { ok: false, error: { code: 'bad_target' } }
  const leaders = members.filter((m) => m.role === 'leader').length
  if (t.role === 'leader' && leaders <= 1) {
    return { ok: false, error: { code: 'last_leader', fix: 'promote_someone_first' } }
  }
  const to: GroupRole = t.role === 'leader' ? 'officer' : 'member'
  return {
    ok: true,
    change: {
      members: members.map((m) => (m.alias === target ? { ...m, role: to } : m)),
      toPerson: `Your role in ${groupName} is now ${to}.`,
      announce: null,
    },
  }
}

// ── Officer mutes ────────────────────────────────────────────────────────────

export const MUTE_PERIODS_MS = { '1h': 3_600_000, '1d': 86_400_000, '7d': 7 * 86_400_000 } as const
export type MutePeriod = keyof typeof MUTE_PERIODS_MS

export interface Mute {
  target: string
  by: string
  period: MutePeriod
  startsAt: number
  endsAt: number
}

export interface ModerationRow {
  actor: string
  action: 'mute' | 'remove_message'
  period?: MutePeriod
  at: number
}

export function mute(
  members: RoleMember[],
  actor: string,
  target: string,
  period: string,
  now: number,
  groupEndsAt: number | null,
):
  | { ok: true; mute: Mute; log: ModerationRow; toPerson: string }
  | { ok: false; error: RoleError | { code: 'bad_period' } } {
  const a = find(members, actor)
  if (!a || !can(a.role, 'mute_member')) return { ok: false, error: { code: 'forbidden' } }
  const t = find(members, target)
  if (!t) return { ok: false, error: { code: 'not_member' } }
  // `period` arrives from the caller and `MUTE_PERIODS_MS` is a plain object, so an inherited
  // name (`constructor`) reads as a period and a function becomes the mute duration.
  if (!Object.hasOwn(MUTE_PERIODS_MS, period)) return { ok: false, error: { code: 'bad_period' } }
  const p = period as MutePeriod
  // An officer cannot mute a leader, and an officer only mutes below their own rank.
  if (t.role === 'leader' || (a.role === 'officer' && t.role === 'officer')) {
    return { ok: false, error: { code: 'forbidden' } }
  }
  let endsAt = now + MUTE_PERIODS_MS[p]
  if (groupEndsAt !== null) endsAt = Math.min(endsAt, groupEndsAt)
  return {
    ok: true,
    mute: { target, by: actor, period: p, startsAt: now, endsAt },
    log: { actor, action: 'mute', period: p, at: now },
    toPerson: `${actor} muted you until ${new Date(endsAt).toISOString()}. You can still read.`,
  }
}

/** Posting stops while muted. Reading never does. */
export function mayPost(mutes: Mute[], alias: string, now: number): boolean {
  return !mutes.some((m) => m.target === alias && now >= m.startsAt && now < m.endsAt)
}

// ── Leaving and closing ──────────────────────────────────────────────────────

export const CLOSED_READABLE_MS = 30 * 86_400_000

export type LeaveResult =
  | { kind: 'left'; members: RoleMember[] }
  | { kind: 'handover'; members: RoleMember[]; to: string }
  | { kind: 'refused'; reason: 'leaderless'; options: ('close' | 'stay')[] }

/** A leader leaves by promoting a co-leader or officer, or closes. A group is never leaderless. */
export function leaderLeave(
  members: RoleMember[],
  leader: string,
  handTo: string | null,
): LeaveResult {
  const me = find(members, leader)
  if (!me || me.role !== 'leader')
    return { kind: 'left', members: members.filter((m) => m.alias !== leader) }
  const others = members.filter((m) => m.alias !== leader)
  if (others.some((m) => m.role === 'leader')) return { kind: 'left', members: others }
  const candidate = handTo
    ? others.find((m) => m.alias === handTo && m.role === 'officer')
    : undefined
  if (candidate) {
    return {
      kind: 'handover',
      to: candidate.alias,
      members: others.map((m) =>
        m.alias === candidate.alias ? { ...m, role: 'leader' as const } : m,
      ),
    }
  }
  return { kind: 'refused', reason: 'leaderless', options: ['close', 'stay'] }
}

export interface ClosedGroup {
  closedAt: number
}

export function closeGroup(now: number): ClosedGroup {
  return { closedAt: now }
}

export function closedPostingAllowed(): false {
  return false
}

export function closedReadable(g: ClosedGroup, now: number): boolean {
  return now - g.closedAt < CLOSED_READABLE_MS
}

export function closedDeletable(g: ClosedGroup, now: number): boolean {
  return !closedReadable(g, now)
}

/** Members are told once, with the date history stops being readable. */
export function closeNotice(g: ClosedGroup, groupName: string): string {
  return `${groupName} is closed. History stays readable until ${new Date(g.closedAt + CLOSED_READABLE_MS).toISOString().slice(0, 10)}.`
}

// ── What a role does not grant ───────────────────────────────────────────────

/** Capabilities no role holds, asserted by a test. */
export const NEVER_GRANTED = [
  'read_private_messages',
  'read_private_notes',
  'edit_member_xp',
  'move_contribution',
  'see_account_identity',
] as const

export function roleGrants(role: string | null | undefined, capability: string): boolean {
  if ((NEVER_GRANTED as readonly string[]).includes(capability)) return false
  return (allowedActions(role) as readonly string[]).includes(capability)
}
