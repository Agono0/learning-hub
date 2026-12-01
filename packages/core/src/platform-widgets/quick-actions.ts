/**
 * @file quick-actions.ts
 * @description Home-screen quick actions (spec 25, PLAT-212, PLAT-601).
 *
 * Pure, no I/O. The same three actions exist on Android and iOS: new item, search, due today
 * (PLAT-212 rule 1, proposal). Actions open the app directly into the flow (rule 2). Labels are
 * static; no dynamic counts or titles ever (rule 3).
 */

export type QuickAction = 'new-item' | 'search' | 'due-today'

export const QUICK_ACTIONS: readonly QuickAction[] = ['new-item', 'search', 'due-today']

/**
 * Where a quick action lands. Signed out, every action opens sign-in first and continues after
 * (PLAT-212 rule 4). A locked app routes through unlock (PLAT-601 rule 2). Unavailable features
 * hide their action instead of erroring (PLAT-601 rule 1).
 */
export type QuickActionRoute =
  | { kind: 'flow'; action: QuickAction }
  | { kind: 'sign-in-first'; action: QuickAction }
  | { kind: 'unlock-first'; action: QuickAction }
  | { kind: 'hidden' }

export function routeQuickAction(
  action: QuickAction,
  state: { signedIn: boolean; appLocked: boolean; featureAvailable: boolean },
): QuickActionRoute {
  if (!state.featureAvailable) return { kind: 'hidden' }
  if (!state.signedIn) return { kind: 'sign-in-first', action }
  if (state.appLocked) return { kind: 'unlock-first', action }
  return { kind: 'flow', action }
}

/**
 * Whether a label may carry dynamic content. Never: labels are static strings so no counts or
 * titles leak (PLAT-212 rule 3). Dynamic quick actions rebuild on every launch to avoid staleness
 * (PLAT-601 rule 4).
 */
export function quickActionLabelDynamic(): false {
  return false
}

export function rebuildDynamicActionsOnLaunch(): true {
  return true
}
