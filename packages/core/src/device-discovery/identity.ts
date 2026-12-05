/**
 * Device naming and fingerprints.
 *
 * Names are user-facing and arrive from another machine, so they are cleaned
 * before they are shown or stored: control characters, bidi overrides and
 * zero-width characters are removed and the length is clamped by code point.
 */
import { DEVICE_NAME_MAX_LENGTH, deviceIdSchema, type DevicePlatform } from './types'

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
 * Returns a display-safe device name. An empty or invisible-only name falls
 * back to the platform default so the picker never shows a blank row.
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

export function isValidDeviceId(value: unknown): boolean {
  return deviceIdSchema.safeParse(value).success
}

function base64Url(bytes: Uint8Array): string {
  let binary = ''
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]!)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/**
 * Short, stable fingerprint of a device public key, used to confirm that the
 * key a peer presents during pairing is the one the user compared. The key
 * itself comes from the existing identity module; this only summarizes it.
 */
export async function fingerprintPublicKey(publicKey: string): Promise<string> {
  const subtle = globalThis.crypto?.subtle
  if (!subtle) throw new Error('WebCrypto unavailable in this runtime')
  const key = publicKey.trim()
  if (key.length === 0) throw new Error('a public key is required to fingerprint a device')
  const digest = await subtle.digest('SHA-256', new TextEncoder().encode(key))
  return base64Url(new Uint8Array(digest)).slice(0, 22)
}
