/**
 * What a focus timer does with the session it just finished or stopped.
 *
 * The timer created a server session when it started, and the minutes actually spent only
 * reach the server through this write. It used to be one `await apiSend(...)` inside a
 * `catch {}`: a session that ended while the server was unreachable lost its minutes, the
 * toast still said the session was complete, and nothing tried again. The write now goes
 * through the offline queue, so "no answer" keeps it and replays it when the server is
 * back, while a refusal is reported instead of being retried forever.
 */
import { HubApiError } from './transport'
import { sendOrQueue, type QueueTransport } from './offline-writes'

/** What happened to the session's minutes. */
export type FocusSettlement =
  /** The server took it. */
  | 'sent'
  /** The server could not be reached; the write is in the offline queue. */
  | 'queued'
  /** The server answered and refused (the session is gone, or the body was wrong). */
  | 'refused'
  /** The timer never got a server session, so there is nothing to settle. */
  | 'skipped'
  /** Something other than the server failed. Nothing was queued and nothing was sent. */
  | 'failed'

export interface FocusSettlementInput {
  /** The server session the timer created on start; null when it never got one. */
  sessionId: number | null
  actualMinutes: number
  completed: boolean
  /** Tab switches counted during the block (the timer's own count, not a page's). */
  leaks?: number
  /** Test seam; the default is the real transport. */
  send?: QueueTransport
}

/** The body every focus session write sends, whether it goes now or from the queue. */
export function focusSettlementBody(input: {
  actualMinutes: number
  completed: boolean
  leaks?: number
}): {
  actualMinutes: number
  leaks: number
  completed: boolean
} {
  return {
    actualMinutes: input.actualMinutes,
    leaks: Math.max(0, Math.round(input.leaks ?? 0)),
    completed: input.completed,
  }
}

export async function settleFocusSession(input: FocusSettlementInput): Promise<FocusSettlement> {
  if (input.sessionId === null) return 'skipped'
  const body = focusSettlementBody(input)
  try {
    const outcome = await sendOrQueue(
      `/api/focus/${input.sessionId}`,
      'PATCH',
      body,
      'focus session',
      input.send,
    )
    return outcome.queued ? 'queued' : 'sent'
  } catch (err) {
    // A refusal is the server's answer: the session is gone or the request was wrong, so
    // there is nothing to retry and nothing for the queue to hold.
    if (err instanceof HubApiError) return 'refused'
    return 'failed'
  }
}
