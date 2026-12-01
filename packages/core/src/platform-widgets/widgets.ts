/**
 * @file widgets.ts
 * @description Home-screen widget rules: content, staleness, refresh, privacy, taps and lifecycle
 * (spec 25, PLAT-210, PLAT-211, PLAT-594..600).
 *
 * Pure, no I/O. Widgets show due and overdue reminders read-only, with a tap opening the item
 * (PLAT-210 rule 1). Android and iOS content and behavior mirror (PLAT-211 rule 1). Lock screen
 * widgets are out of scope for v1 (PLAT-211 rule 3).
 */

/** Content older than this shows its age (PLAT-594 rule 1, PLAT-211 rule 2; proposal). */
export const WIDGET_STALE_MS = 60 * 60 * 1000

/** Supported widget sizes: the two smallest standard sizes (PLAT-210 rule 4, proposal). */
export const WIDGET_SIZES = ['small', 'medium'] as const
export type WidgetSize = (typeof WIDGET_SIZES)[number]

/**
 * What a widget body renders. Signed out shows a sign-in prompt, never stale personal data
 * (PLAT-210 rule 3). Hidden content never appears (PLAT-211 rule 4). The smallest size degrades
 * to the single most important element (PLAT-599 rule 2).
 */
export type WidgetBody =
  | { kind: 'sign-in-prompt' }
  | { kind: 'due-list'; itemIds: string[]; truncated: boolean }
  | { kind: 'single-item'; itemId: string }

export function planWidgetBody(
  signedIn: boolean,
  visibleItemIds: readonly string[],
  size: WidgetSize,
): WidgetBody {
  if (!signedIn) return { kind: 'sign-in-prompt' }
  if (size === 'small' && visibleItemIds.length > 0) {
    return { kind: 'single-item', itemId: visibleItemIds[0] }
  }
  const cap = size === 'small' ? 1 : 4
  return {
    kind: 'due-list',
    itemIds: visibleItemIds.slice(0, cap),
    truncated: visibleItemIds.length > cap,
  }
}

/**
 * Staleness: content older than the threshold carries a last-updated label (PLAT-594 rule 1) and
 * date-bound content hides when stale so nothing misleads (rule 2). A tap on stale content opens
 * the app, which refreshes (rule 4).
 */
export function widgetShowsAge(snapshotAt: number, now: number): boolean {
  if (!Number.isFinite(snapshotAt) || !Number.isFinite(now) || now < snapshotAt) return false
  return now - snapshotAt > WIDGET_STALE_MS
}

export function dateBoundItemVisible(snapshotAt: number, now: number): boolean {
  return !widgetShowsAge(snapshotAt, now)
}

/**
 * Refresh decisions (PLAT-210 rule 2, PLAT-596). Sync and app open always refresh (PLAT-596
 * rule 3). Budget exhaustion degrades to labeled staleness, never a blank widget (rule 2).
 */
export type WidgetRefreshReason = 'sync' | 'app-open' | 'system-interval'

export function shouldRefreshWidget(
  reason: WidgetRefreshReason,
  budgetExhausted: boolean,
): boolean {
  if (reason === 'sync' || reason === 'app-open') return true
  return !budgetExhausted
}

/**
 * Lock privacy: lock-visible widgets follow the notification privacy setting (PLAT-595 rule 1);
 * hidden mode shows counts or nothing, never content (rule 2); updates pause while the app lock
 * is engaged and resume when it clears (rules 3 and 4).
 */
export function widgetContentAllowed(
  privacyMode: 'full' | 'sender-only' | 'hidden',
  appLocked: boolean,
): 'content' | 'counts-only' | 'nothing' {
  if (appLocked) return 'nothing'
  if (privacyMode === 'hidden') return 'counts-only'
  return 'content'
}

export function widgetRefreshPaused(appLocked: boolean): boolean {
  return appLocked
}

/** Where a widget tap lands (PLAT-597): the deep-link pipeline, fallback, or the locked queue. */
export type WidgetTapRoute =
  | { kind: 'open-item'; itemId: string }
  | { kind: 'not-found-fallback' }
  | { kind: 'queue-until-unlock' }

export function routeWidgetTap(
  item: { exists: boolean; itemId: string },
  appLocked: boolean,
): WidgetTapRoute {
  if (appLocked) return { kind: 'queue-until-unlock' }
  if (!item.exists) return { kind: 'not-found-fallback' }
  return { kind: 'open-item', itemId: item.itemId }
}

/**
 * Lifecycle (PLAT-598): removal stops refreshes within one cycle (rule 1); re-adding starts fresh
 * with current data, never a restored stale snapshot (rule 2).
 */
export function widgetOnRemoved(): 'stop-within-one-cycle' {
  return 'stop-within-one-cycle'
}

export function widgetSnapshotForReadd(): null {
  return null
}

/**
 * Timeline failures (PLAT-600): a failure falls back to the last good snapshot with the stale
 * label (rule 1); three failures in a row pause refresh until the next app open (rule 2); a
 * widget that can never render shows a configure prompt instead of an error loop (rule 4).
 */
export const WIDGET_FAILURE_PAUSE_THRESHOLD = 3

export type WidgetRenderFallback =
  'last-good-stale-labeled' | 'paused-until-app-open' | 'configure-prompt'

export function widgetRenderFallback(
  consecutiveFailures: number,
  configValid: boolean,
): WidgetRenderFallback {
  if (!configValid) return 'configure-prompt'
  if (consecutiveFailures >= WIDGET_FAILURE_PAUSE_THRESHOLD) return 'paused-until-app-open'
  return 'last-good-stale-labeled'
}
