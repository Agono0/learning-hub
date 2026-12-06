'use client'

/**
 * Home-screen widget bridge — the webview side of the Android widget.
 *
 * The widget itself is native (an `AppWidgetProvider` drawing `RemoteViews`; see
 * `gen/android/.../StudyWidgetProvider.kt`). Tauri gives a webview, not a home-screen surface, so
 * none of this can be done from the web layer: what the web layer owns is the CONFIG (the settings
 * page) and the DATA (a snapshot published from the dashboard), and this module is the seam that
 * hands both to the shell.
 *
 * Every call resolves to `null` off Android, and the settings page turns that into a plain sentence
 * about the platform rather than a spinner that never finishes. The commands are the Rust wrappers
 * in `apps/native/src-tauri/src/widget.rs`, which forward to the Kotlin `StudyWidgetPlugin`.
 */

import { isTauri } from '@/lib/transport'
import { normalizeWidgetConfig, type WidgetConfig } from './widget-config'
import type { WidgetSnapshot } from './widget-snapshot'

/** Which host this bundle is running in, as far as home-screen widgets are concerned. */
export type HomeWidgetPlatform = 'android' | 'ios' | 'windows' | 'web'

/**
 * The host, from the user agent the native shells present. Tauri's Windows webview and its Android
 * webview are the same bundle, so the user agent is the only thing that tells them apart here.
 */
export function homeWidgetPlatform(): HomeWidgetPlatform {
  if (!isTauri || typeof navigator === 'undefined') return 'web'
  if (/android/i.test(navigator.userAgent)) return 'android'
  if (/iphone|ipad|ipod/i.test(navigator.userAgent)) return 'ios'
  return 'windows'
}

/**
 * True only where a widget can actually be placed today. iOS has the extension written but no
 * Xcode target built into this repo yet, and Windows 11's widget board needs an MSIX package this
 * app does not ship (docs/native/widgets.md has the per-platform evidence).
 */
export function homeWidgetsSupported(): boolean {
  return homeWidgetPlatform() === 'android'
}

/** What the shell reports about the widgets on this device. */
export interface HomeWidgetStatus {
  /** How many of this app's widgets are on the home screen right now (0 is normal). */
  placed: number
  /** ISO instant of the last snapshot the app published, or `null` when it never has. */
  lastPublishedAt: string | null
  /** The config the widget is actually rendering with — the shell's copy, not the page's draft. */
  config: WidgetConfig
}

interface RawStatus {
  placed?: unknown
  lastPublishedAt?: unknown
  config?: unknown
}

async function invokeWidget<T>(command: string, args?: Record<string, unknown>): Promise<T | null> {
  if (!homeWidgetsSupported()) return null
  try {
    const { invoke } = await import('@tauri-apps/api/core')
    return await invoke<T>(command, args)
  } catch {
    return null
  }
}

/**
 * Read the shell's state: how many widgets are placed, when the app last published, and the config
 * they are rendering. `null` means the shell could not answer (not Android, or an older shell that
 * predates the plugin) — never a made-up zero.
 */
export async function readHomeWidgetStatus(): Promise<HomeWidgetStatus | null> {
  const raw = await invokeWidget<RawStatus>('widget_status')
  if (!raw) return null
  const placed = typeof raw.placed === 'number' && raw.placed > 0 ? Math.floor(raw.placed) : 0
  const lastPublishedAt = typeof raw.lastPublishedAt === 'string' ? raw.lastPublishedAt : null
  return { placed, lastPublishedAt, config: normalizeWidgetConfig(raw.config) }
}

/**
 * Save the config and repaint every placed widget. Returns the config the shell stored (normalized
 * on this side first, so the widget and the page agree on what was saved), or `null` when the write
 * failed — the page must say so rather than showing the new values as saved.
 */
export async function saveHomeWidgetConfig(config: WidgetConfig): Promise<WidgetConfig | null> {
  const normalized = normalizeWidgetConfig(config)
  // The blobs cross the bridge as JSON strings: both sides already speak JSON, and a string is the
  // one shape the plugin channel carries without a schema on the Kotlin side.
  const saved = await invokeWidget<{ config?: unknown }>('widget_save_config', {
    configJson: JSON.stringify(normalized),
  })
  if (!saved) return null
  return normalizeWidgetConfig(saved.config ?? normalized)
}

/**
 * Hand the shell a fresh snapshot and repaint. Returns how many widgets repainted, or `null` when
 * the shell could not take it. A snapshot that fails to publish is not an error the learner needs
 * to see mid-session; the next dashboard load publishes again, and the widget shows its own
 * last-synced age in the meantime.
 */
export async function publishHomeWidgetSnapshot(snapshot: WidgetSnapshot): Promise<number | null> {
  const result = await invokeWidget<{ placed?: unknown }>('widget_publish', {
    snapshotJson: JSON.stringify(snapshot),
  })
  if (!result) return null
  return typeof result.placed === 'number' && result.placed > 0 ? Math.floor(result.placed) : 0
}

/** What came of asking the launcher to place a widget without leaving the app. */
export type HomeWidgetPinOutcome = 'requested' | 'unsupported' | 'failed'

/**
 * Ask the launcher to place a widget (Android 8+ `requestPinAppWidget`). The launcher draws its own
 * confirmation, so `requested` means the prompt was shown, not that a widget exists — the caller
 * re-reads {@link readHomeWidgetStatus} after the app comes back to the foreground.
 */
export async function requestHomeWidgetPin(): Promise<HomeWidgetPinOutcome> {
  if (!homeWidgetsSupported()) return 'unsupported'
  const result = await invokeWidget<{ requested?: unknown; reason?: unknown }>('widget_request_pin')
  if (!result) return 'failed'
  if (result.requested === true) return 'requested'
  return result.reason === 'unsupported' ? 'unsupported' : 'failed'
}
