/**
 * Sending one queued note (spec 20.22 LMS-221).
 *
 * Two screens write notes: the notes page and the action on a unit page. Both queue through
 * `feedback-queue` and both send here, so the rules for what a failure means are in one place. A 4xx
 * is the server saying no to this note, so it comes back with the reason. Anything else (no
 * connection, a 5xx, a timeout, a sign-in wall) is not the note's fault: it stays pending and tries
 * again later.
 */
import { applyFeedbackSendResult } from '@learning-hub/core/courses/feedback-queue'
import type { FeedbackQueuedNote, FeedbackQueue } from '@learning-hub/core/courses/feedback-queue'
import { apiSend, HubApiError } from '@/lib/transport'

export type SendOutcome =
  | { kind: 'stored' }
  | { kind: 'refused'; reason: string }
  | { kind: 'offline' }

export async function sendQueuedNote(
  workspaceId: string,
  entry: FeedbackQueuedNote,
): Promise<SendOutcome> {
  try {
    await apiSend(`/api/course-authoring?workspaceId=${workspaceId}`, 'POST', {
      action: 'feedback.send',
      courseId: entry.courseId,
      unitId: entry.unitId,
      edition: entry.edition,
      kind: entry.kind,
      body: entry.body,
      shareName: entry.shareName,
      clientId: entry.clientId,
    })
    return { kind: 'stored' }
  } catch (err) {
    if (
      err instanceof HubApiError &&
      err.status >= 400 &&
      err.status < 500 &&
      err.status !== 401 &&
      err.status !== 429
    ) {
      return { kind: 'refused', reason: err.code ?? err.message }
    }
    return { kind: 'offline' }
  }
}

/** Fold an outcome back into the queue, so the stored state matches what the server did. */
export function applyOutcome(
  queue: FeedbackQueue,
  clientId: string,
  outcome: SendOutcome,
): FeedbackQueue {
  if (outcome.kind === 'stored') return applyFeedbackSendResult(queue, clientId, { kind: 'stored' })
  if (outcome.kind === 'offline') return applyFeedbackSendResult(queue, clientId, { kind: 'offline' })
  return applyFeedbackSendResult(queue, clientId, { kind: 'refused', reason: outcome.reason })
}
