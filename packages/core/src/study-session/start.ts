/**
 * Starting a study session from a plan block (PLN-132).
 *
 * Pure decisions only. The caller gives what it knows about the block and the
 * sessions already open for it, and gets back one of: start (with the work
 * length, whether a break is offered and which fields the session inherits),
 * resume (an open session for this block exists and the user must choose), or
 * a refusal with the reason. No I/O here, so the three start paths are testable
 * with plain objects.
 */
import { STUDY_SESSION_LIMITS } from './model'
import { breaksSuppressedFor, DEFAULT_BREAK_SETTINGS } from '../session-timer/breaks'

/** What the planner knows about the block being started. All optional: a session may start with no block. */
export interface StartBlock {
  id: string
  courseId?: number | null
  deckId?: number | null
  /** Minutes still unspent on the block. */
  remainingMinutes: number
  /** The block is done: no start is offered, only a new unlinked session (rule 5). */
  complete?: boolean
}

export interface StartRequest {
  /** Present when starting from a block. Absent for a review queue start (rule 7). */
  block?: StartBlock
  /** Cards the selector picked. Over the cap is refused, never truncated (rule 2). */
  cardCount?: number
  /** Work interval the user has chosen. Defaults to the break preset's. */
  workMinutes?: number
  breakMinutes?: number
  /** An open session already linked to this block, if any (rule 4). */
  openSessionForBlock?: { id: string } | null
  /** The user answered "start again" to the resume prompt (rule 4). */
  startAnother?: boolean
}

export type StartRefusal =
  | { code: 'too-many-cards'; limit: number; requested: number }
  | { code: 'block-complete'; offer: 'new-unlinked-session' }
  | { code: 'no-time-left' }

export type StartDecision =
  | { kind: 'start'; plan: StartPlan }
  | { kind: 'resume'; sessionId: string }
  | { kind: 'refused'; refusal: StartRefusal }

export interface StartPlan {
  /** The block this session is linked to, or null for a queue or unlinked session. */
  blockId: string | null
  courseId: number | null
  deckId: number | null
  /** Planned work minutes for the whole session. */
  minutes: number
  /** Interval length the timer uses. Equal to `minutes` when no break is offered. */
  workMinutes: number
  /** False when the block is too short for a break to make sense (rule 3). */
  breaksOffered: boolean
  /**
   * The break length this session runs at: the requested one, or the default when none was sent.
   * Null when no break is offered. The session row stores it, so history shows what was run.
   */
  breakMinutes?: number | null
}

/** Decide how a start request proceeds. */
export function decideStart(req: StartRequest): StartDecision {
  const cards = req.cardCount ?? 0
  if (cards > STUDY_SESSION_LIMITS.maxCards) {
    return {
      kind: 'refused',
      refusal: { code: 'too-many-cards', limit: STUDY_SESSION_LIMITS.maxCards, requested: cards },
    }
  }
  const workPreset = req.workMinutes ?? DEFAULT_BREAK_SETTINGS.workMinutes
  const breakMinutes = req.breakMinutes ?? DEFAULT_BREAK_SETTINGS.breakMinutes

  const block = req.block
  // Rule 7: a queue start keeps its own order and adopts nothing from a block.
  if (!block) {
    return {
      kind: 'start',
      plan: {
        blockId: null,
        courseId: null,
        deckId: null,
        minutes: workPreset,
        workMinutes: workPreset,
        breaksOffered: true,
        breakMinutes,
      },
    }
  }
  if (block.complete) {
    return { kind: 'refused', refusal: { code: 'block-complete', offer: 'new-unlinked-session' } }
  }
  const left = Math.floor(block.remainingMinutes)
  if (left < 1) return { kind: 'refused', refusal: { code: 'no-time-left' } }
  if (req.openSessionForBlock && !req.startAnother) {
    return { kind: 'resume', sessionId: req.openSessionForBlock.id }
  }
  const minutes = left
  // Rule 3: with the block's minutes as the whole session, a break longer than a fifth of it is noise.
  const breaksOffered = !breaksSuppressedFor(Math.min(minutes, workPreset), breakMinutes)
  return {
    kind: 'start',
    plan: {
      blockId: block.id,
      courseId: block.courseId ?? null,
      deckId: block.deckId ?? null,
      minutes,
      workMinutes: breaksOffered ? Math.min(workPreset, minutes) : minutes,
      breaksOffered,
      breakMinutes: breaksOffered ? breakMinutes : null,
    },
  }
}
