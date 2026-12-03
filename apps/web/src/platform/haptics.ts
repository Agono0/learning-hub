'use client'

/**
 * Haptic feedback (native shells and mobile web). The Tauri haptics plugin is wired in
 * Rust; on web browsers supporting the HTML5 Vibration API, navigator.vibrate provides
 * instant tactile feedback for card grading, hypercorrections, and milestones.
 *
 * Opt-out invariant (calm by default): every helper becomes a no-op while
 * disabled. The flag persists in user_settings.haptics_enabled (migration 027)
 * and is applied at boot from the settings load (ThemeSync path).
 */
import { isTauri } from '@/lib/transport'
import {
  DEFAULT_HAPTIC_INTENSITY,
  hapticPatternFor,
  resolveHapticIntensity,
  type HapticEvent,
  type HapticIntensity,
  type HapticPattern,
  type ImpactStyle,
} from './haptic-patterns'

/** Master switch; defaults to the shipped always-on behavior until settings load. */
let enabled = true

/** How strong the reader wants every haptic; the default is the shipped feel (spec 16.24 HFB-001). */
let intensity: HapticIntensity = DEFAULT_HAPTIC_INTENSITY

/** Apply the persisted user_settings.haptics_enabled value at boot. */
export function setHapticsEnabled(value: boolean): void {
  enabled = value
}

/** Current flag — exported for tests and settings UI state reflection. */
export function hapticsEnabled(): boolean {
  return enabled
}

/** Apply the persisted intensity, or the default when the stored value is not one of the three. */
export function setHapticIntensity(value: unknown): void {
  intensity = resolveHapticIntensity(value)
}

/** Current intensity — exported for tests and settings UI state reflection. */
export function hapticIntensity(): HapticIntensity {
  return intensity
}

function webVibrate(pattern: number | number[]): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern)
    } catch {
      // Ignore vibration errors if blocked by permissions
    }
  }
}

/** Web fallback durations per style, kept where the platform layer can read them. */
const IMPACT_MS: Record<ImpactStyle, number> = { light: 12, medium: 25, heavy: 50 }

async function impact(style: ImpactStyle): Promise<void> {
  if (!enabled) return
  if (isTauri) {
    try {
      const { invoke } = await import('@tauri-apps/api/core')
      await invoke('plugin:haptics|impact', { style })
      return
    } catch {
      // Plugin absent (desktop) or unsupported device — fallback to web vibrate
    }
  }
  webVibrate(IMPACT_MS[style])
}

/** Plays one pattern at the current intensity, on the native shell or in the browser. */
async function play(pattern: HapticPattern): Promise<void> {
  if (!enabled) return
  if (pattern.kind === 'impact') {
    await impact(pattern.style)
    return
  }
  if (isTauri) {
    try {
      const { invoke } = await import('@tauri-apps/api/core')
      await invoke('plugin:haptics|vibrate', pattern.pattern)
      return
    } catch {
      // Plugin absent (desktop) or unsupported device — fall back to the web vibration API.
    }
  }
  webVibrate(pattern.pattern)
}

/** Fires the pattern the map gives an event (spec 16.24 HFB-001). */
export function hapticForEvent(event: HapticEvent): void {
  void play(hapticPatternFor(event, intensity))
}

/** Feather tick (12ms) — correct answers, check-ins. */
export function hapticLight(): void {
  void play(hapticPatternFor('selection', intensity))
}

/** Confident tap (25ms) — grade buttons, unlocks. */
export function hapticMedium(): void {
  void play(hapticPatternFor('success', intensity))
}

/** Milestone feedback (50ms) — achievement unlock, session complete. */
export function hapticHeavy(): void {
  void play({ kind: 'impact', style: intensity === 'light' ? 'medium' : 'heavy' })
}

/** A row selected or a value changed by the reader. */
export function hapticSelection(): void {
  hapticForEvent('selection')
}

/** A dragged item snapping into place. */
export function hapticDragSnap(): void {
  hapticForEvent('drag-snap')
}

/** Something finished that the reader was waiting for. */
export function hapticSuccess(): void {
  hapticForEvent('success')
}

/** Pattern buzz — streak lost, friction gate fired, incorrect answer. */
export function hapticWarning(): void {
  hapticForEvent('warning')
}

/** Double subtle tap — hypercorrection high-confidence error alert (Metcalfe 2017). */
export function hapticHypercorrection(): void {
  hapticForEvent('error')
}

/** Gentle rhythm pulse — friction gate breathing guidance. */
export function hapticBreathe(): void {
  if (!enabled) return
  if (isTauri) {
    try {
      void import('@tauri-apps/api/core').then(({ invoke }) =>
        invoke('plugin:haptics|vibrate', [20, 100, 20, 100, 30]).catch(() => {}),
      )
      return
    } catch {
      /* ignore */
    }
  }
  webVibrate([20, 100, 20, 100, 30])
}
