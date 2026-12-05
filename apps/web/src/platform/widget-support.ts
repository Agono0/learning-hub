/**
 * What the settings page says about home-screen widgets on each host, in catalog keys.
 *
 * The page only offers controls where a widget can actually be placed (Android today, see
 * `homeWidgetsSupported` in `./widgets`). On every other host it shows one notice instead of a
 * disabled editor: a disabled Save or Add button reads as a broken feature, and the member cannot
 * tell whether to wait or to go elsewhere. This module is the single place that decides which
 * notice a host gets, so the page and its tests cannot disagree.
 *
 * Pure on purpose: no window, no Tauri, no navigator. The caller passes the host it detected.
 */

import type { HomeWidgetPlatform } from './widgets'

/** The keys one notice is built from. Every key must exist in both locales (see the widget-support test). */
export interface WidgetSupportNotice {
  platform: Exclude<HomeWidgetPlatform, 'android'>
  titleKey: 'widgets.unsupported.title'
  bodyKey: 'widgets.unsupported.windows' | 'widgets.unsupported.ios' | 'widgets.unsupported.web'
  nextKey: 'widgets.unsupported.next'
  worksKey: 'widgets.unsupported.works'
}

/**
 * The notice for a host, or `null` when the host can place a widget and the page should show the
 * editor. `null` is the only answer for Android; every other host gets a notice, never an editor.
 */
export function widgetSupportNotice(platform: HomeWidgetPlatform): WidgetSupportNotice | null {
  if (platform === 'android') return null
  const bodyKey =
    platform === 'windows'
      ? 'widgets.unsupported.windows'
      : platform === 'ios'
        ? 'widgets.unsupported.ios'
        : 'widgets.unsupported.web'
  return {
    platform,
    titleKey: 'widgets.unsupported.title',
    bodyKey,
    nextKey: 'widgets.unsupported.next',
    worksKey: 'widgets.unsupported.works',
  }
}
