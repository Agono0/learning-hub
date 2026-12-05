/**
 * Starting a session from a plan block (spec 08 file 18, AMB-1801). Title and
 * duration prefill, both editable, and one status per block.
 */

export interface BlockStart {
  taskLabel: string
  plannedMinutes: number
  notes: string[]
}

/** Rule 6: the five minute floor when a block is shorter. */
export const MIN_PLANNED_MINUTES = 5

/** Rule 1: title becomes the task, duration becomes the length, both editable. */
export function prefill(input: { title: string; minutes: number }): BlockStart {
  const notes: string[] = []
  let plannedMinutes = input.minutes
  if (plannedMinutes < MIN_PLANNED_MINUTES) {
    plannedMinutes = MIN_PLANNED_MINUTES
    notes.push(
      `A block shorter than ${MIN_PLANNED_MINUTES} min starts at ${MIN_PLANNED_MINUTES} min.`,
    )
  }
  return { taskLabel: input.title, plannedMinutes, notes }
}

/** Rule 2: in progress at the start, done only when the session ends normally. */
export function blockStatusAfterStart(): 'in-progress' {
  return 'in-progress'
}

export function blockStatusAfterEnd(endedNormally: boolean): 'done' | 'in-progress' {
  return endedNormally ? 'done' : 'in-progress'
}

/** Rule 3: ending early leaves the partial time on the block. */
export function partialTime(focusedSeconds: number): { partialSeconds: number } {
  return { partialSeconds: Math.max(0, Math.floor(focusedSeconds)) }
}

/** Rule 4: a session outside any block creates no block. */
export function createsBlockWithoutBlock(): false {
  return false
}

/** Rule 5: values shown on screen win, and the difference is noted. */
export function afterRemoteEdit(input: { shownTitle: string; remoteTitle: string }): {
  usedTitle: string
  note: string | null
} {
  return {
    usedTitle: input.shownTitle,
    note:
      input.shownTitle === input.remoteTitle
        ? null
        : 'The block changed in another tab before this session started.',
  }
}

/** Rule 7: a second session on a block in progress asks once and keeps one status. */
export function secondSessionOnBlock(alreadyInProgress: boolean): {
  asksOnce: boolean
  statuses: 1
} {
  return { asksOnce: alreadyInProgress, statuses: 1 }
}
