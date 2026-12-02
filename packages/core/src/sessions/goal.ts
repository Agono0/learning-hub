/**
 * Session goal (spec 18.43 FCL-002). Optional, editable, quiet when reached.
 */

export type GoalUnit = 'minutes' | 'pages'

export interface SessionGoal {
  unit: GoalUnit
  amount: number
}

export interface GoalProgress {
  goal: SessionGoal | null
  /** Rule 6: both units are reported, whichever one the goal uses. */
  done: { minutes: number; pages: number }
  reached: boolean
  /** Rule 4: the reached state is a quiet sentence, and rule 3 means it carries no penalty. */
  key: string | null
  params: Record<string, string>
}

/** Rule 1: no goal is a normal state, not an empty one to fill in. */
export function goalProgress(
  goal: SessionGoal | null,
  done: { minutes: number; pages: number },
): GoalProgress {
  if (!goal) return { goal: null, done, reached: false, key: null, params: {} }
  const reached = goal.unit === 'minutes' ? done.minutes >= goal.amount : done.pages >= goal.amount
  const current = goal.unit === 'minutes' ? done.minutes : done.pages
  return {
    goal,
    done,
    reached,
    key: reached ? 'l7b.sessions.goalReached' : 'l7b.sessions.goalProgress',
    params: { current: String(current), target: String(goal.amount), unit: goal.unit },
  }
}

/** Rule 2: editable at any time, and an amount that is not a positive number is refused rather than stored. */
export function setGoal(current: SessionGoal | null, next: SessionGoal | null): SessionGoal | null {
  if (!next) return null
  if (!Number.isFinite(next.amount) || next.amount <= 0) return current
  return { unit: next.unit, amount: Math.round(next.amount) }
}
