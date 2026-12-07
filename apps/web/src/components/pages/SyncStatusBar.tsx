'use client'
import React, { useEffect, useState } from 'react'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import { writeClipboardText } from '@/lib/clipboard'
import {
  syncSnapshot,
  subscribeSync,
  retryNow,
  dismissRejected,
  type SyncSnapshot,
} from '@/lib/sync-state'
import type { Translate } from './SuggestionPanel'
import './pages-lane-catalogs'

const FALLBACK: Record<string, string> = {
  'sync.saved': 'Saved',
  'sync.saving': 'Saving',
  'sync.offline': 'Offline',
  'sync.conflict': 'Conflict',
  'sync.error': 'Not saved',
  'sync.details': 'Sync details',
  'sync.state': 'State: {state}',
  'sync.pending': '{count} waiting to sync',
  'sync.last-saved': 'Last saved {when}',
  'sync.never': 'Not saved yet',
  'sync.retry': 'Try again',
  'sync.warning-near': 'The offline queue is close to its limit.',
  'sync.warning-over':
    'The offline queue is over its limit. Nothing is dropped, but new edits may fail.',
  'sync.rejected-title': 'Changes the server refused',
  'sync.rejected-item': '{page}: {reason}',
  'sync.rejected-copy': 'Copy the change',
  'clipboard.copyFailed': 'Could not copy. Select the text and copy it by hand.',
  'sync.dismiss': 'Dismiss',
  'sync.clear-warning': 'Clearing site data now loses {count} unsent changes.',
  'sync.unreadable':
    'Your queued changes could not be read. They are kept aside, not discarded, and nothing has been sent.',
}

/**
 * Copy a refused change's text (PGS-1223 rule 4): the person keeps the words the server refused,
 * rather than retyping them from a one-line reason. Resolves false when there is no clipboard or
 * the browser refused the write, so a caller can say so instead of pretending the copy happened.
 */
export function copyRejectedText(body: string): Promise<boolean> {
  return writeClipboardText(body)
}

const t0: Translate = (key, params) => {
  const text = FALLBACK[key] ?? key
  if (!params) return text
  return Object.entries(params).reduce(
    (acc, [name, value]) => acc.replace(`{${name}}`, String(value)),
    text,
  )
}

/** Icon per state, so the state is never carried by color alone (PGS-350 rule 8). */
const GLYPH: Record<SyncSnapshot['indicator'], string> = {
  saved: '\u2713',
  saving: '\u25cc',
  offline: '\u26a1',
  conflict: '\u21c4',
  error: '!',
}

/** A short readable time for the last save. */
export function savedTime(at: number): string {
  return (
    formatMoment(at, currentAppLocale(), 'time', {
      format: { hour: '2-digit', minute: '2-digit' },
    }) ?? ''
  )
}

export interface SyncStatusViewProps {
  snapshot: SyncSnapshot
  open: boolean
  onToggle: () => void
  onRetry: () => void
  onDismissRejected: () => void
  t?: Translate
}

/** The indicator and its popover, rendered from a snapshot. */
export function SyncStatusView({
  snapshot,
  open,
  onToggle,
  onRetry,
  onDismissRejected,
  t = t0,
}: SyncStatusViewProps) {
  const word = t(`sync.${snapshot.indicator}`)
  const [copyFailedSeq, setCopyFailedSeq] = useState<number | null>(null)
  return (
    <div className="relative inline-block text-sm">
      <button
        type="button"
        className="flex min-h-11 items-center gap-2 rounded-xl border border-neutral-300/80 px-3 dark:border-neutral-600/80"
        aria-expanded={open}
        aria-label={t('sync.details')}
        onClick={onToggle}
      >
        <span aria-hidden="true">{GLYPH[snapshot.indicator]}</span>
        <span>{word}</span>
        {snapshot.pending > 0 && <span>{t('sync.pending', { count: snapshot.pending })}</span>}
      </button>
      <p role="status" aria-live={snapshot.politeness} className="sr-only">
        {word}
        {snapshot.pending > 0 ? `. ${t('sync.pending', { count: snapshot.pending })}` : ''}
      </p>
      {open && (
        <div className="absolute z-20 mt-2 w-72 rounded-xl border border-neutral-300/80 bg-white p-3 text-start dark:border-neutral-600/80 dark:bg-neutral-900">
          <p>{t('sync.state', { state: word })}</p>
          <p className="mt-1 opacity-70">
            {snapshot.lastSavedAt === null
              ? t('sync.never')
              : t('sync.last-saved', { when: savedTime(snapshot.lastSavedAt) })}
          </p>
          <p className="mt-1">{t('sync.pending', { count: snapshot.pending })}</p>
          {snapshot.warning !== 'none' && (
            <p className="mt-2 text-amber-700 dark:text-amber-400">
              {t(snapshot.warning === 'over-limit' ? 'sync.warning-over' : 'sync.warning-near')}
            </p>
          )}
          {Boolean(snapshot.unreadable) && (
            <p
              role="alert"
              className="mt-2 text-rose-700 dark:text-rose-400"
              data-testid="sync-unreadable"
            >
              {t('sync.unreadable')}
            </p>
          )}
          {snapshot.unsent !== null && (
            <p className="mt-2 opacity-70">{t('sync.clear-warning', { count: snapshot.unsent })}</p>
          )}
          {(snapshot.indicator === 'error' || snapshot.indicator === 'conflict') && (
            <button type="button" className="mt-2 min-h-11 underline" onClick={onRetry}>
              {t('sync.retry')}
            </button>
          )}
          {snapshot.rejected.length > 0 && (
            <div className="mt-3">
              <p className="font-medium">{t('sync.rejected-title')}</p>
              <ul className="mt-1 space-y-1">
                {snapshot.rejected.map((change) => (
                  <li key={change.seq}>
                    {t('sync.rejected-item', { page: change.pageId, reason: change.reason })}
                    <button
                      type="button"
                      className="ms-2 underline"
                      data-testid={`sync-rejected-copy-${change.seq}`}
                      onClick={() => {
                        void copyRejectedText(change.body).then((ok) =>
                          setCopyFailedSeq(ok ? null : change.seq),
                        )
                      }}
                    >
                      {t('sync.rejected-copy')}
                    </button>
                    {copyFailedSeq === change.seq && (
                      <span role="status" className="ms-2 text-rose-700 dark:text-rose-400">
                        {t('clipboard.copyFailed')}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
              <button type="button" className="mt-2 min-h-11 underline" onClick={onDismissRejected}>
                {t('sync.dismiss')}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/** The live indicator for the page header. */
export function SyncStatusBar({ t = t0 }: { t?: Translate }) {
  const [snapshot, setSnapshot] = useState<SyncSnapshot>(() => syncSnapshot())
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const refresh = () => setSnapshot(syncSnapshot())
    refresh()
    return subscribeSync(refresh)
  }, [])

  return (
    <SyncStatusView
      snapshot={snapshot}
      open={open}
      onToggle={() => {
        setSnapshot(syncSnapshot())
        setOpen((v) => !v)
      }}
      onRetry={() => {
        retryNow()
        setSnapshot(syncSnapshot())
      }}
      onDismissRejected={() => {
        dismissRejected()
        setSnapshot(syncSnapshot())
      }}
      t={t}
    />
  )
}
