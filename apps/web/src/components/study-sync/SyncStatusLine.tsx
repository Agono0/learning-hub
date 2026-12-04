'use client'

/**
 * The line that says where a learner's plan is: saved to the account, being saved, waiting on a
 * connection, or only on this device. It states what the sync engine has actually reached and
 * nothing else; it never reads "saved" for a write that is still in flight.
 *
 * The outer element is one stable live region, so a screen reader hears each change. Only the
 * text inside it is keyed, which is what lets the motion settle replay without remounting the
 * region.
 */
import React from 'react'
import { AlertTriangle, Check, CloudOff, Loader2, UserX } from 'lucide-react'
import type { Translator } from '@learning-hub/core/i18n'
import { MotionSurface } from '@/motion'
import type { SyncStatus } from '@/lib/surface-sync'
import './study-sync-lane-catalogs'

/** The catalog key for a status. Exported so tests and the screens say it one way. */
export function syncStatusKey(status: SyncStatus): string {
  switch (status.kind) {
    case 'loading':
      return 'studysync.status.loading'
    case 'checking':
      return 'studysync.status.checking'
    case 'synced':
      return status.adopted.length ? 'studysync.status.syncedAdopted' : 'studysync.status.synced'
    case 'pending':
      return 'studysync.status.pending'
    case 'saving':
      return 'studysync.status.saving'
    case 'offline':
      return status.neverRead
        ? 'studysync.status.offlineNeverRead'
        : status.unsaved
          ? 'studysync.status.offlineUnsaved'
          : 'studysync.status.offline'
    case 'signed-out':
      return status.unsaved ? 'studysync.status.signedOutUnsaved' : 'studysync.status.signedOut'
    case 'refused':
      return status.reason === 'not-allowed'
        ? 'studysync.status.notAllowed'
        : status.reason === 'too-large'
          ? 'studysync.status.tooLarge'
          : status.reason === 'invalid'
            ? 'studysync.status.invalid'
            : 'studysync.status.conflictLoop'
  }
}

function iconFor(status: SyncStatus): React.ReactElement {
  const cls = 'size-3.5 shrink-0'
  switch (status.kind) {
    case 'synced':
      return <Check className={cls} aria-hidden />
    case 'saving':
    case 'loading':
    case 'checking':
    case 'pending':
      return (
        <Loader2
          className={`${cls} ${status.kind === 'pending' ? '' : 'animate-spin'}`}
          aria-hidden
        />
      )
    case 'offline':
      return <CloudOff className={cls} aria-hidden />
    case 'signed-out':
      return <UserX className={cls} aria-hidden />
    case 'refused':
      return <AlertTriangle className={cls} aria-hidden />
  }
}

const NEEDS_ATTENTION = new Set<SyncStatus['kind']>(['offline', 'signed-out', 'refused'])

export function SyncStatusLine({
  status,
  t,
  onRetry,
}: {
  status: SyncStatus
  t: Translator['t']
  /** Offered when trying again can help: the server could not be reached, or a save was refused by a conflict. */
  onRetry?: () => void
}): React.ReactElement {
  const attention = NEEDS_ATTENTION.has(status.kind)
  const canRetry =
    onRetry !== undefined &&
    (status.kind === 'offline' || (status.kind === 'refused' && status.reason === 'conflict-loop'))
  const text = t(syncStatusKey(status))
  return (
    <div
      role="status"
      aria-live="polite"
      data-sync-status={status.kind}
      className={`mb-3 flex flex-wrap items-center gap-2 text-xs ${
        attention ? 'text-warning' : 'text-tertiary'
      }`}
    >
      <MotionSurface
        key={syncStatusKey(status)}
        id="studysync.status"
        as="div"
        className="flex items-center gap-1.5"
      >
        {iconFor(status)}
        <span>{text}</span>
      </MotionSurface>
      {canRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-md px-1.5 py-0.5 font-medium text-strong underline underline-offset-2 hover:bg-neutral-200/60 dark:hover:bg-neutral-700/60"
        >
          {t('sync.retry')}
        </button>
      )}
    </div>
  )
}
