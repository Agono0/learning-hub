/**
 * What the share sheet does after a save that is more than the text (CAP-11).
 *
 * 1. The notification. `captureNotification` builds the one payload the sheet shows through the
 *    service worker: a count line for waiting captures, a reason-only line for a failure, never the
 *    capture text, never an image. The tag is fixed per kind, so a second waiting capture replaces the
 *    notice and updates its count instead of stacking. The tap target carries the item id as the
 *    `target` query parameter and nothing else. `showCaptureNotification` shows it only when
 *    permission is already granted; it never asks.
 * 2. The shared file. The share target route holds the bytes; `queueSharedFile` reads them and puts
 *    them on the outbox path behind the capture, so the attachment is sent once the capture has
 *    landed and is retried like any other outbox row.
 */
import { enqueueCapture, type OutboxStore } from '@learning-hub/core/capture'
import {
  failedNotification,
  lockScreenThumbnail,
  notificationTap,
  waitingNotification,
} from '@learning-hub/core/capture/share-privacy'
import type { Translator } from '@learning-hub/core/i18n'
import { buildDeepLink } from '@learning-hub/core/notification-center/gate'
import {
  channelPref,
  deliverViaOs,
  parseNotificationPrefs,
} from '@learning-hub/core/notification-center'
import { OUTBOX_ACCOUNT } from '@/lib/capture-outbox-store'
import { apiGet, hubFetch } from '@/lib/transport'
import './lib-lane-catalogs'

export const ATTACHMENT_PATH = '/api/capture/attachments'
const HANDOFF_FILE_PATH = '/capture/share-target'

/** The tags are fixed so the same kind of notice replaces itself. */
export const WAITING_TAG = 'lh-capture-waiting'
export const FAILED_TAG = 'lh-capture-failed'

export interface CaptureNotification {
  title: string
  options: {
    body: string
    tag: string
    icon: string
    badge: string
    renotify: boolean
    data: { url: string }
  }
}

/** The tap URL: the inbox with the item selected, the id as the only query parameter. */
export function captureTapUrl(itemId: string | null): string {
  if (itemId === null || itemId === '') return buildDeepLink('capture_waiting')
  return buildDeepLink('capture_waiting', notificationTap(itemId).selectedItemId)
}

/**
 * The notification for the sheet's outbox, or null when nothing is waiting or failed. A failure
 * wins over a count: it is the one that needs the person. The body is built from a count or a fixed
 * reason, so the capture text has no way in. The words come from the a16-capture-accessibility lane
 * through the caller's translator (S22); the waiting key carries a plural, which
 * capture.share.waiting does not.
 */
export function captureNotification(
  input: {
    waiting: number
    failedReason: string | null
    itemId: string | null
  },
  t: Translator['t'],
): CaptureNotification | null {
  const failure = input.failedReason === null ? null : failedNotification(input.failedReason)
  const waiting = waitingNotification(input.waiting)
  if (failure === null && waiting.count === 0) return null
  const body =
    failure !== null
      ? t('capture.a11y.notify.failed', { reason: failure.reason })
      : t('capture.a11y.notify.waiting', { count: waiting.count })
  // The lock screen never carries a picture, whatever the payload held.
  void lockScreenThumbnail()
  return {
    title: t('capture.a11y.notify.title'),
    options: {
      body,
      tag: failure !== null ? FAILED_TAG : WAITING_TAG,
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      renotify: false,
      data: { url: captureTapUrl(input.itemId) },
    },
  }
}

/** The tag for the held-mail notice, so a second held message replaces the first. */
export const HELD_TAG = 'lh-capture-held'

/**
 * The held-mail notice (CAP-21): the panel's own sentence, which already carries the count and the
 * reason, and never a message. The tap opens the inbox, where the held list lives.
 */
export function heldMailNotification(payload: {
  count: number
  title: string
}): CaptureNotification {
  return {
    title: payload.title,
    options: {
      body: '',
      tag: HELD_TAG,
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      renotify: true,
      data: { url: buildDeepLink('capture_waiting') },
    },
  }
}

/**
 * Shows the notification through the worker. Nothing happens unless notification permission is
 * already granted: this never prompts. Resolves whether a notification was shown.
 */
/** The notification-centre channel a capture notice belongs to. */
export const CAPTURE_CHANNEL = 'capture_waiting'

/**
 * Whether the person's own notification settings let this channel reach the OS. The centre's switch
 * and the per-channel `viaOs` both win over the browser permission: a channel they turned off never
 * shows. A settings read that fails falls back to the channel's default (on, through the OS), so an
 * offline device is not silently muted.
 */
async function channelAllowsOs(): Promise<boolean> {
  try {
    const res = await apiGet<{ prefs: unknown }>('/api/notifications/prefs')
    const prefs = parseNotificationPrefs(res?.prefs)
    return channelPref(prefs, CAPTURE_CHANNEL).enabled && deliverViaOs(prefs, CAPTURE_CHANNEL)
  } catch {
    return true
  }
}

export async function showCaptureNotification(note: CaptureNotification | null): Promise<boolean> {
  if (note === null) return false
  if (typeof window === 'undefined' || !('Notification' in window)) return false
  if (Notification.permission !== 'granted') return false
  if (!('serviceWorker' in navigator)) return false
  if (!(await channelAllowsOs())) return false
  try {
    const reg = await navigator.serviceWorker.getRegistration()
    if (!reg) return false
    await reg.showNotification(note.title, note.options)
    return true
  } catch {
    return false
  }
}

/** The outbox key of a capture's shared file: stable, so queueing twice adds nothing. */
export function sharedFileClientId(captureClientId: string): string {
  return `${captureClientId}-file`
}

function toBase64(bytes: Uint8Array): string {
  let binary = ''
  const step = 0x8000
  for (let i = 0; i < bytes.length; i += step) {
    binary += String.fromCharCode(...bytes.subarray(i, i + step))
  }
  return btoa(binary)
}

/** The bytes the share target route kept for a handoff, or null when they are gone. */
export async function readSharedFile(
  handoffId: string,
  fetcher: (path: string) => Promise<Response> = (path) => hubFetch(path),
): Promise<{ mimeType: string; dataBase64: string } | null> {
  try {
    const res = await fetcher(
      `${HANDOFF_FILE_PATH}?handoff=${encodeURIComponent(handoffId)}&file=1`,
    )
    if (!res.ok) return null
    const mimeType = (res.headers.get('content-type') ?? '').split(';')[0].trim()
    const bytes = new Uint8Array(await res.arrayBuffer())
    if (bytes.length === 0 || mimeType === '') return null
    return { mimeType, dataBase64: toBase64(bytes) }
  } catch {
    return null
  }
}

/**
 * Puts a shared image on the outbox, after its capture. The attachment route answers 409 until the
 * capture is stored, so the row is queued behind the capture (the outbox sends oldest first) and
 * retried with the same client id. Only an image goes: the route accepts nothing else. Returns
 * 'queued', 'skipped' (no image to keep) or 'unavailable' (the bytes could not be read or the
 * outbox is full, so the capture stays text only).
 */
export async function queueSharedFile(
  store: OutboxStore,
  input: {
    handoffId: string | null
    mimeType: string | null
    captureClientId: string
    now: number
  },
  read: typeof readSharedFile = readSharedFile,
): Promise<'queued' | 'skipped' | 'unavailable'> {
  if (input.handoffId === null || input.mimeType === null) return 'skipped'
  if (!input.mimeType.toLowerCase().startsWith('image/')) return 'skipped'
  const file = await read(input.handoffId)
  if (file === null) return 'unavailable'
  const queued = await enqueueCapture(store, {
    clientId: sharedFileClientId(input.captureClientId),
    accountId: OUTBOX_ACCOUNT,
    path: ATTACHMENT_PATH,
    body: {
      captureClientId: input.captureClientId,
      mimeType: file.mimeType,
      dataBase64: file.dataBase64,
    },
    now: input.now,
  })
  return queued.ok ? 'queued' : 'unavailable'
}
