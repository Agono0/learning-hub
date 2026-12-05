/**
 * Block and break shaping for the daily plan (spec 08 AMB-502). Pure rules over
 * one day's plan items and the fixed events that block time: the page owns
 * storage and passes the items in.
 *
 * A break is its own row so it can be skipped and recorded instead of being
 * silently dropped (rule 3). Nothing here moves a fixed event: a block that
 * would cross one is shortened or moved (rule 4). A block never runs longer than
 * its preset, and a shorter estimate makes a shorter block.
 */

import type { BusyInterval } from './place'

export const BLOCK_LENGTHS = [25, 50, 90] as const
export type BlockLength = (typeof BLOCK_LENGTHS)[number]

/** Rule 1: five minutes after 25 and 50 minute blocks; twenty after two 90 minute blocks. */
export const SHORT_BREAK_MINUTES = 5
export const LONG_BREAK_MINUTES = 20

/** Rule 7: the default break content is a prompt, never a feed. */
export const BREAK_PROMPT = 'Stand up and look away for a minute.'

/** Rule 5: a task under this many minutes is grouped with the next small task. */
export const SMALL_TASK_MINUTES = 15

/** Rule 2: ten percent over offers one ten minute extension, then the block ends. */
export const EXTENSION_MINUTES = 10
export const EXTENSION_TRIGGER_RATIO = 1.1

/** Rule 4: a shortened block is kept only when at least this much room is left. */
export const MIN_BLOCK_MINUTES = 10

export type TaskKind =
  'new-material' | 'problem-solving' | 'review' | 'reading' | 'writing' | 'project'

const DEFAULT_BLOCK_BY_KIND: Record<TaskKind, BlockLength> = {
  'new-material': 50,
  'problem-solving': 50,
  review: 25,
  reading: 25,
  writing: 90,
  project: 90,
}

export type Preset = 'short' | 'standard' | 'long'

const PRESET_MINUTES: Record<Preset, BlockLength> = { short: 25, standard: 50, long: 90 }

/** Rule 1: a preset the user picked wins; otherwise the task type decides. */
export function blockLengthFor(kind: TaskKind, preset?: Preset): BlockLength {
  return preset ? PRESET_MINUTES[preset] : DEFAULT_BLOCK_BY_KIND[kind]
}

/** Rule 1: the second 90 minute block in a row earns the long break. */
export function breakMinutesFor(blockMinutes: number, longBlocksInARow = 0): number {
  return blockMinutes === 90 && longBlocksInARow >= 2 ? LONG_BREAK_MINUTES : SHORT_BREAK_MINUTES
}

export interface PlanTask {
  id: string
  kind: TaskKind
  estimateMinutes: number
  /** Rule 6: deep work turned on for this block only. */
  deepWork?: boolean
}

/** A fixed event the day cannot move, named so the plan can show what it worked around. */
export interface FixedEvent extends BusyInterval {
  title: string
}

export type RowKind = 'block' | 'break'

export interface PlanRow {
  id: string
  kind: RowKind
  taskIds: string[]
  startMinute: number
  endMinute: number
  minutes: number
  /** Rule 3: a skipped break stays in the plan as a record. */
  skipped?: boolean
  /** Rule 6: no break prompt after this block. */
  deepWork?: boolean
  /** Rule 7: break content, when the caller wants the default prompt. */
  prompt?: string
}

/** One block before it is placed on the clock: a task, or two small tasks together (rule 5). */
export interface BlockPlan {
  taskIds: string[]
  estimateMinutes: number
  kind: TaskKind
  deepWork?: boolean
}

/** Rule 5: two small tasks in a row become one block; a small task beside a big one stays alone. */
export function groupSmallItems(tasks: readonly PlanTask[]): BlockPlan[] {
  const blocks: BlockPlan[] = []
  for (let i = 0; i < tasks.length; i += 1) {
    const task = tasks[i]
    const next = tasks[i + 1]
    if (
      task.estimateMinutes < SMALL_TASK_MINUTES &&
      next &&
      next.estimateMinutes < SMALL_TASK_MINUTES
    ) {
      blocks.push({
        taskIds: [task.id, next.id],
        estimateMinutes: task.estimateMinutes + next.estimateMinutes,
        kind: task.kind,
        deepWork: task.deepWork === true && next.deepWork === true ? true : undefined,
      })
      i += 1
      continue
    }
    blocks.push({
      taskIds: [task.id],
      estimateMinutes: task.estimateMinutes,
      kind: task.kind,
      deepWork: task.deepWork ? true : undefined,
    })
  }
  return blocks
}

export interface ShapeOptions {
  /** Minute of day the day's blocks may start. */
  startMinute: number
  /** Rule 1: when the user picked a preset it wins over each task's kind. */
  preset?: Preset
  /** Rule 7: set false to leave break content to the caller. */
  breakPrompt?: string | false
}

export interface ShapeDayResult {
  rows: PlanRow[]
  blocks: PlanRow[]
  breaks: PlanRow[]
  totalMinutes: number
  /** Busy intervals the day did not fit into, kept so the caller can say so. */
  untouched: FixedEvent[]
}

function blockMinutesFor(block: BlockPlan, preset?: Preset): number {
  const length = blockLengthFor(block.kind, preset)
  return Math.max(MIN_BLOCK_MINUTES, Math.min(block.estimateMinutes, length))
}

/** Rule 4: the first free window at or after `from` that holds `minutes`, shortening when the room is worth it. */
function place(
  from: number,
  minutes: number,
  busy: readonly FixedEvent[],
): { startMinute: number; minutes: number; next: number } {
  let cursor = from
  for (const event of busy) {
    if (event.endMinute <= cursor) continue
    if (event.startMinute >= cursor + minutes)
      return { startMinute: cursor, minutes, next: cursor + minutes }
    const room = event.startMinute - cursor
    if (room >= MIN_BLOCK_MINUTES) {
      // Shorten into the room before the event and resume after it.
      return { startMinute: cursor, minutes: room, next: event.endMinute }
    }
    cursor = event.endMinute
  }
  return { startMinute: cursor, minutes, next: cursor + minutes }
}

/** Rules 1 to 7 over one day: blocks with breaks, placed around the fixed events. */
export function shapeDay(
  tasks: readonly PlanTask[],
  busy: readonly FixedEvent[],
  options: ShapeOptions,
): ShapeDayResult {
  const events = [...busy]
    .filter((event) => event.endMinute > event.startMinute)
    .sort((a, b) => a.startMinute - b.startMinute || a.endMinute - b.endMinute)
  const prompt = options.breakPrompt === undefined ? BREAK_PROMPT : options.breakPrompt
  const rows: PlanRow[] = []
  let cursor = options.startMinute
  let longBlocksInARow = 0
  let index = 0

  for (const block of groupSmallItems(tasks)) {
    const minutes = blockMinutesFor(block, options.preset)
    const spot = place(cursor, minutes, events)
    const row: PlanRow = {
      id: `block-${index + 1}`,
      kind: 'block',
      taskIds: block.taskIds,
      startMinute: spot.startMinute,
      endMinute: spot.startMinute + spot.minutes,
      minutes: spot.minutes,
    }
    if (block.deepWork) row.deepWork = true
    rows.push(row)

    longBlocksInARow = spot.minutes === 90 ? longBlocksInARow + 1 : 0
    const breakMinutes = breakMinutesFor(spot.minutes, longBlocksInARow)
    const breakStart = row.endMinute
    const breakRow: PlanRow = {
      id: `break-${index + 1}`,
      kind: 'break',
      taskIds: [],
      startMinute: breakStart,
      endMinute: breakStart + breakMinutes,
      minutes: breakMinutes,
    }
    if (prompt && !block.deepWork) breakRow.prompt = prompt
    rows.push(breakRow)
    cursor = breakRow.endMinute
    index += 1
  }

  const blocks = rows.filter((row) => row.kind === 'block')
  const breaks = rows.filter((row) => row.kind === 'break')
  return {
    rows,
    blocks,
    breaks,
    totalMinutes: rows.reduce((sum, row) => sum + row.minutes, 0),
    untouched: events.filter((event) => event.endMinute <= options.startMinute),
  }
}

export interface SkipResult {
  rows: PlanRow[]
  /** The breaks this call recorded as skipped, so the caller can store them (rule 3). */
  skipped: string[]
}

/** Rule 3: a skipped break is recorded, not removed. An unknown id records nothing. */
export function skipBreak(rows: readonly PlanRow[], rowId: string): SkipResult {
  const target = rows.find((row) => row.id === rowId)
  if (!target || target.kind !== 'break') return { rows: [...rows], skipped: [] }
  return {
    rows: rows.map((row) => (row.id === rowId ? { ...row, skipped: true } : row)),
    skipped: [rowId],
  }
}

export interface ExtensionState {
  plannedMinutes: number
  elapsedMinutes: number
  /** Rule 2: the extension is offered once per block. */
  alreadyExtended: boolean
}

export interface ExtensionOffer {
  offer: boolean
  minutes: number
}

/** Rule 2: ten percent over offers ten more minutes, once. */
export function extensionOffer(state: ExtensionState): ExtensionOffer {
  if (state.alreadyExtended) return { offer: false, minutes: 0 }
  const offer = state.elapsedMinutes >= state.plannedMinutes * EXTENSION_TRIGGER_RATIO
  return { offer, minutes: offer ? EXTENSION_MINUTES : 0 }
}

/** Rule 2: where a block ends, whether or not the extension was taken. */
export function blockEndMinute(
  startMinute: number,
  plannedMinutes: number,
  extended: boolean,
): number {
  return startMinute + plannedMinutes + (extended ? EXTENSION_MINUTES : 0)
}
