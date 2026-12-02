/**
 * Prompt history and reset (spec 18.60 NDG-007). What was dismissed, and one place to turn it back on.
 */

import { PROMPT_TYPES, type PromptType } from './policy'

export interface PromptHistoryEntry {
  type: PromptType
  /** Dismissed forever, so it appears in the settings list with a Turn on again action. */
  dismissedForever: boolean
  lastShownAt: number | null
}

/** Rule 1: every type appears, including the ones never dismissed, so the list is a full picture. */
export function promptHistory(state: {
  dismissedForever: readonly PromptType[]
  lastShown: Partial<Record<PromptType, number>>
}): PromptHistoryEntry[] {
  return PROMPT_TYPES.map((type) => ({
    type,
    dismissedForever: state.dismissedForever.includes(type),
    lastShownAt: state.lastShown[type] ?? null,
  }))
}

/** Rule 3: turning one type back on leaves the others alone. */
export function resetType(dismissed: readonly PromptType[], type: PromptType): PromptType[] {
  return dismissed.filter((t) => t !== type)
}

/** Rule 2: reset all. Rule 4: this is local state; nothing here reaches a server. */
export function resetAll(): PromptType[] {
  return []
}
