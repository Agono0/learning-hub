/**
 * @file index.ts
 * @description Calm-sensory rules (spec 25, PLAT-1037).
 *
 * Pure, no I/O. A stored theme preference is normalized to a valid one whatever junk is in
 * storage (rule 1); the effective dark state resolves deterministically from the preference plus
 * the system setting (rule 2); and haptics are a closed set of named intents that degrade to a
 * no-op on a device without vibration (rules 3-4). Theme writes and haptic fires are effect-side:
 * nothing here touches storage or a device, so SSR renders neither (rule 5).
 */

/** The five preferences the app ships; `schedule` is a wall-clock window the app resolves (THM-002). */
export type ThemePreference = 'dark' | 'light' | 'system' | 'e-ink' | 'schedule'

/** One storage key holds the preference. */
export const THEME_STORAGE_KEY = 'lh-theme'

/** Junk in storage falls back to the shipped default, which is dark. */
export const DEFAULT_THEME_PREFERENCE: ThemePreference = 'dark'

/** The closed haptic vocabulary, by intent rather than by vibration pattern. */
export const HAPTIC_INTENTS = [
  'breathe',
  'heavy',
  'hypercorrection',
  'light',
  'medium',
  'warning',
] as const

export type HapticIntent = (typeof HAPTIC_INTENTS)[number]

/** Normalize a stored value: a known preference passes, anything else is the default (rule 1). */
export function normalizeThemePreference(raw: string | null | undefined): ThemePreference {
  if (
    raw === 'light' ||
    raw === 'system' ||
    raw === 'e-ink' ||
    raw === 'dark' ||
    raw === 'schedule'
  )
    return raw
  return DEFAULT_THEME_PREFERENCE
}

/** Resolve the effective dark state from the preference and the system setting (rule 2). */
export function resolveIsDark(
  pref: ThemePreference,
  systemPrefersDark = false,
  /** What the schedule says now; the app reads it from its schedule store (THM-002). */
  scheduledDark?: boolean,
): boolean {
  if (pref === 'e-ink') return false
  if (pref === 'dark') return true
  if (pref === 'light') return false
  if (pref === 'schedule') return scheduledDark ?? systemPrefersDark
  return systemPrefersDark
}

/** The exported helper name for an intent: the vocabulary is callable, so call sites stay named. */
export function hapticHelperName(intent: HapticIntent): string {
  return `haptic${intent.charAt(0).toUpperCase()}${intent.slice(1)}`
}

/** A haptic fires only when it is enabled and the device supports it; otherwise a no-op (rule 4). */
export function firesHaptic(enabled: boolean, supported: boolean): boolean {
  return enabled && supported
}
