/**
 * Learning HUB — focus return and history (KLM-005).
 *
 * Opening a panel, a dialog or a page moves focus; closing it must put focus
 * back where it came from, and a close with nothing on the stack must land on
 * the page's own start rather than on a removed node.
 *
 * Owner note: `packages/core/src/platform-input/focus.ts` owns the tab order,
 * the modal focus plan and the rule that a focus ring is never removed;
 * `packages/core/src/designer/panel-focus.ts` is the designer's own scoped
 * version of this idea. This module is the general stack those two lack.
 */

export interface FocusEntry {
  /** Stable id of the element focus came from. */
  id: string
  /** Catalog key naming where it came from, for the history list. */
  labelKey: string
}

export interface FocusStack {
  entries: readonly FocusEntry[]
}

export const EMPTY_FOCUS_STACK: FocusStack = { entries: [] }

export interface FocusResult {
  stack: FocusStack
  /** Element id to focus now, or undefined when there is nothing to return to. */
  focusId?: string
  /** Catalog key when the fallback was used instead of a real return. */
  fallbackKey?: string
}

/** Records where focus came from before moving it. */
export function pushFocus(stack: FocusStack, entry: FocusEntry): FocusStack {
  return { entries: [...stack.entries, entry] }
}

/** Pops one entry and names the element to focus. */
export function popFocus(stack: FocusStack, fallbackId = 'main'): FocusResult {
  const last = stack.entries[stack.entries.length - 1]
  if (!last) {
    return { stack, focusId: fallbackId, fallbackKey: 'klm.focus.fallback' }
  }
  return { stack: { entries: stack.entries.slice(0, -1) }, focusId: last.id }
}

/** Closing everything at once, as a route change does. */
export function clearFocus(): FocusResult {
  return { stack: EMPTY_FOCUS_STACK, focusId: 'main', fallbackKey: 'klm.focus.fallback' }
}

/** The trail a reader can walk back through, most recent last. */
export function focusHistory(stack: FocusStack): string[] {
  return stack.entries.map((entry) => entry.id)
}

/** True when focus can be returned without a fallback. */
export function canReturnFocus(stack: FocusStack): boolean {
  return stack.entries.length > 0
}
