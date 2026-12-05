'use client'

/**
 * GPU acceleration for the Android WebView — the webview side of
 * Settings → Appearance → "GPU acceleration (pre-rendered scrolling)".
 *
 * What the switch can honestly control (see `GpuAccelerationPlugin.kt` for the
 * reading that established it): an Android WebView in a normal activity is
 * already hardware accelerated, so the real, per-view, runtime-reversible levers
 * are `WebSettings.setOffscreenPreRaster` (off by default, so turning it on is
 * the actual change) and `View.setLayerType` (hardware path when on, a software
 * layer when off). Chromium's GPU rasterisation and blocklist have no
 * app-facing switch. Both levers are applied by the Kotlin plugin through the
 * `gpu_android_apply` command, immediately, with no reload.
 *
 * Everything here is a no-op off the Android shell: the stored preference still
 * persists and the row still reads it, but there is no WebView to change.
 */
import { isTauri } from '@/lib/transport'
import { SETTINGS_CHANGED_EVENT, readStoredSetting } from '@/lib/settings-store'

/** The setting this module applies (registry: `packages/core/src/settings/registry.ts`). */
export const GPU_ACCELERATION_SETTING = 'appearance.gpu-acceleration'

/** What the native side reports back after applying the preference. */
export interface GpuAccelerationState {
  /** The value that was requested. */
  enabled: boolean
  /** `WebSettings.getOffscreenPreRaster()` after the call — the runtime truth. */
  offscreenPreRaster: boolean
  /** `View.getLayerType()` after the call (0 none, 1 software, 2 hardware). */
  layerType: number
}

/** Outcome of one apply, kept honest about the three cases instead of a boolean. */
export type GpuAccelerationOutcome =
  | { status: 'applied'; state: GpuAccelerationState }
  | { status: 'unsupported' }
  | { status: 'failed'; message: string }

/** True only where the two levers exist: the Android shell. */
export function gpuAccelerationSupported(): boolean {
  return isTauri && typeof navigator !== 'undefined' && /android/i.test(navigator.userAgent)
}

/**
 * Applies `enabled` to the activity's WebView. Returns what actually landed, or
 * `unsupported` off Android, or `failed` with the native message.
 */
export async function applyGpuAcceleration(enabled: boolean): Promise<GpuAccelerationOutcome> {
  if (!gpuAccelerationSupported()) return { status: 'unsupported' }
  try {
    const { invoke } = await import('@tauri-apps/api/core')
    const state = await invoke<GpuAccelerationState>('gpu_android_apply', { enabled })
    return { status: 'applied', state }
  } catch (error) {
    return { status: 'failed', message: error instanceof Error ? error.message : String(error) }
  }
}

// ── Last outcome, so the row can tell the truth about what happened ─────────
//
// The applier (mounted once in the shell) owns every bridge call; the row only
// writes the setting and reads this. Keeping one caller means the startup apply
// and a change made on screen cannot race each other.

type OutcomeListener = (outcome: GpuAccelerationOutcome | null) => void

let lastOutcome: GpuAccelerationOutcome | null = null
const listeners = new Set<OutcomeListener>()

function recordOutcome(outcome: GpuAccelerationOutcome): GpuAccelerationOutcome {
  lastOutcome = outcome
  for (const listener of listeners) listener(outcome)
  return outcome
}

/** The most recent apply outcome, or null before the first one. */
export function gpuAccelerationOutcome(): GpuAccelerationOutcome | null {
  return lastOutcome
}

/** Subscribes to apply outcomes; returns the unsubscribe function. */
export function subscribeGpuAccelerationOutcome(listener: OutcomeListener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Forgets the recorded outcome (tests, and the applier's unmount). */
export function clearGpuAccelerationOutcome(): void {
  lastOutcome = null
  for (const listener of listeners) listener(null)
}

/**
 * Reads the stored preference and applies it — the startup path (a restart keeps
 * the choice because the value is in device storage) and the change path (every
 * write broadcasts `lh-settings-changed`).
 */
export async function syncGpuAccelerationFromStore(): Promise<GpuAccelerationOutcome> {
  const enabled = readStoredSetting<boolean>(GPU_ACCELERATION_SETTING)
  return recordOutcome(await applyGpuAcceleration(enabled))
}

/**
 * Re-applies whenever the stored value changes, in this tab or another one.
 * Returns the unsubscribe function; the caller runs the first apply itself.
 */
export function watchGpuAccelerationSetting(): () => void {
  if (typeof window === 'undefined') return () => {}
  const onChange = () => {
    void syncGpuAccelerationFromStore()
  }
  window.addEventListener(SETTINGS_CHANGED_EVENT, onChange)
  window.addEventListener('storage', onChange)
  return () => {
    window.removeEventListener(SETTINGS_CHANGED_EVENT, onChange)
    window.removeEventListener('storage', onChange)
  }
}
