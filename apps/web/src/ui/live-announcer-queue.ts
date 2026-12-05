/**
 * The live announcer's queue (spec 16.76 UIC-003 rule 3, spec 16/52 rules 2 to 4).
 *
 * The provider used to announce whatever it was given: no dedupe, no cap, no history. The rules for
 * repeats and floods already exist in core, so this file is the thin seam that lets the provider use
 * them and lets the rules be tested without a DOM. The numbers are the spec's: a 1500 ms dedupe
 * window, at most 20 queued messages, the last 50 spoken kept as history for the dedupe source.
 */
import {
  createAnnouncerQueue,
  dequeueAnnouncement,
  enqueueAnnouncement,
  type AnnouncementItem,
  type AnnouncerQueueState,
} from '@learning-hub/core/a11y/wcag'

export type LivePriority = 'polite' | 'assertive'

export type AnnounceRefusal = 'empty' | 'duplicate'

export interface AnnounceResult {
  state: AnnouncerQueueState
  /** True when the message entered the queue and should be spoken. */
  accepted: boolean
  /** Why it did not enter, when it did not. */
  refused: AnnounceRefusal | null
}

export function newAnnouncerQueue(): AnnouncerQueueState {
  return createAnnouncerQueue()
}

/**
 * Offers a message to the queue. Empty text and a repeat of something already queued or spoken
 * inside the dedupe window are refused; everything else is queued, assertive first.
 */
export function queueAnnouncement(
  state: AnnouncerQueueState,
  message: string,
  priority: LivePriority,
  now: number,
): AnnounceResult {
  if (!message.trim()) return { state, accepted: false, refused: 'empty' }
  const next = enqueueAnnouncement(state, message, priority, now)
  if (next === state) return { state, accepted: false, refused: 'duplicate' }
  return { state: next, accepted: true, refused: null }
}

/** Takes the next message to speak, or nothing when the queue is empty. */
export function takeNextAnnouncement(state: AnnouncerQueueState): {
  state: AnnouncerQueueState
  item: AnnouncementItem | null
} {
  return dequeueAnnouncement(state)
}
