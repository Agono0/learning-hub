/**
 * Device names: the display-safe cleanup and the vocabulary it needs, with no schema and no `zod`.
 *
 * Why this is its own module: `types.ts` holds the zod schemas for the discovery contracts, and
 * `packages/core/src/local-sync/settings.ts` needs only `normalizeDeviceName` - a string function.
 * Importing it from `identity.ts` (which imports a schema) or from `types.ts` put zod, 443 KB of it,
 * into the eager graph of every route that reads a setting (`/settings/updates` was 150 KB of zod for
 * a page that shows a version list). Nothing here imports anything, so it can be reached from a
 * settings module without dragging a validator along.
 */

/** Every runtime Learning HUB ships to. Mirrors the native and web targets, and `DEVICE_PLATFORMS`. */
export type DevicePlatform = 'web' | 'windows' | 'android' | 'macos' | 'linux' | 'ios'

export const DEVICE_NAME_MAX_LENGTH = 64

const DEFAULT_NAMES: Record<DevicePlatform, string> = {
  web: 'Learning HUB on the web',
  windows: 'Windows device',
  android: 'Android device',
  macos: 'Mac device',
  linux: 'Linux device',
  ios: 'iPhone or iPad',
}

/** Control characters, zero-width characters and bidi overrides. */
const INVISIBLE_AND_CONTROL = /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060\ufeff]/g

/**
 * Returns a display-safe device name. An empty or invisible-only name falls back to the platform
 * default so the picker never shows a blank row, and the length is clamped by code point rather than
 * by UTF-16 unit so an emoji name is not cut in half.
 */
export function normalizeDeviceName(input: string, platform: DevicePlatform): string {
  const cleaned = input
    .normalize('NFKC')
    .replace(INVISIBLE_AND_CONTROL, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (cleaned.length === 0) return DEFAULT_NAMES[platform]
  const points = Array.from(cleaned)
  if (points.length <= DEVICE_NAME_MAX_LENGTH) return cleaned
  return points.slice(0, DEVICE_NAME_MAX_LENGTH).join('').trim()
}
