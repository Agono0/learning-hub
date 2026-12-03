'use client'

/**
 * Activity (DOR-001 to DOR-003, spec 15.40), in the `/workspace-admin` console.
 *
 * The long quiet: a workspace nobody has touched for months, said in plain words with the date, and
 * the statement that the mark takes nothing away. The rules are core's (`latestActivity`,
 * `dormancyState`, `dormancyAndPlan`), and the signal is the member list's own last-activity date,
 * so the definition on screen is the one the number came from.
 */
import {
  ACTIVITY_KINDS,
  dormancyAndPlan,
  dormancyState,
  latestActivity,
  type ActivityKind,
} from '@learning-hub/core/workspace/dormancy'
import { Badge } from '@/ui'
import type { MemberListEntry } from '@learning-hub/core/workspace'

/**
 * Every member row carries the day of its own last activity. The workspace's activity is the most
 * recent of those, and the rule says any member's action clears the mark (DOR-001 rule 4).
 */
export function latestWorkspaceActivity(members: readonly MemberListEntry[]): string | null {
  const events: Array<{ kind: ActivityKind; on: string }> = []
  for (const member of members) {
    if (!member.lastActivityDate) continue
    events.push({ kind: ACTIVITY_KINDS[0], on: member.lastActivityDate })
  }
  return latestActivity(events)
}

export function ActivityNote({ members }: { members: readonly MemberListEntry[] }) {
  const state = dormancyState({
    lastActivityOn: latestWorkspaceActivity(members),
    today: new Date().toISOString().slice(0, 10),
  })
  const plan = dormancyAndPlan()

  if (state.lastActivityOn === '') {
    return (
      <p className="text-xs text-[var(--text-muted)]">
        No member activity is recorded here yet, so there is nothing to call quiet.
      </p>
    )
  }

  return (
    <p className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
      {state.dormant ? (
        <>
          <Badge tone="warning">{state.daysQuiet}</Badge>
          <span>{state.mark.line}</span>
          <span>{state.mark.definition}</span>
          <span>Nothing is taken away by this mark.</span>
        </>
      ) : (
        <span>
          Last activity on {state.lastActivityOn}, {state.daysQuiet} days ago.
        </span>
      )}
      <span>
        {plan.paidWorkspacesCanBeDormant && !plan.changesPlanState && !plan.shownInBillingUi
          ? 'The mark is about use, not money, and it appears nowhere in billing.'
          : ''}
      </span>
    </p>
  )
}
