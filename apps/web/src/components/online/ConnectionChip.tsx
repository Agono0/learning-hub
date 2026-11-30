'use client'

import { describeConnection } from '@/lib/connection-status'
import type { ConnectionStatus } from '@/lib/online-socket'

const TONE: Record<string, string> = {
  success: 'text-status-success-text',
  warning: 'text-status-warning-text',
  danger: 'text-danger',
  neutral: 'text-secondary',
}

interface Props {
  status: ConnectionStatus
  attempt: { n: number; max: number } | null
  onRetry: () => void
}

/**
 * A quiet rounded pill in the room header. It is a polite live region, so a drop or recovery is
 * announced once, and the Reconnect button only appears after the client has given up.
 */
export function ConnectionChip({ status, attempt, onRetry }: Props) {
  const view = describeConnection(status, attempt)
  return (
    <span
      role="status"
      aria-live="polite"
      title={view.detail}
      className="inline-flex items-center gap-2 rounded-full border border-current/15 bg-white/40 px-3 py-1 text-xs backdrop-blur transition-colors duration-300 dark:bg-white/5"
      data-connection={status}
    >
      <span className={TONE[view.tone]}>{view.label}</span>
      <span className="sr-only">{view.detail}</span>
      {view.canRetry && (
        <button
          type="button"
          className="font-medium underline underline-offset-2"
          onClick={onRetry}
        >
          Reconnect
        </button>
      )}
    </span>
  )
}
