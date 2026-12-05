/**
 * The assistant in young members mode (COL-903).
 * Off by default. When owners turn it on, safety filtering applies. Texts are never stored.
 */
import { filterContentSafety } from '../online'

export function assistantAllowed(input: { youngMode: boolean; ownerTurnedOn: boolean }): boolean {
  if (!input.youngMode) return true
  return input.ownerTurnedOn
}

/** Requests and answers are filtered when the assistant is on in the mode. */
export function filterAssistantText(text: string): { clean: string; isClean: boolean } {
  return filterContentSafety(text)
}

/** Saved answers need an editor review before members see them. */
export function savedAnswerVisibleToMembers(answer: { reviewedBy: string | null }): boolean {
  return answer.reviewedBy !== null
}

export interface AssistantUseCounter {
  count: number
}

/**
 * Owners see counts of assistant use. The text of a request is not part of the counter,
 * and free text is not kept beyond the session.
 */
export function recordAssistantUse(counter: AssistantUseCounter): AssistantUseCounter {
  return { count: counter.count + 1 }
}
