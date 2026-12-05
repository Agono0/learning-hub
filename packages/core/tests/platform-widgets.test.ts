import { describe, expect, it } from 'vitest'
import {
  HAPTIC_EVENTS,
  QUICK_ACTIONS,
  WIDGET_FAILURE_PAUSE_THRESHOLD,
  WIDGET_SIZES,
  WIDGET_STALE_MS,
  dateBoundItemVisible,
  hapticsEnabled,
  hapticIntensity,
  isHapticEvent,
  planWidgetBody,
  quickActionLabelDynamic,
  rebuildDynamicActionsOnLaunch,
  routeQuickAction,
  routeWidgetTap,
  shouldFireHaptic,
  shouldPlaySound,
  shouldRefreshWidget,
  widgetContentAllowed,
  widgetOnRemoved,
  widgetRefreshPaused,
  widgetRenderFallback,
  widgetShowsAge,
  widgetSnapshotForReadd,
} from '../src/platform-widgets'

describe('widgets', () => {
  it('supports the two smallest sizes (PLAT-210 rule 4)', () => {
    expect(WIDGET_SIZES).toEqual(['small', 'medium'])
  })

  it('shows a sign-in prompt when signed out, never stale data (PLAT-210 rule 3)', () => {
    expect(planWidgetBody(false, ['a', 'b'], 'medium')).toEqual({ kind: 'sign-in-prompt' })
  })

  it('degrades the smallest size to the single most important item (PLAT-599 rule 2)', () => {
    expect(planWidgetBody(true, ['a', 'b', 'c'], 'small')).toEqual({
      kind: 'single-item',
      itemId: 'a',
    })
    expect(planWidgetBody(true, ['a', 'b', 'c', 'd', 'e'], 'medium')).toEqual({
      kind: 'due-list',
      itemIds: ['a', 'b', 'c', 'd'],
      truncated: true,
    })
    expect(planWidgetBody(true, [], 'medium')).toEqual({
      kind: 'due-list',
      itemIds: [],
      truncated: false,
    })
  })

  it('labels stale content and hides date-bound items past the threshold (PLAT-594)', () => {
    const t0 = 1_000_000
    expect(widgetShowsAge(t0, t0 + WIDGET_STALE_MS)).toBe(false)
    expect(widgetShowsAge(t0, t0 + WIDGET_STALE_MS + 1)).toBe(true)
    expect(widgetShowsAge(t0, t0 - 1)).toBe(false)
    expect(dateBoundItemVisible(t0, t0 + WIDGET_STALE_MS + 1)).toBe(false)
    expect(dateBoundItemVisible(t0, t0 + 1)).toBe(true)
  })

  it('always refreshes on sync and app open, degrades on budget exhaustion (PLAT-596)', () => {
    expect(shouldRefreshWidget('sync', true)).toBe(true)
    expect(shouldRefreshWidget('app-open', true)).toBe(true)
    expect(shouldRefreshWidget('system-interval', false)).toBe(true)
    expect(shouldRefreshWidget('system-interval', true)).toBe(false)
  })

  it('follows the privacy setting and pauses under app lock (PLAT-595)', () => {
    expect(widgetContentAllowed('full', false)).toBe('content')
    expect(widgetContentAllowed('hidden', false)).toBe('counts-only')
    expect(widgetContentAllowed('full', true)).toBe('nothing')
    expect(widgetRefreshPaused(true)).toBe(true)
    expect(widgetRefreshPaused(false)).toBe(false)
  })

  it('routes taps through open, fallback or the locked queue (PLAT-597)', () => {
    expect(routeWidgetTap({ exists: true, itemId: 'x' }, false)).toEqual({
      kind: 'open-item',
      itemId: 'x',
    })
    expect(routeWidgetTap({ exists: false, itemId: 'x' }, false)).toEqual({
      kind: 'not-found-fallback',
    })
    expect(routeWidgetTap({ exists: true, itemId: 'x' }, true)).toEqual({
      kind: 'queue-until-unlock',
    })
  })

  it('stops refreshes on removal and re-adds fresh (PLAT-598)', () => {
    expect(widgetOnRemoved()).toBe('stop-within-one-cycle')
    expect(widgetSnapshotForReadd()).toBeNull()
  })

  it('falls back on timeline failures without error loops (PLAT-600)', () => {
    expect(widgetRenderFallback(0, true)).toBe('last-good-stale-labeled')
    expect(widgetRenderFallback(WIDGET_FAILURE_PAUSE_THRESHOLD, true)).toBe('paused-until-app-open')
    expect(widgetRenderFallback(0, false)).toBe('configure-prompt')
    expect(WIDGET_FAILURE_PAUSE_THRESHOLD).toBe(3)
  })
})

describe('quick actions', () => {
  it('offers the same three actions on both platforms (PLAT-212 rule 1)', () => {
    expect(QUICK_ACTIONS).toEqual(['new-item', 'search', 'due-today'])
  })

  it('routes through sign-in, unlock or the flow, and hides unavailable features', () => {
    const base = { signedIn: true, appLocked: false, featureAvailable: true }
    expect(routeQuickAction('search', base)).toEqual({ kind: 'flow', action: 'search' })
    expect(routeQuickAction('search', { ...base, signedIn: false })).toEqual({
      kind: 'sign-in-first',
      action: 'search',
    })
    expect(routeQuickAction('search', { ...base, appLocked: true })).toEqual({
      kind: 'unlock-first',
      action: 'search',
    })
    expect(routeQuickAction('search', { ...base, featureAvailable: false })).toEqual({
      kind: 'hidden',
    })
  })

  it('never puts dynamic content in labels and rebuilds dynamic actions on launch', () => {
    expect(quickActionLabelDynamic()).toBe(false)
    expect(rebuildDynamicActionsOnLaunch()).toBe(true)
  })
})

describe('haptics', () => {
  it('fires only for pairing, sync completion and destructive confirmations (PLAT-213 rule 1)', () => {
    expect(HAPTIC_EVENTS).toEqual(['pairing-success', 'sync-complete', 'destructive-confirm'])
    expect(isHapticEvent('navigation')).toBe(false)
    expect(isHapticEvent('scrolling')).toBe(false)
    expect(isHapticEvent('sync-complete')).toBe(true)
  })

  it('uses a single light intensity and respects the toggle with fallback', () => {
    expect(hapticIntensity()).toBe('light')
    expect(hapticsEnabled(true)).toBe(true)
    expect(hapticsEnabled(false)).toBe(false)
    expect(hapticsEnabled('yes')).toBe(true)
    expect(hapticsEnabled(undefined)).toBe(true)
    expect(shouldFireHaptic('sync-complete', false)).toBe(false)
    expect(shouldFireHaptic('sync-complete', true)).toBe(true)
    expect(shouldFireHaptic('toggle', true)).toBe(false)
  })

  it('stays silent on a muted device (PLAT-213 rule 3)', () => {
    expect(shouldPlaySound(true)).toBe(false)
    expect(shouldPlaySound(false)).toBe(true)
  })
})
