/**
 * Browser helpers around the core share-link format. The core module owns the
 * format and its validation; this file only adds the current origin, the
 * clipboard and the local invite secret.
 */
import {
  buildShareLink,
  parseShareTarget,
  type ParsedShareTarget,
} from '@learning-hub/core/share-channels'
import { writeClipboardText } from './clipboard'

/** The app origin, or null in a native webview (which has no http origin). */
export function appOrigin(): string | null {
  if (typeof window === 'undefined') return null
  const origin = window.location.origin
  return origin.startsWith('https://') || origin.startsWith('http://') ? origin : null
}

/** A share link for this app origin, or null when links cannot be built here. */
export function shareLinkFor(parts: {
  channelId: string
  hostBaseUrl?: string
  inviteToken?: string
}): string | null {
  const origin = appOrigin()
  if (!origin) return null
  try {
    return buildShareLink({ origin, ...parts })
  } catch {
    return null
  }
}

/**
 * Plain-text copy (spec 25/12 PLAT-173): the guarded write in `./clipboard`, which tries the async
 * clipboard API and falls back to a hidden textarea where it is denied or missing. Returns whether
 * the text really reached the clipboard, so callers can say so instead of failing silently.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  return writeClipboardText(text)
}

const SECRET_PREFIX = 'lh-share-invite-secret:'

/** Creator-side invite secret for a channel. Never leaves this device. */
export function readInviteSecret(channelId: string): string | null {
  try {
    return window.localStorage.getItem(SECRET_PREFIX + channelId)
  } catch {
    return null
  }
}

export function writeInviteSecret(channelId: string, secret: string): void {
  try {
    window.localStorage.setItem(SECRET_PREFIX + channelId, secret)
  } catch {
    /* a blocked storage just means the secret is not remembered */
  }
}

/** A fresh 32-byte hex secret. */
export function newInviteSecret(): string {
  const bytes = new Uint8Array(24)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}
