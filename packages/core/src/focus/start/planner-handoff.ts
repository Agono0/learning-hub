/**
 * Starting from a planner block (spec 08 file 27, AMB-2702). The plan and the
 * session are the same thing: the subject and length carry over, and the block
 * records the outcome.
 */

export interface PlannerBlock {
  id: string
  subject: string | null
  plannedMinutes: number
  /** Local window the block is planned for, when it has one. */
  window: { start: string; end: string } | null
  state: 'planned' | 'started' | 'done'
}

export interface BlockPrefill {
  plannedMinutes: number
  taskLabel?: string
}

/** Rule 1: subject and length prefill the start screen. */
export function prefillFromBlock(block: PlannerBlock): BlockPrefill {
  return block.subject === null
    ? { plannedMinutes: block.plannedMinutes }
    : { plannedMinutes: block.plannedMinutes, taskLabel: block.subject }
}

/** Rule 3: the block is done only when the session reached half its planned length. */
export function halfReached(focusedSeconds: number, plannedMinutes: number): boolean {
  return focusedSeconds * 2 >= plannedMinutes * 60
}

export interface BlockOutcome {
  state: 'started' | 'done'
  /** Rule 4: the time the session actually ran, recorded on the block. */
  actualSeconds: number
}

export function blockOutcome(focusedSeconds: number, plannedMinutes: number): BlockOutcome {
  return {
    state: halfReached(focusedSeconds, plannedMinutes) ? 'done' : 'started',
    actualSeconds: focusedSeconds,
  }
}

/** Rule 5: a start outside the block's window warns once. */
export function outsideWindow(now: string, block: PlannerBlock): boolean {
  if (!block.window) return false
  return now < block.window.start || now > block.window.end
}

export function shouldWarn(now: string, block: PlannerBlock, alreadyWarned: boolean): boolean {
  return !alreadyWarned && outsideWindow(now, block)
}

/** Rule 7: a deleted block does not cancel a running session; the subject stays as text. */
export function subjectAfterDelete(subject: string | null): string | null {
  return subject
}
