/**
 * The admin console's own readings (ADX-005, DRS-001, DPA-001, CSV-001, RPT-001).
 *
 * One module so the routes and the screen cannot disagree about a number, and so a
 * source that cannot be read becomes an "unavailable" row instead of failing the page.
 * Nothing here decides permission: every caller has already passed requirePrincipal.
 */
import { eq } from 'drizzle-orm'
import { getDb } from '@learning-hub/db/client'
import { AUTOMATION_RUNS_LIMIT_KEY } from '@learning-hub/db/repos/automation-quota'
import { NoSeatError, RateLimitedError } from '@learning-hub/db/repos/invites'
import { readMeter, resolveWorkspaceEntitlements } from '@learning-hub/db/repos/plans-usage'
import {
  createInvite,
  listCustomRoles,
  listMembers,
  listWorkspaceInvites,
} from '@learning-hub/db/repos/workspace-admin'
import { ValidationError } from '@learning-hub/db/review-service'
import { workspaces } from '@learning-hub/db/schema/26-workspace-tenancy-and-admin-bundle-9-slice-9'
import { BUILTIN_ROLES } from '@learning-hub/core/workspace'
import { METERS, windowFor } from '@learning-hub/core/usage'
import type { HealthRowKey } from '@learning-hub/core/reporting/health'
import { automationRunsUsed } from '@/server/automation-usage'

/** One row's reading, in the shape `healthSummary` takes. */
export interface HealthReading {
  key: HealthRowKey
  ok: boolean
  healthy: boolean
  line: string
}

/** The workspace's display name, for the agreement record. Falls back to the id, never to a blank. */
export function workspaceNameOf(workspaceId: string): string {
  const row = getDb()
    .select({ name: workspaces.name })
    .from(workspaces)
    .where(eq(workspaces.id, workspaceId))
    .get()
  return row?.name && row.name.trim() !== '' ? row.name : workspaceId
}

/**
 * RPT-001 rules 1 to 3: every row read from its own source, computed on read, and a
 * source that cannot be read reported as unavailable rather than thrown. The rows this
 * module does not read (retention, webhooks, backup) are left out on purpose, and the
 * summary marks them unavailable instead of inventing a green line for them.
 */
export function adminReadings(input: { workspaceId: string; tz: string; now: string }): {
  readings: HealthReading[]
  plan: { plan: string; source: string; warnings: string[] } | null
  details: HealthDetails
} {
  const readings: HealthReading[] = []
  let plan: { plan: string; source: string; warnings: string[] } | null = null
  let limits: Record<string, number> = {}
  const details: HealthDetails = { plan: null, meters: null, members: null }

  try {
    const resolved = resolveWorkspaceEntitlements(input.now, { workspaceId: input.workspaceId })
    limits = resolved.set.limits
    const warnings = [...resolved.set.warnings]
    plan = { plan: resolved.set.plan, source: resolved.source, warnings }
    details.plan = { plan: resolved.set.plan, source: resolved.source, warnings: warnings.length }
    readings.push({
      key: 'plan_and_trial',
      ok: true,
      healthy: warnings.length === 0,
      line:
        warnings.length === 0
          ? `The ${resolved.set.plan} plan resolved from ${resolved.source}, with no warnings.`
          : `The ${resolved.set.plan} plan resolved from ${resolved.source}: ${warnings.join(' ')}`,
    })
  } catch {
    readings.push({ key: 'plan_and_trial', ok: false, healthy: false, line: '' })
  }

  try {
    const over: { limitKey: string; value: number; limit: number }[] = []
    for (const spec of METERS) {
      const window = windowFor(
        { kind: spec.window, rollingDays: spec.rollingDays },
        input.tz,
        input.now,
      )
      const stored = readMeter({
        workspaceId: input.workspaceId,
        limitKey: spec.limitKey,
        windowStart: window.start,
      })
      // The automation run cap is counted by the engine from the run rows, not from the meter table
      // (#2890). A quota that cannot be read is null here, which is skipped like any unmeasured meter.
      const value =
        spec.limitKey === AUTOMATION_RUNS_LIMIT_KEY
          ? automationRunsUsed(input.workspaceId, input.now)
          : (stored?.value ?? null)
      // An unmeasured meter is skipped, not read as zero (USE-001 rule 5).
      if (value === null) continue
      const limit = limits[spec.limitKey]
      if (typeof limit === 'number' && Number.isFinite(limit) && value >= limit)
        over.push({ limitKey: spec.limitKey, value, limit })
    }
    details.meters = over
    readings.push({
      key: 'meters',
      ok: true,
      healthy: over.length === 0,
      line:
        over.length === 0
          ? 'No meter is at or over its limit.'
          : `${over.length} meters need attention: ${over
              .map((m) => `${m.limitKey} is at ${m.value} of ${m.limit}`)
              .join('; ')}.`,
    })
  } catch {
    readings.push({ key: 'meters', ok: false, healthy: false, line: '' })
  }

  try {
    const members = listMembers(input.workspaceId)
    const seats = members.filter((m) => m.countsAsSeat).length
    const invited = members.filter((m) => m.state === 'invited').length
    details.members = { seats, invited }
    readings.push({
      key: 'members',
      ok: true,
      healthy: true,
      line: `${seats} billable ${seats === 1 ? 'seat' : 'seats'} in use and ${invited} pending ${invited === 1 ? 'invitation' : 'invitations'}.`,
    })
  } catch {
    readings.push({ key: 'members', ok: false, healthy: false, line: '' })
  }

  return { readings, plan, details }
}

/**
 * The facts behind the health rows, so the screen can say them in the reader's language
 * instead of rendering the API's English prose. The prose stays in `readings` for API callers.
 */
export interface HealthDetails {
  plan: { plan: string; source: string; warnings: number } | null
  meters: { limitKey: string; value: number; limit: number }[] | null
  members: { seats: number; invited: number } | null
}

/** The workspace's own role names plus the built-in ladder, which is what a CSV row may name. */
export function workspaceRoleNames(workspaceId: string): string[] {
  const custom = listCustomRoles(workspaceId).map((r) => r.name)
  return [...BUILTIN_ROLES, ...custom]
}

/** Seats left on the plan, or null when the plan has no seat limit. */
export function seatsRemaining(workspaceId: string, now: string): number | null {
  const resolved = resolveWorkspaceEntitlements(now, { workspaceId })
  const limit = resolved.set.limits.workspace_seats
  if (typeof limit !== 'number' || !Number.isFinite(limit)) return null
  const used = listMembers(workspaceId).filter((m) => m.countsAsSeat).length
  return Math.max(0, limit - used)
}

/** The seat cap to hand `createInvite`, which refuses past it (PRM-029). */
export function seatLimit(workspaceId: string, now: string): number | null {
  const resolved = resolveWorkspaceEntitlements(now, { workspaceId })
  const limit = resolved.set.limits.workspace_seats
  return typeof limit === 'number' && Number.isFinite(limit) ? limit : null
}

/**
 * Everything a dry run classifies rows against, read once so the dry run and the commit
 * see the same workspace. `listWorkspaceInvites` needs members.invite, which the import
 * routes require as well, so an already-invited address is never reclassified as new.
 */
export function importInputs(input: { workspaceId: string; actorId: string; now: string }): {
  workspaceRoles: string[]
  memberAddresses: string[]
  invitedAddresses: string[]
  seatsRemaining: number | null
} {
  return {
    workspaceRoles: workspaceRoleNames(input.workspaceId),
    memberAddresses: listMembers(input.workspaceId).map((m) => m.email),
    // Only a live pending invite counts as "already invited"; an expired one can be sent again,
    // which is the same rule createInvite applies when it refuses a duplicate.
    invitedAddresses: listWorkspaceInvites({
      workspaceId: input.workspaceId,
      viewerId: input.actorId,
    }).pending.map((i) => i.email),
    seatsRemaining: seatsRemaining(input.workspaceId, input.now),
  }
}

/** The file's data rows, with the optional `address,role` header dropped. */
export function csvDataRows(csv: string): string[] {
  const rows = csv
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('#'))
  const first = rows[0]
  if (first && first.toLowerCase().replace(/\s+/g, '').startsWith('address')) return rows.slice(1)
  return rows
}

/**
 * CSV-002: one invitation per row, the same invitation a hand-sent invite creates.
 *
 * This surface sends no email, so the token comes back as the invitation link the admin shares
 * themselves. The link is the only place the token appears; nothing here logs it.
 */
export function sendImportInvite(input: {
  workspaceId: string
  actorId: string
  seatLimit: number | null
}): (
  address: string,
  role: string,
) => { ok: boolean; invitationId: string | null; link: string | null; reason: string } {
  return (address, role) => {
    try {
      const created = createInvite(
        {
          workspaceId: input.workspaceId,
          actorId: input.actorId,
          email: address,
          role,
        },
        { seatLimit: input.seatLimit },
      )
      return {
        ok: true,
        invitationId: created.inviteId,
        link: `/invite/detail?token=${created.token}`,
        reason: '',
      }
    } catch (error) {
      return {
        ok: false,
        invitationId: null,
        link: null,
        // A code, never the error's own text: that is English, and for a seat refusal it begins
        // with a machine code. The screen words each code in the reader's language.
        reason:
          error instanceof NoSeatError
            ? 'no_seat'
            : error instanceof RateLimitedError
              ? 'rate_limited'
              : error instanceof ValidationError
                ? 'invalid'
                : 'refused',
      }
    }
  }
}
