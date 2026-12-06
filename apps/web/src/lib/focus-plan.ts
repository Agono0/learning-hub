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
 * storage exists, `plan-start.blockStatusAfterEnd`, `plan-start.partialTime`, `write-back` and
 * `weekly-view` stay unread rather than being fed a guess.
 */

import { useEffect, useState } from 'react'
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
  afterBlockDeleted,
  asksToConfirm,
  detectedOnRefresh,
  startsInsertedBlock,
  titleChange,
  whileLocked,
  wrapUpNote,
} from '@learning-hub/core/focus/plan-handoff/plan-changes'
import { localDayKey as localDayKeyInZone } from '@learning-hub/core/time-prefs/zone'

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
  const views = rows.map(toBlockView).sort((a, b) => a.startsAt.localeCompare(b.startsAt))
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

/**
 * The learner's own day key, the way the planner stores one: the device's calendar day, not UTC.
 * The build itself lives in core, so the web keeps no second copy (#2905).
 */
export function localDayKey(now: Date): string {
  return localDayKeyInZone(now)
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

/**
 * What a refresh changed, and how the screen applies it (AMB-1802). The diff runs on the rows the
 * plan was read from, never on the plan the screen draws: a block moving from "next" to "now" as
 * the clock passes is not a change someone made elsewhere, and must not be reported as one.
 */
export interface PlanRefresh {
  /** A block was renamed, deleted or inserted by another tab (rules 3, 4 and 5). */
  changed: boolean
  /** The change waits for the focus lock to end (rule 7). */
  held: boolean
  /** The session keeps running when its block is deleted (rule 4). */
  sessionContinues: true
  /** The session's own task, which no plan change rewrites (rule 3). */
  sessionTask: string
  /** The titles the screen now shows for the blocks that were renamed (rule 3). */
  renamedTitles: string[]
  /** A block that was on screen is gone from the plan (rule 4). */
  deleted: boolean
  /** The plan gained a block the screen did not have (rule 5). */
  inserted: boolean
  /** Nothing is ever started by a refresh (rule 5). */
  starts: false
  /** Nothing is asked mid session (rule 6). */
  confirms: false
  /** The one note the wrap up carries, or null when nothing changed (rule 6). */
  note: string | null
}

/**
 * Apply a refresh to what the screen shows. Every rule below comes from `plan-changes`, so the
 * screen cannot decide the manner of a change for itself: detected on the refresh, no animation and
 * no sound, the title follows the plan while the session task does not, a deleted block's line goes
 * and the session keeps running, an inserted block is never started, nothing is asked mid session,
 * and a change waits while the focus lock is on.
 */
export function applyPlanRefresh(input: {
  /** The rows the screen is showing now. */
  shown: readonly PlanBlockRow[]
  /** The rows the refresh brought. */
  rows: readonly PlanBlockRow[]
  lockActive: boolean
  sessionTask: string
}): PlanRefresh {
  const before = new Map(input.shown.map((row) => [row.id, row]))
  const after = new Map(input.rows.map((row) => [row.id, row]))

  let sessionTask = input.sessionTask
  const renamedTitles: string[] = []
  for (const [id, row] of before) {
    const next = after.get(id)
    if (!next || next.label === row.label) continue
    // Rule 3, applied to each renamed block: the line follows the plan, the session task comes back
    // exactly as it went in.
    const titled = titleChange({
      shownTitle: row.label,
      sessionTask,
      remoteTitle: next.label,
    })
    renamedTitles.push(titled.shownTitle)
    sessionTask = titled.sessionTask
  }

  const deleted = [...before.keys()].some((id) => !after.has(id))
  const inserted = [...after.keys()].some((id) => !before.has(id))
  const changed = renamedTitles.length > 0 || deleted || inserted
  const held = changed && whileLocked(input.lockActive) === 'held'

  // Rule 4: the deleted block's line goes and the session carries on; rule 5: an inserted block is
  // drawn, never started. Both are asked rather than assumed, so a rule change lands here too.
  const kept = afterBlockDeleted()
  return {
    changed,
    held,
    sessionContinues: kept.sessionContinues,
    sessionTask,
    renamedTitles,
    deleted,
    inserted,
    starts: startsInsertedBlock(),
    confirms: asksToConfirm(),
    note: wrapUpNote(changed),
  }
}

/**
 * The rows the strip draws while a session runs. A refresh swaps in with no animation and no sound;
 * while the focus lock is on, the change waits and the rows on screen stay as they were (rule 7).
 * `changed` stays true once a change was applied or held, so the wrap up notes it once (rule 6).
 */
export function rowsToShow(input: {
  shown: readonly PlanBlockRow[]
  fetched: readonly PlanBlockRow[]
  lockActive: boolean
  sessionTask: string
}): { rows: readonly PlanBlockRow[]; changed: boolean } {
  const refresh = applyPlanRefresh({
    shown: input.shown,
    rows: input.fetched,
    lockActive: input.lockActive,
    sessionTask: input.sessionTask,
  })
  return { rows: refresh.held ? input.shown : input.fetched, changed: refresh.changed }
}

/** Today's blocks as the screen holds them, refreshed quietly; the hook form of `rowsToShow`. */
export function usePlanRows(
  fetched: readonly PlanBlockRow[] | undefined,
  lockActive: boolean,
  sessionTask: string,
): { rows: readonly PlanBlockRow[]; changed: boolean } {
  const [state, setState] = useState<{ rows: readonly PlanBlockRow[]; changed: boolean }>({
    rows: fetched ?? [],
    changed: false,
  })
  useEffect(() => {
    if (!fetched) return
    setState((prev) => {
      const next = rowsToShow({ shown: prev.rows, fetched, lockActive, sessionTask })
      const changed = prev.changed || next.changed
      if (next.rows === prev.rows && changed === prev.changed) return prev
      return { rows: next.rows, changed }
    })
  }, [fetched, lockActive, sessionTask])
  return state
}
