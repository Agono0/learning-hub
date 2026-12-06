/**
 * The contrast level the person chose (ACC-022), read as a level the theme checks understand.
 *
 * Settings > Appearance writes `appearance.contrast-level`; the palette marks under the theme
 * picker check every palette against it. This hook is the one place the stored value is read and
 * normalised, so a stored string nobody recognises falls back to the default level instead of
 * reaching a threshold lookup.
 */
import { normalizeContrastLevel } from '@learning-hub/core/settings/theme-compliance'
import type { ContrastLevel } from '@learning-hub/core/settings/theme-compliance'
import { useStoredSetting } from '@/lib/settings-store'

export function useContrastLevel(): ContrastLevel {
  return normalizeContrastLevel(
    useStoredSetting<string>('appearance.contrast-level'),
  ) as ContrastLevel
}
