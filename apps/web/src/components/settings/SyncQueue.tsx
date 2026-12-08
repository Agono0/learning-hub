'use client'

/**
 * Settings > Waiting to sync (spec 12.22 HIS-280 to HIS-282): the offline queue as a list a learner
 * can read.
 *
 * The sync popover says one number. This says what the number is made of: each row's object, its kind,
 * when it was queued, its state, and for a row that is stuck, why and the one action that clears it.
 * The list is built from the local queue (`buildQueueView` in core), so it reads the same with no
 * connection, and opening it sends nothing: there is no fetch in this file, and the only two things
 * that touch the queue are the per-row retry and discard.
 *
 * Actions are per row and never for the queue as a whole: a retry sends one change, so a single
 * refused row cannot hide the reason for every row behind it.
 */
import React, { useCallback, useState } from 'react'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import { writeClipboardText } from '@/lib/clipboard'
import { formatAppNumber } from '@/lib/format'
import { useAppTranslator } from '@/lib/use-app-translator'
import {
  QUEUED_CHANGE_STATES,
  type QueuedChangeKind,
  type QueuedChangeState,
} from '@learning-hub/core/pages/offline-queue'
import { type QueueFilter, type QueueRow, type QueueView } from '@learning-hub/core/sync/queue-view'
import { type QueueAction, type QueueReason } from '@learning-hub/core/sync/queue-reasons'
import { discardQueuedRow, retryQueuedRow, syncSnapshot, subscribeSync } from '@/lib/sync-state'
import { Button } from '@/ui'
import './settings-lane-catalogs'

/** The translator shape the view takes, so a test can render it with its own words. */
type Translate = (key: string, params?: Record<string, string | number>) => string

export interface SyncQueueViewProps {
  view: QueueView
  t: Translate
  /** Locale for the queued times; the row's own time keeps the learner's calendar setting. */
  locale?: string
  onFilter?: (filter: QueueFilter) => void
  /** One row's action. Called with the row's seq, never with the whole queue. */
  onRowAction?: (seq: number, action: QueueAction) => void
  /** Copy a stuck row's error code; resolves false when the copy failed. */
  onCopyCode?: (code: string) => boolean | Promise<boolean>
}

/** A queued time as the learner reads times elsewhere in settings. */
function queuedTime(at: number | null, locale: string): string | null {
  if (at === null) return null
  return formatMoment(at, locale, 'time', { format: { hour: '2-digit', minute: '2-digit' } })
}

/**
 * A byte count in the reader's own digits and units. `formatAppNumber`, not `Intl.NumberFormat(locale)`:
 * the locale decides the language and the stored numerals preference decides the digits, so a bare
 * Intl formatter hands a reader who asked for Arabic-Indic numerals Latin ones.
 */
function formatSize(bytes: number): string {
  if (bytes < 1024) return `${formatAppNumber(bytes)} B`
  if (bytes < 1024 * 1024)
    return `${formatAppNumber(bytes / 1024, { maximumFractionDigits: 1 })} KB`
  return `${formatAppNumber(bytes / (1024 * 1024), { maximumFractionDigits: 1 })} MB`
}

/** The sentence for a reason, with the numbers or the workspace it has to state. */
function reasonText(reason: QueueReason, t: Translate): string {
  switch (reason.code) {
    case 'offline':
      return t('syncQueue.reason.offline')
    case 'session-expired':
      return t('syncQueue.reason.sessionExpired')
    case 'permission-lost':
      return reason.workspace === undefined
        ? t('syncQueue.reason.permissionLostNoWorkspace')
        : t('syncQueue.reason.permissionLost', { workspace: reason.workspace })
    case 'object-deleted':
      return t('syncQueue.reason.objectDeleted')
    case 'payload-too-large':
      return reason.limitBytes === undefined || reason.sizeBytes === undefined
        ? t('syncQueue.reason.serverRefused')
        : t('syncQueue.reason.payloadTooLarge', {
            size: formatSize(reason.sizeBytes),
            limit: formatSize(reason.limitBytes),
          })
    case 'server-refused':
      return t('syncQueue.reason.serverRefused')
    default:
      return reason.errorCode === undefined
        ? t('syncQueue.reason.unknownNoCode')
        : t('syncQueue.reason.unknown', { code: reason.errorCode })
  }
}

/** The word for a row's action. `wait` is an instruction, not a button, and says so. */
function actionText(action: QueueAction, t: Translate): string {
  switch (action) {
    case 'wait':
      return t('syncQueue.action.wait')
    case 'sign-in':
      return t('syncQueue.action.signIn')
    case 'ask-owner':
      return t('syncQueue.action.askOwner')
    case 'discard':
      return t('syncQueue.action.discard')
    case 'reduce':
      return t('syncQueue.action.reduce')
    default:
      return t('syncQueue.action.retry')
  }
}

/**
 * Only two actions are a press: a retry sends this row, a discard drops it. The rest are words that
 * tell the learner what to do outside the app (wait, sign in, ask the owner, make it smaller), and a
 * button that pretends to do them would be a lie.
 */
const PRESSABLE: ReadonlySet<QueueAction> = new Set<QueueAction>(['retry', 'discard'])

function QueueRowView({
  row,
  t,
  locale,
  onRowAction,
  onCopyCode,
}: {
  row: QueueRow
  t: Translate
  locale: string
  onRowAction?: (seq: number, action: QueueAction) => void
  onCopyCode?: (code: string) => boolean | Promise<boolean>
}) {
  const [copied, setCopied] = useState<'idle' | 'copied' | 'failed'>('idle')
  const kind = t(`syncQueue.kind.${row.kind as QueuedChangeKind}`)
  const state = t(`syncQueue.state.${row.state as QueuedChangeState}`)
  const time = queuedTime(row.queuedAt, locale)
  const name =
    row.readable && row.label !== null
      ? row.label
      : row.nameRecorded
        ? t('syncQueue.noName')
        : t('syncQueue.nameUnknown')
  const action = row.action

  return (
    <li
      className="rounded-lg border border-neutral-300/80 p-3 dark:border-neutral-600/80"
      data-queue-row={row.seq}
      data-state={row.state}
    >
      <p className="font-medium">{t('syncQueue.rowTitle', { kind, name })}</p>
      <p className="mt-1 text-xs opacity-70">
        <span data-queue-state>{state}</span>
        {' · '}
        {time === null ? t('syncQueue.timeUnknown') : t('syncQueue.queuedAt', { when: time })}
      </p>
      {row.reason !== null && (
        <p className="mt-2 text-sm" data-queue-reason={row.reason.code}>
          {reasonText(row.reason, t)}
        </p>
      )}
      {action !== null && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {PRESSABLE.has(action) && onRowAction !== undefined ? (
            <Button
              type="button"
              size="sm"
              variant={action === 'discard' ? 'ghost' : 'secondary'}
              data-queue-action={action}
              onClick={() => onRowAction(row.seq, action)}
            >
              {actionText(action, t)}
            </Button>
          ) : (
            <p className="text-sm font-medium" data-queue-action={action}>
              {t('syncQueue.actionFor', { action: actionText(action, t) })}
            </p>
          )}
          {row.reason?.code === 'unknown' && row.reason.errorCode !== undefined && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              data-queue-copy={row.reason.errorCode}
              onClick={() => {
                void Promise.resolve(onCopyCode?.(row.reason?.errorCode ?? '') ?? false).then(
                  (ok) => setCopied(ok ? 'copied' : 'failed'),
                )
              }}
            >
              {t('syncQueue.copyCode')}
            </Button>
          )}
        </div>
      )}
      {copied !== 'idle' && (
        <p role="status" className="mt-1 text-xs">
          {copied === 'copied' ? t('syncQueue.copied') : t('syncQueue.copyFailed')}
        </p>
      )}
      {action === 'retry' && <p className="mt-1 text-xs opacity-70">{t('syncQueue.oneRowOnly')}</p>}
    </li>
  )
}

/** The list, its filter and its counts, rendered from one view. */
export function SyncQueueView({
  view,
  t,
  locale = currentAppLocale(),
  onFilter,
  onRowAction,
  onCopyCode,
}: SyncQueueViewProps) {
  const filters: QueueFilter[] = ['all', ...QUEUED_CHANGE_STATES]
  const shown = view.rows.length
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-base font-semibold">{t('syncQueue.title')}</h2>
        <p className="mt-1 text-sm opacity-80">{t('syncQueue.subtitle')}</p>
        <p className="mt-1 text-xs opacity-70">{t('syncQueue.deviceNote')}</p>
      </div>

      <div role="group" aria-label={t('syncQueue.filterLabel')} className="flex flex-wrap gap-2">
        {filters.map((filter) => {
          const label =
            filter === 'all'
              ? t('syncQueue.filter.all')
              : t(`syncQueue.filter.${filter as QueuedChangeState}`)
          const count =
            filter === 'all'
              ? view.rows.length + view.hidden
              : view.counts[filter as QueuedChangeState]
          const active = view.filter === filter
          return (
            <button
              key={filter}
              type="button"
              data-queue-filter={filter}
              aria-pressed={active}
              className={`min-h-9 rounded-full border px-3 text-xs [@media(pointer:coarse)]:min-h-11 ${
                active
                  ? 'border-neutral-800 bg-neutral-800 text-white dark:border-neutral-200 dark:bg-neutral-200 dark:text-neutral-900'
                  : 'border-neutral-300/80 dark:border-neutral-600/80'
              }`}
              onClick={() => onFilter?.(filter)}
            >
              {`${label} (${formatAppNumber(count)})`}
            </button>
          )
        })}
      </div>

      <p data-queue-total={view.total} className="text-sm">
        {t('syncQueue.count', { count: view.total })}
        {view.hidden > 0 ? ` · ${t('syncQueue.hidden', { count: view.hidden })}` : ''}
      </p>

      {view.stuckNotice !== null && (
        <p
          role="status"
          className="rounded-lg bg-amber-50 p-3 text-sm dark:bg-amber-950/40"
          data-queue-stuck={view.stuckNotice.count}
        >
          {t('syncQueue.stuck', { count: view.stuckNotice.count })} {t('syncQueue.stuckHint')}
        </p>
      )}

      {shown === 0 ? (
        <p className="text-sm opacity-80" data-queue-empty>
          {view.filter === 'all' ? t('syncQueue.empty') : t('syncQueue.emptyFiltered')}
        </p>
      ) : (
        <ul className="space-y-2">
          {view.rows.map((row) => (
            <QueueRowView
              key={row.seq}
              row={row}
              t={t}
              locale={locale}
              onRowAction={onRowAction}
              onCopyCode={onCopyCode}
            />
          ))}
        </ul>
      )}

      {view.hidden > 0 && (
        <p className="text-xs opacity-70">
          {t('syncQueue.capped', { shown: formatAppNumber(shown) })}
        </p>
      )}
    </div>
  )
}

/** The connected section: the store's snapshot, its filter and the two per-row actions. */
export function SyncQueue() {
  const { t } = useAppTranslator()
  const [filter, setFilter] = useState<QueueFilter>('all')
  const [view, setView] = useState<QueueView>(() => syncSnapshot(Date.now(), filter).queue)

  // One subscription for both the filter and the store: every change re-reads the view, so a row
  // added while the list is open appears without reopening it.
  React.useEffect(() => {
    const refresh = () => setView(syncSnapshot(Date.now(), filter).queue)
    refresh()
    return subscribeSync(refresh)
  }, [filter])

  const onRowAction = useCallback(
    (seq: number, action: QueueAction) => {
      if (action === 'retry') retryQueuedRow(seq)
      else if (action === 'discard') discardQueuedRow(seq)
      setView(syncSnapshot(Date.now(), filter).queue)
    },
    [filter],
  )

  const onCopyCode = useCallback((code: string) => writeClipboardText(code), [])

  return (
    <SyncQueueView
      view={view}
      t={t}
      onFilter={setFilter}
      onRowAction={onRowAction}
      onCopyCode={onCopyCode}
    />
  )
}

export default SyncQueue
