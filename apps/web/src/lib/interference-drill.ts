/**
 * The drill log for one interference drill (RPR-103): after the last item the page records what the
 * learner actually got right against the drill's own item count. Kept here so the body can be read
 * and tested without a browser, and so the total can never drift from the drill it describes.
 */
import type { Drill } from '@learning-hub/core/interference'

export type DrillLogBody = {
  action: 'drill-log'
  a: number
  b: number
  correct: number
  total: number
}

/**
 * The log body for a finished drill. `correct` is the count the page tallied, and `total` is the
 * drill's own `items.length`, never a number the caller passes in, so a logged accuracy cannot
 * exceed 100% or fall short of the drill the learner actually did.
 */
export function drillLogBody(
  drill: Pick<Drill, 'a' | 'b'> & { items: readonly unknown[] },
  correct: number,
): DrillLogBody {
  return {
    action: 'drill-log',
    a: drill.a,
    b: drill.b,
    correct,
    total: drill.items.length,
  }
}
