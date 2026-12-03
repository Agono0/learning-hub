/**
 * Workspace admin console: the rules each panel runs BEFORE it sends anything.
 *
 * Every decision here is the same pure rule the server calls, imported rather than reimplemented:
 * `decideRoleChange`, `decideMemberRemoval`, `decideOwnershipTransfer`, `decideWorkspaceDeleteSchedule`,
 * `decideEmptyWorkspaceDelete`, `decideDomainRegister` and `decideJoinSwitch` from
 * `@learning-hub/core/workspace`, plus the grant ceiling from `@learning-hub/core/access/ceiling`.
 * The server re-checks all of them inside its transaction. This file never invents a rule, so a
 * refusal the panel states cannot disagree with the refusal the server would send.
 *
 * What lives here is the glue: turning loaded rows into the input a rule wants, and turning a
 * decision into something a panel can render (a reason, a date, a label).
 */
import {
  BUILTIN_ROLES,
  DOMAIN_VERIFICATION_METHODS,
  REMOVAL_BRANCHES,
  WORKSPACE_DELETE_GRACE_DAYS,
  decideDomainRegister,
  decideEmptyWorkspaceDelete,
  decideJoinSwitch,
  decideMemberRemoval,
  decideOwnershipTransfer,
  decideRoleChange,
  decideSetEndDate,
  decideWorkspaceDeleteSchedule,
  END_DATE_WARNING_DAYS,
  lapseWarnings,
  type BuiltinRole,
  type MemberListEntry,
  type MemberRow,
  type RemovalBranch,
  type WorkspaceEmptiness,
} from '@learning-hub/core/workspace'
import { dnsProof } from '@learning-hub/core/admin/domains'
import { BUILTIN_ROLE_CAPABILITIES } from '@learning-hub/core/workspace/capabilities'
import { checkGrantCeiling, grantableRoles } from '@learning-hub/core/access/ceiling'
import { roleRank } from '@learning-hub/core/access/effective-role'

export const ADMIN_TABS = [
  { key: 'members', labelKey: 'l7.admin.tab.members' },
  { key: 'ownership', labelKey: 'l7.admin.tab.ownership' },
  { key: 'domain', labelKey: 'l7.admin.tab.domain' },
  { key: 'plan', labelKey: 'l7.admin.tab.plan' },
  { key: 'policy', labelKey: 'l7.admin.tab.policy' },
  { key: 'announcements', labelKey: 'c8.ann.title' },
  { key: 'handover', labelKey: 'c8.ho.title' },
  { key: 'danger', labelKey: 'l7.admin.tab.danger' },
] as const

export type AdminTabKey = (typeof ADMIN_TABS)[number]['key']

/** The member row shape the rules take; the list carries seat and invite fields the rules ignore. */
export function asMember(row: MemberListEntry): MemberRow {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    email: row.email,
    displayName: row.displayName,
    role: row.role,
    state: row.state,
    lastActivityDate: row.lastActivityDate,
    joinedAt: row.joinedAt,
  }
}

/** How many live owners the workspace has. One is the number the last-owner guards read. */
export function ownerCount(members: readonly MemberListEntry[]): number {
  return members.filter((m) => m.role === 'owner' && m.state === 'active').length
}

/** Active members only: ownership cannot land on an invited or suspended row (ADX-004 rule 2). */
export function activeMembers(members: readonly MemberListEntry[]): MemberListEntry[] {
  return members.filter((m) => m.state === 'active')
}

/** The name to show for a member: their own name, else their address. Never an id. */
export function memberName(member: Pick<MemberRow, 'displayName' | 'email'>): string {
  const name = member.displayName?.trim()
  return name && name.length > 0 ? name : member.email
}

/**
 * The roles this actor may hand out (PRM-107): at or below its own role, never owner, because
 * ownership moves by transfer and not by a grant.
 */
export function roleChoices(actorRole: string | null): BuiltinRole[] {
  if (actorRole === null) return []
  const role = (BUILTIN_ROLES as readonly string[]).includes(actorRole)
    ? (actorRole as BuiltinRole)
    : null
  return grantableRoles(role, BUILTIN_ROLES)
}

/**
 * Why this role change cannot happen, or null when it can. The ceiling is checked first: a role
 * above the actor's own is refused as a ceiling refusal, not as a generic one, so the panel can
 * say which role was too high.
 */
export function roleChangeProblem(input: {
  actor: MemberListEntry
  target: MemberListEntry
  newRole: string
  owners: number
}): string | null {
  const actorRole = (BUILTIN_ROLES as readonly string[]).includes(input.actor.role)
    ? (input.actor.role as BuiltinRole)
    : null
  // PRM-107 rule 4: a member already holding a role above the actor is read-only to that actor.
  // Said in those words, because the ceiling's own reason would blame the role being granted.
  if (actorRole !== null && roleRank(input.target.role) > roleRank(actorRole)) {
    return input.target.role === 'owner'
      ? 'this member holds the owner role, and only an owner can change an owner role; ownership moves by transfer in the ownership panel'
      : `this member holds ${input.target.role}, above your own role (${actorRole}), so their role is read-only to you`
  }
  const ceiling = checkGrantCeiling({
    actorRole,
    actorCapabilities: actorRole ? BUILTIN_ROLE_CAPABILITIES[actorRole] : [],
    actorIsServiceToken: false,
    targetRole: input.newRole as BuiltinRole,
    existingRole: (BUILTIN_ROLES as readonly string[]).includes(input.target.role)
      ? (input.target.role as BuiltinRole)
      : null,
  })
  if (!ceiling.ok) {
    if (ceiling.reason === 'owner_not_grantable') {
      return 'owner is never granted: ownership moves by transfer, in the ownership panel'
    }
    if (ceiling.reason === 'grant_ceiling') {
      return `your role (${input.actor.role}) cannot grant ${input.newRole}; you can grant up to ${actorRole ?? 'nothing'}`
    }
    return `your role cannot change roles in this workspace`
  }
  const decision = decideRoleChange({
    actor: asMember(input.actor),
    target: asMember(input.target),
    newRole: input.newRole,
    ownerCount: input.owners,
  })
  return decision.ok ? null : decision.reason
}

/**
 * Why this end date cannot be set, or null when it can (MXP-001). Runs core's own decision, so the
 * panel's reason and the server's refusal are the same sentence and cannot drift.
 */
export function endDateProblem(input: {
  actor: MemberListEntry
  target: MemberListEntry
  /** The day chosen in the control; '' when the field is empty. */
  next: string
  owners: number
  /** Today, `YYYY-MM-DD`, in the workspace's zone. */
  today: string
}): string | null {
  const decision = decideSetEndDate({
    actorIsOwner: input.actor.role === 'owner',
    targetIsOwner: input.target.role === 'owner',
    ownerCount: input.owners,
    targetEndsAt: input.target.endsAt ?? null,
    nextEndsAt: input.next === '' ? null : input.next,
    today: input.today,
  })
  return decision.ok ? null : decision.reason
}

/** MXP-001 rule 2: the day the member and the owner both hear about a coming lapse. */
export function endDateWarnOn(endsAt: string, today: string): string {
  return lapseWarnings({ endsAt, today }).memberOn
}

/** How many days before the lapse that warning lands (MXP-001 rule 2). */
export const END_DATE_WARNING_DAYS_SHOWN = END_DATE_WARNING_DAYS

/** Why this removal cannot happen, or null. A branch is never defaulted (ADX-003 rule 1). */
export function removalProblem(input: {
  actor: MemberListEntry
  target: MemberListEntry
  branch: RemovalBranch | null
  recipientId: string | null
  owners: number
  members: readonly MemberListEntry[]
}): string | null {
  const decision = decideMemberRemoval({
    actor: asMember(input.actor),
    target: asMember(input.target),
    branch: input.branch,
    transferRecipientId: input.recipientId ?? undefined,
    ownerCount: input.owners,
    recipientIsMember: input.recipientId
      ? input.members.some((m) => m.id === input.recipientId)
      : undefined,
  })
  return decision.ok ? null : decision.reason
}

/** Who a removal may hand the member's private pages to: anyone else who is still a member. */
export function transferRecipients(
  members: readonly MemberListEntry[],
  target: MemberListEntry,
): MemberListEntry[] {
  return members.filter((m) => m.id !== target.id)
}

/** Why this ownership transfer cannot happen, or null. */
export function ownershipProblem(input: {
  actor: MemberListEntry
  target: MemberListEntry
  oldOwnerNewRole: string
  activeMemberCount: number
}): string | null {
  const decision = decideOwnershipTransfer({
    actor: asMember(input.actor),
    target: asMember(input.target),
    oldOwnerNewRole: input.oldOwnerNewRole,
    activeMemberCount: input.activeMemberCount,
  })
  return decision.ok ? null : decision.reason
}

/** The role the old owner keeps after a transfer: admin or narrower, never owner (ADX-004 rule 3). */
export function successorRoleChoices(): BuiltinRole[] {
  return BUILTIN_ROLES.filter((r) => r !== 'owner')
}

export interface DeleteScheduleCheck {
  /** Why scheduling is refused, or null. */
  reason: string | null
  /** The date the delete would run, when the check passes. */
  scheduledFor: string | null
}

/** Step one of the scheduled delete (ADX-006 rules 1 and 2): owner, typed name, nothing pending. */
export function deleteScheduleCheck(input: {
  actorIsOwner: boolean
  typedName: string
  workspaceName: string
  now: string
  alreadyScheduled: boolean
}): DeleteScheduleCheck {
  const decision = decideWorkspaceDeleteSchedule(input)
  return decision.ok
    ? { reason: null, scheduledFor: decision.scheduledFor }
    : { reason: decision.reason, scheduledFor: null }
}

/** The one-step delete for a workspace with nothing in it (WCR-004). */
export function emptyDeleteCheck(input: {
  actorIsOwner: boolean
  typedName: string
  workspaceName: string
  counts: WorkspaceEmptiness
}): string | null {
  const decision = decideEmptyWorkspaceDelete(input)
  return decision.ok ? null : decision.reason
}

/** Whole days left in the grace period. Negative means the date has passed. */
export function daysLeft(scheduledFor: string, now: string): number {
  const ms = Date.parse(scheduledFor) - Date.parse(now)
  return Math.ceil(ms / 86_400_000)
}

/** The grace period in words, from the constant the rule uses rather than a second number. */
export function gracePeriodDays(): number {
  return WORKSPACE_DELETE_GRACE_DAYS
}

/** Why this domain cannot be registered, or null. A public provider is refused with its reason. */
export function domainRegisterProblem(domain: string): string | null {
  const decision = decideDomainRegister(domain)
  return decision.ok ? null : decision.reason
}

/** Why the join switch cannot be turned on, or null. Off always works (INV-004 rule 6). */
export function joinSwitchProblem(input: {
  enable: boolean
  verifiedAt: string | null
  defaultRole: string | null
}): string | null {
  const decision = decideJoinSwitch({
    enable: input.enable,
    verifiedAt: input.verifiedAt,
    defaultRole: input.defaultRole ?? undefined,
  })
  return decision.ok ? null : decision.reason
}

/**
 * The exact record a domain owner adds for each verification method (INV-004 rule 2).
 *
 * The DNS name and value come from the one builder in `admin/domains`, so the join claim and the
 * workspace claim cannot drift into two names that look the same. `previousName` is the name this
 * claim used to be published under: still accepted, and the panel says so.
 */
export function verificationRecord(
  method: (typeof DOMAIN_VERIFICATION_METHODS)[number],
  domain: string,
  token: string,
): { name: string; value: string; previousName: string | null } {
  const proof = dnsProof({ claim: 'join', domain, token })
  if (method === 'dns-txt') {
    return { name: proof.name, value: proof.value, previousName: proof.previousNames[0] ?? null }
  }
  return {
    name: `https://${domain}/.well-known/learning-hub-verify.txt`,
    value: token,
    previousName: null,
  }
}

/** The three removal branches, in the order the dialog offers them (ADX-003 rule 1). */
export function removalBranches(): readonly RemovalBranch[] {
  return REMOVAL_BRANCHES
}

/**
 * How current the entitlement answer is. `source` is the server's own word for where the set came
 * from; the age is measured against the cache window the same response carries, so a stale answer
 * never reads as live truth (ENT-002 rule 2).
 */
export function freshness(input: {
  source: string
  resolvedAt: string
  now: string
  cacheWindowSeconds: number
}): { stale: boolean; ageSeconds: number } {
  const ageSeconds = Math.max(
    0,
    Math.round((Date.parse(input.now) - Date.parse(input.resolvedAt)) / 1000),
  )
  return { stale: ageSeconds > input.cacheWindowSeconds || input.source !== 'fresh', ageSeconds }
}

/** A limit value as the table serializes it: a number, or the named unlimited sentinel. */
export function limitValueLabel(value: number | string): string {
  return typeof value === 'number' ? String(value) : value
}

/** A limit change row read as a reduction (which is what grandfathering protects, LIM-002). */
export function isReduction(oldValue: number | string, newValue: number | string): boolean {
  if (oldValue === 'unlimited') return newValue !== 'unlimited'
  if (newValue === 'unlimited') return false
  return newValue < oldValue
}

/** Member states the console names, in the words the list uses. */
export function memberStateLabelKey(state: string): string {
  if (state === 'invited') return 'l7.admin.member.state.invited'
  if (state === 'suspended') return 'l7.admin.member.state.suspended'
  return 'l7.admin.member.state.active'
}
