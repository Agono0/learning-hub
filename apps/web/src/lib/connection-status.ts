/**
 * What the room and raid header chip says about the live connection (spec 09 COL-1850, COL-1851).
 * Pure so the wording and the retry rules can be tested without a socket or a DOM.
 */
import type { ConnectionStatus } from './online-socket'

export interface ConnectionView {
  tone: 'success' | 'warning' | 'danger' | 'neutral'
  label: string
  /** A longer line for screen readers and the tooltip. */
  detail: string
  /** True when the user can press Reconnect. */
  canRetry: boolean
}

export function describeConnection(
  status: ConnectionStatus,
  attempt: { n: number; max: number } | null,
): ConnectionView {
  switch (status) {
    case 'connected':
      return { tone: 'success', label: 'Live', detail: 'Connected to the room.', canRetry: false }
    case 'connecting':
      return {
        tone: 'neutral',
        label: 'Connecting',
        detail: 'Connecting to the room.',
        canRetry: false,
      }
    case 'reconnecting':
    case 'disconnected':
    case 'error': {
      const retrying = attempt && attempt.n > 0
      return {
        tone: 'warning',
        label: retrying ? `Reconnecting ${attempt.n} of ${attempt.max}` : 'Reconnecting',
        detail: 'The connection dropped. Trying again. Your timer and chat resume when it is back.',
        canRetry: false,
      }
    }
    case 'gave_up':
      return {
        tone: 'danger',
        label: 'Connection lost',
        detail: 'Could not reconnect after several tries. Check your network, then reconnect.',
        canRetry: true,
      }
  }
}
