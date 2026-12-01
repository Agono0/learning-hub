/**
 * Starting when the environment is not ready (spec 08 file 27, AMB-2704). A
 * start never fails silently: it starts, says what is wrong, and offers a
 * retry.
 */

export type StartProblem =
  'audio-blocked' | 'audio-failed' | 'offline' | 'planner-loading' | 'scene-failed'

export interface StartDecision {
  /** Rule 6: only a missing user action can stop a start. */
  start: boolean
  /** Rule 2 and rule 5: what the start screen says about the state. */
  note: string | null
  /** Rule 2: a retry action where one makes sense. */
  retry: boolean
  scene: 'chosen' | 'default'
  /** Rule 7: a degraded start is a note on the session record, not an error. */
  recordNote: string | null
}

const NOTES: Record<StartProblem, string> = {
  'audio-blocked': 'The browser needs a tap before sound can play.',
  'audio-failed': 'Sound could not start. The session runs silently.',
  offline: 'You are offline. This session will sync later.',
  'planner-loading': 'Your plan is still loading.',
  'scene-failed': 'That scene could not load. The default scene is playing.',
}

/** Rule 2, rule 3, rule 5 and rule 7 together. */
export function decideStart(problems: StartProblem[]): StartDecision {
  const unique = [...new Set(problems)]
  const silent = unique.includes('audio-failed')
  const notes = unique.map((problem) => NOTES[problem])
  return {
    start: true,
    note: notes.length === 0 ? null : notes.join(' '),
    retry: silent || unique.includes('scene-failed'),
    scene: unique.includes('scene-failed') ? 'default' : 'chosen',
    recordNote: silent || unique.includes('offline') ? notes.join(' ') : null,
  }
}

/**
 * Rule 4: while the plan is still loading, starting from a block is disabled
 * and a plain session start stays available.
 */
export function startOptions(problems: StartProblem[]): { fromBlock: boolean; plain: boolean } {
  return { fromBlock: !problems.includes('planner-loading'), plain: true }
}

/** Rule 7: the record entry is a note with the reason, never an error row. */
export function recordEntry(decision: StartDecision): { kind: 'note'; text: string } | null {
  if (decision.recordNote === null) return null
  return { kind: 'note', text: decision.recordNote }
}
