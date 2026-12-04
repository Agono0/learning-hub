/**
 * The focus session and the planner's blocks (spec 08 file 18, AMB-1800 to AMB-1802).
 *
 * The planner stores dated blocks and the focus screen runs a session, and nothing connected the
 * two: someone who planned 18:00 to 18:45 still started from a blank task and a default length.
 * The rules live in `core/focus/plan-handoff/*`; this module is the one place the focus screen asks
 * them, and it holds no copy of a rule.
 *
 * Not wired here, on purpose: writing the block's outcome back (AMB-1801 rules 2, 3 and 7) needs a
 * status and a partial-seconds field on `planned_blocks` plus a block id on the session. Until that
 * storage exists, `plan-start.blockStatusAfterEnd`, `plan-start.partialTime`, `write-back`,
 * `suggestion` and `weekly-view` stay unread rather than being fed a guess.
 */

import {
  PLAN_REFRESH_MINUTES,
  blockView,
  isCurrent,
  nextBlockArea,
  type PlanBlockView,
} from '@learning-hub/core/focus/plan-handoff/ambient-read'
import {
  MAX_BLOCKS_SHOWN,
  remainingText,
  visibleBlocks,
} from '@learning-hub/core/focus/plan-handoff/plan-cap'
import { prefill, type BlockStart } from '@learning-hub/core/focus/plan-handoff/plan-start'
import {
  detectedOnRefresh,
  titleChange,
  wrapUpNote,
} from '@learning-hub/core/focus/plan-handoff/plan-changes'

/** A stored block, as `/api/planner/blocks` returns it. Times are minutes from local midnight. */
export interface PlanBlockRow {
  id: number
  date: string
  startMinute: number
  endMinute: number
  minutes: number
  label: string
}

/**
 * When the block starts and ends, as instants. The row keeps minutes from local midnight so the
 * block stays on its wall clock across a daylight-saving change; this is the one place that becomes
 * an instant, and it uses the same local day the row was planned in.
 */
export function blockInstants(row: PlanBlockRow): { startsAt: string; endsAt: string } {
  const [year, month, day] = row.date.split('-').map(Number)
  const midnight = new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1, 0, 0, 0, 0).getTime()
  return {
    startsAt: new Date(midnight + row.startMinute * 60_000).toISOString(),
    endsAt: new Date(midnight + row.endMinute * 60_000).toISOString(),
  }
}

/**
 * A stored row in the five fields the screen may read (AMB-1800 rule 1). The block carries no
 * linked task and no stored status yet, so it reads as planned; a session that ran on it cannot
 * mark it done until the outcome has somewhere to live.
 */
export function toBlockView(row: PlanBlockRow): PlanBlockView {
  const { startsAt, endsAt } = blockInstants(row)
  return blockView({ title: row.label, startsAt, endsAt, linkedTask: null, status: 'planned' })
}

export interface FocusPlan {
  /** The block running right now, or null. A block that ended is never current (AMB-1800 rule 5). */
  current: PlanBlockView | null
  /**
   * The next block that has not ended, or null when there is nothing left today (rule 4). A block
   * that is running counts as next until it ends, so this can be the same block as `current`.
   */
  next: PlanBlockView | null
  /** The upcoming blocks the screen shows, nearest first, capped (AMB-1806 rule 1). */
  shown: PlanBlockView[]
  /** How many upcoming blocks the cap leaves out. */
  remaining: number
}

/** Today's plan as the screen reads it. `nowIso` is the caller's clock, so this stays pure. */
export function focusPlan(rows: readonly PlanBlockRow[], nowIso: string): FocusPlan {
  const views = rows
    .map(toBlockView)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
  const { shown, remaining } = visibleBlocks(views, nowIso)
  return {
    current: views.find((view) => isCurrent(view, nowIso)) ?? null,
    next: nextBlockArea(views, nowIso),
    shown,
    remaining,
  }
}

/** The block's own length in minutes, from the two instants the screen already holds. */
export function blockMinutes(view: PlanBlockView): number {
  const ms = Date.parse(view.endsAt) - Date.parse(view.startsAt)
  return Math.max(0, Math.round(ms / 60_000))
}

/**
 * What starting from this block puts on the start screen: its title becomes the task and its length
 * becomes the session length, both still editable (AMB-1801 rule 1). A block under the five minute
 * floor comes back at the floor with a note saying so (rule 6).
 */
export function startFromBlock(view: PlanBlockView): BlockStart {
  return prefill({ title: view.title, minutes: blockMinutes(view) })
}

/**
 * A block renamed in another tab while the session runs: the line follows the plan, the session's
 * own task does not (AMB-1802 rule 3).
 */
export function titleAfterRefresh(input: {
  shownTitle: string
  sessionTask: string
  remoteTitle: string
}): { shownTitle: string; sessionTask: string } {
  return titleChange(input)
}

/** The wrap up carries the note, and only when the plan changed (AMB-1802 rule 6). */
export function planChangedNote(changed: boolean): string | null {
  return wrapUpNote(changed)
}

/**
 * How often the screen re-reads the plan: on the slow refresh, never pushed (AMB-1802 rule 1).
 * `false` means the rule says a push, and the caller should not poll.
 */
export function planRefreshIntervalMs(): number | false {
  return detectedOnRefresh() === 'refresh' ? PLAN_REFRESH_MINUTES * 60_000 : false
}

/** The cap, for a screen that has to say why it stopped at three. */
export { MAX_BLOCKS_SHOWN, remainingText }

/** The learner's own day key, the way the planner stores one: local midnight, not UTC. */
export function localDayKey(now: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

/**
 * What today's plan looked like at a moment, so a change during a session can be noticed on the
 * refresh instead of being pushed (AMB-1802 rule 1). Only the fields a block can change in place.
 */
export function planSignature(rows: readonly PlanBlockRow[]): string {
  return rows
    .map((row) => `${row.date} ${row.startMinute}-${row.endMinute} ${row.label} ${row.minutes}`)
    .join(' | ')
}
