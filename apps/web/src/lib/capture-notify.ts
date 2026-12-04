'use client'

/**
 * What a capture says to the person afterwards, and what it stays quiet about (CAP-24, spec 17.07
 * CST-008).
 *
 * The rules are in `@learning-hub/core/capture/capture-notifications`: a successful capture never
 * notifies, a failure notifies once per item and not once per retry, a held-mail digest notifies at
 * most once a day, and quiet hours suppress both and queue one summary afterwards. The delivery gate
 * is the notification centre's (`evaluateDelivery` on channel `capture_waiting`), so this module
 * decides *what deserves a notice* and never *how it may be delivered*: quiet hours, do-not-disturb,
 * the channel switch and the daily cap are the centre's answers, and the centre wins where the two
 * disagree (the core module's header says so).
 *
 * Three things this file keeps on the device, all per origin, all forgettable:
 * - the item ids already announced, so a capture that fails five times notifies once;
 * - the last held-digest time, so the digest is at most daily;
 * - the quiet-hours queue, so a notice suppressed at 23:40 arrives as one summary at 08:00 rather
 *   than being dropped.
 *
 * Nothing here carries a capture's text: the bodies are counts and fixed reasons, built by
 * `share-attachment`'s payload builders.
 */
import {
  digestNotification,
  failureNotification,
  notificationsOff,
  quietSummaryDue,
  queueQuietNotice,
  shouldNotify,
  type NotificationKind,
  type QuietSummary,
} from '@learning-hub/core/capture'
import type { DeliveryDecision } from '@learning-hub/core/notification-center'
import type { Translator } from '@learning-hub/core/i18n'
import { createAppTranslator } from '@/lib/app-translator'
import { readStoredSetting } from '@/lib/settings-store'
import { captureNotificationsEnabled } from '@/components/capture/settings/store'
import {
  captureNoticeDecision,
  captureNotification,
  heldMailNotification,
  sendCaptureNotification,
  type CaptureNoticeResult,
  type CaptureNotification,
} from '@/lib/share-attachment'

/** Item ids already announced on this device. Bounded, oldest dropped first. */
export const NOTIFIED_KEY = 'lh.capture.notified.v1'
/** When the held-mail digest last went out. */
export const DIGEST_KEY = 'lh.capture.held-digest.v1'
/** The notices quiet hours held back, waiting for one summary. */
export const SUMMARY_KEY = 'lh.capture.quiet-summary.v1'
/** How many ids the announced list keeps. A capture retried after this many others may notify again. */
export const NOTIFIED_MAX = 200

/** A capture outcome, as the outbox and the mail path report it. */
export type CaptureOutcome =
  | { kind: 'success' }
  | { kind: 'failure'; itemId: string; reason: string }
  | { kind: 'held-digest'; count: number; title: string }

/** Why nothing was sent, in the centre's vocabulary plus this module's own answers. */
export type CaptureNotifyReason =
  | 'sent'
  | 'never-on-success'
  | 'already-notified'
  | 'digest-not-due'
  | 'queued-summary'
  | 'nothing-queued'
  | 'unavailable'
  | DeliveryDecision

export interface CaptureNotifyResult {
  sent: boolean
  reason: CaptureNotifyReason
}

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

/** What the notifier reads and writes. Every field is injectable so a test owns the clock and the sender. */
export interface CaptureNotifyDeps {
  now: () => number
  store: Store | null
  translate: () => Translator['t']
  /** Sends one notice through the notification centre's gate. */
  send: (note: CaptureNotification) => Promise<CaptureNoticeResult>
}

function defaultStore(): Store | null {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage
  } catch {
    return null
  }
}

function defaultTranslate(): Translator['t'] {
  return createAppTranslator(
    readStoredSetting<string>('language.locale'),
    readStoredSetting<string>('language.numerals'),
  ).t
}

export const defaultDeps: CaptureNotifyDeps = {
  now: () => Date.now(),
  store: defaultStore(),
  translate: defaultTranslate,
  send: sendCaptureNotification,
}

function readJson<T>(store: Store | null, key: string, fallback: T): T {
  if (store === null) return fallback
  try {
    const raw = JSON.parse(store.getItem(key) ?? 'null') as T | null
    return raw === null ? fallback : raw
  } catch {
    return fallback
  }
}

function writeJson(store: Store | null, key: string, value: unknown): void {
  if (store === null) return
  try {
    store.setItem(key, JSON.stringify(value))
  } catch {
    // Storage refused: the notice still goes out, it is only the memory of it that is lost.
  }
}

/** The ids already announced, newest last. */
export function notifiedItems(store: Store | null = defaultDeps.store): string[] {
  const raw = readJson<unknown>(store, NOTIFIED_KEY, [])
  return Array.isArray(raw) ? raw.filter((id): id is string => typeof id === 'string') : []
}

/** Keeps the announced list bounded, so a device that captures for years does not grow one. */
function remember(store: Store | null, ids: string[]): void {
  writeJson(store, NOTIFIED_KEY, ids.slice(-NOTIFIED_MAX))
}

/** The queued quiet-hours summary, or null when nothing is waiting. */
export function quietSummary(store: Store | null = defaultDeps.store): QuietSummary | null {
  const raw = readJson<QuietSummary | null>(store, SUMMARY_KEY, null)
  if (raw === null || typeof raw.count !== 'number' || raw.count <= 0) return null
  return { count: raw.count, since: typeof raw.since === 'number' ? raw.since : 0 }
}

/** Forgets the announced ids, the digest time and the queue. A test seam and a real sign-out reset. */
export function forgetCaptureNotices(store: Store | null = defaultDeps.store): void {
  if (store === null) return
  for (const key of [NOTIFIED_KEY, DIGEST_KEY, SUMMARY_KEY]) {
    try {
      store.removeItem(key)
    } catch {
      // Nothing to forget if the browser will not let us.
    }
  }
}

/**
 * Announces one capture outcome.
 *
 * A success answers `never-on-success` and sends nothing, whatever else is true. A failure is
 * announced once per item: the id is remembered before the send is attempted, so a retry that fails
 * again stays quiet. A held digest is announced at most once a day. Everything that gets past those
 * three goes to the centre's gate; a notice the gate holds back for quiet hours is added to the
 * queue and comes out as one summary later.
 */
export async function notifyCaptureOutcome(
  outcome: CaptureOutcome,
  deps: CaptureNotifyDeps = defaultDeps,
): Promise<CaptureNotifyResult> {
  const kind: NotificationKind =
    outcome.kind === 'failure'
      ? 'failure'
      : outcome.kind === 'held-digest'
        ? 'held-digest'
        : 'success'
  if (!shouldNotify(kind)) return { sent: false, reason: 'never-on-success' }
  // The "Notifications for capture" row (CAP-24, settings home) is the owner of this preference.
  if (!captureNotificationsEnabled()) return { sent: false, reason: 'suppress_channel' }

  const now = deps.now()
  let note: CaptureNotification | null = null

  if (outcome.kind === 'failure') {
    const seen = failureNotification(outcome.itemId, notifiedItems(deps.store))
    if (!seen.notify) return { sent: false, reason: 'already-notified' }
    remember(deps.store, seen.notifiedItems)
    note = captureNotification(
      { waiting: 0, failedReason: outcome.reason, itemId: outcome.itemId },
      deps.translate(),
    )
  } else if (outcome.kind === 'held-digest') {
    const lastAt = readJson<number | null>(deps.store, DIGEST_KEY, null)
    if (!digestNotification(typeof lastAt === 'number' ? lastAt : null, now).notify)
      return { sent: false, reason: 'digest-not-due' }
    writeJson(deps.store, DIGEST_KEY, now)
    note = heldMailNotification({ count: outcome.count, title: outcome.title })
  }

  if (note === null) return { sent: false, reason: 'never-on-success' }
  const result = await deps.send(note)
  if (result.shown) return { sent: true, reason: 'sent' }
  if (result.decision === 'suppress_quiet_hours') {
    writeJson(deps.store, SUMMARY_KEY, queueQuietNotice(quietSummary(deps.store), now))
    return { sent: false, reason: 'queued-summary' }
  }
  if (result.decision === 'deliver') return { sent: false, reason: 'unavailable' }
  return { sent: false, reason: result.decision }
}

/**
 * Sends the summary quiet hours owe, if one is due.
 *
 * `suppressedNow` is the centre's answer for right now: while it still suppresses, the queue waits
 * (a device left inside quiet hours must not lose the count). Once it delivers, the queue becomes one
 * notice carrying the count, and the queue is emptied. Answers `sent: false` when there is nothing to
 * say, which is the common case.
 */
export async function flushQuietSummary(
  suppressedNow: boolean,
  deps: CaptureNotifyDeps = defaultDeps,
): Promise<CaptureNotifyResult> {
  if (!captureNotificationsEnabled()) return { sent: false, reason: 'suppress_channel' }
  const queued = quietSummary(deps.store)
  const due = quietSummaryDue(queued, suppressedNow)
  if (!due.send)
    return { sent: false, reason: queued === null ? 'nothing-queued' : 'queued-summary' }
  const note = captureNotification(
    { waiting: due.count, failedReason: null, itemId: null },
    deps.translate(),
  )
  if (note === null) return { sent: false, reason: 'nothing-queued' }
  const result = await deps.send(note)
  if (result.shown) {
    writeJson(deps.store, SUMMARY_KEY, null)
    return { sent: true, reason: 'sent' }
  }
  if (result.decision === 'deliver') return { sent: false, reason: 'unavailable' }
  return { sent: false, reason: result.decision }
}

/**
 * Whether the notification centre would hold a capture notice right now. The summary asks this
 * before it speaks, so a device still inside quiet hours (or with capture notices off) keeps its
 * queue instead of dropping the count on the floor.
 */
export async function captureNoticesSuppressed(): Promise<boolean> {
  return (await captureNoticeDecision()) !== 'deliver'
}

/**
 * What the off state means, for the settings row's consequence line (S22 renders the row). Kept here
 * so the words and the behaviour cannot drift: with notifications off, the queue console and the
 * held list are still the record.
 */
export function captureNotificationsOff(): { console: true; heldList: true; notifications: false } {
  return notificationsOff()
}
