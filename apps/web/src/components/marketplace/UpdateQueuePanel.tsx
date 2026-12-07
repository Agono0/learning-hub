'use client'

/**
 * Updates waiting for the installed themes (MKT-903): what the queue holds, what may apply now, and
 * the two choices a theme with local edits gets. The rules are the core's - this panel only shows
 * them and calls the existing update endpoint. It mounts on the marketplace page beside the install
 * queue and is the only screen that shows the queue at all.
 *
 * Nothing here can apply a fourth update in one visit: the budget comes from
 * `MAX_APPLIES_PER_OPEN`, and the queue keeps the rest for the next open.
 */
import React, { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { Badge, Button, Callout, Panel } from '@/ui'
import { MAX_APPLIES_PER_OPEN, type QueuedUpdate } from '@learning-hub/core/marketplace/offline-ops'
import { ReadOutcome } from '@/components/ReadOutcome'
import { apiGet, apiSend } from '@/lib/transport'
import type { ReadResult } from '@/lib/read-state'
import type { BrowseResponse, DetailResponse } from '@/lib/marketplace-client'
import {
  loadUpdates,
  markApplied,
  planUpdates,
  pruneRemoved,
  queueFromCatalog,
  saveUpdates,
  skipUpdate,
} from '@/lib/marketplace-update-queue'
import './marketplace-lane-catalogs'

export const UPDATES_CHANGED_EVENT = 'lh:marketplace-updates'

export interface UpdateRow {
  update: QueuedUpdate
  /** Rule 8: the installed copy carries the person's edits, so it waits for their choice. */
  edited: boolean
  name: string
}

type T = (key: string, vars?: Record<string, string | number>) => string

export function UpdateQueueView({
  t,
  rows,
  dropped,
  online,
  budgetLeft,
  busy,
  onApply,
  onKeepBoth,
  onKeepMine,
  onSkip,
}: {
  t: T
  rows: readonly UpdateRow[]
  dropped: readonly string[]
  online: boolean
  budgetLeft: number
  busy: boolean
  onApply: (row: UpdateRow) => void
  onKeepBoth: (row: UpdateRow) => void
  onKeepMine: (row: UpdateRow) => void
  onSkip: (row: UpdateRow) => void
}) {
  if (rows.length === 0 && dropped.length === 0) return null
  return (
    <Panel title={t('marketplace.updates.title')}>
      <div data-testid="update-queue" className="space-y-3">
        {!online && <Callout tone="neutral">{t('marketplace.updates.offline')}</Callout>}
        {rows.length > 0 && (
          <ul className="space-y-2">
            {rows.map((row) => {
              const key = `${row.update.themeId}@${row.update.toVersion}`
              return (
                <li
                  key={key}
                  data-testid="update-row"
                  className="flex flex-wrap items-center justify-between gap-2 text-sm"
                >
                  <span className="min-w-0">
                    <bdi className="break-words font-medium">{row.name}</bdi>{' '}
                    <span className="text-secondary">
                      {t('marketplace.updates.versions', {
                        from: row.update.fromVersion,
                        to: row.update.toVersion,
                      })}
                    </span>
                    {row.update.major && (
                      <p className="mt-1 text-xs text-secondary">
                        {t('marketplace.updates.major')}
                      </p>
                    )}
                  </span>
                  <span className="flex flex-wrap items-center gap-2">
                    {row.edited ? (
                      <>
                        <Badge tone="warning">{t('marketplace.updates.choose')}</Badge>
                        <Button variant="ghost" disabled={busy} onClick={() => onKeepMine(row)}>
                          {t('marketplace.update.keepMine')}
                        </Button>
                        <Button variant="secondary" disabled={busy} onClick={() => onKeepBoth(row)}>
                          {t('marketplace.update.saveNew')}
                        </Button>
                      </>
                    ) : row.update.major ? (
                      <>
                        <Badge tone="warning">{t('marketplace.updates.waiting')}</Badge>
                        <Link href={`/marketplace?id=${encodeURIComponent(row.update.themeId)}`}>
                          <Button variant="secondary">{t('marketplace.updates.open')}</Button>
                        </Link>
                      </>
                    ) : (
                      <>
                        <Badge tone="neutral">{t('marketplace.updates.pending')}</Badge>
                        <Button
                          variant="secondary"
                          disabled={busy || !online || budgetLeft === 0}
                          onClick={() => onApply(row)}
                        >
                          {t('marketplace.updates.apply')}
                        </Button>
                        <Button variant="ghost" disabled={busy} onClick={() => onSkip(row)}>
                          {t('marketplace.updates.skip')}
                        </Button>
                      </>
                    )}
                  </span>
                </li>
              )
            })}
          </ul>
        )}
        {rows.length > budgetLeft && (
          <p className="text-xs text-secondary">{t('marketplace.updates.budget')}</p>
        )}
        {dropped.length > 0 && (
          <Callout tone="warning">
            <ul className="list-disc ps-5">
              {dropped.map((version) => (
                <li key={version}>{t('marketplace.updates.dropped', { version })}</li>
              ))}
            </ul>
          </Callout>
        )}
      </div>
    </Panel>
  )
}

interface QueuedView {
  rows: UpdateRow[]
  dropped: string[]
}

export function UpdateQueuePanel({ t }: { t: T }) {
  // One read, kept in the state that can say it failed. This used to be two arrays whose `catch`
  // wrote `[]` - the value a successful read with nothing queued leaves - and the view returns null
  // for that, so a failed read drew nothing at all and the person was told nothing (#2854).
  const [read, setRead] = useState<ReadResult<QueuedView>>({ status: 'loading' })
  const [online, setOnline] = useState(true)
  const [busy, setBusy] = useState(false)
  const [applied, setApplied] = useState(0)

  const refresh = useCallback(async () => {
    try {
      const catalog = await apiGet<BrowseResponse>('/api/marketplace', { sort: 'installed' })
      const queued = queueFromCatalog(catalog)
      const pruned = pruneRemoved(queued, catalog)
      saveUpdates(pruned.queue)
      const next: UpdateRow[] = []
      for (const update of pruned.queue) {
        const detail = await apiGet<DetailResponse>('/api/marketplace', { id: update.themeId })
        // Already up to date, or withdrawn: the queue entry has nothing left to apply.
        if (!detail.update) continue
        next.push({ update, edited: detail.update.editedLocally, name: detail.listing.name })
      }
      setRead({
        status: 'ready',
        data: { rows: next, dropped: pruned.dropped.map((i) => i.toVersion) },
      })
    } catch (error) {
      setRead({ status: 'failed', error })
    }
  }, [])

  const updateRows = useCallback((change: (rows: UpdateRow[]) => UpdateRow[]) => {
    setRead((current) =>
      current.status === 'ready'
        ? { status: 'ready', data: { ...current.data, rows: change(current.data.rows) } }
        : current,
    )
  }, [])

  useEffect(() => {
    setOnline(typeof navigator === 'undefined' || navigator.onLine)
    void refresh()
    const onOnline = () => {
      setOnline(true)
      void refresh()
    }
    const onOffline = () => setOnline(false)
    const onChanged = () => void refresh()
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    window.addEventListener(UPDATES_CHANGED_EVENT, onChanged)
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
      window.removeEventListener(UPDATES_CHANGED_EVENT, onChanged)
    }
  }, [refresh])

  async function applyRow(row: UpdateRow, saveAsNew: boolean) {
    setBusy(true)
    try {
      await apiSend('/api/marketplace', 'POST', {
        action: 'update',
        id: row.update.themeId,
        saveAsNew,
      })
      saveUpdates(markApplied(loadUpdates(), row.update.themeId, row.update.toVersion))
      updateRows((current) => current.filter((item) => item.update.themeId !== row.update.themeId))
      setApplied((n) => n + 1)
      window.dispatchEvent(new Event(UPDATES_CHANGED_EVENT))
    } catch {
      /* The row stays queued; the item page reports the reason when the person opens it. */
    } finally {
      setBusy(false)
    }
  }

  const budgetLeft = Math.max(0, MAX_APPLIES_PER_OPEN - applied)

  return (
    <ReadOutcome
      state={read}
      what={t('marketplace.updates.title')}
      onRetry={() => void refresh()}
      isEmpty={(data) => data.rows.length === 0 && data.dropped.length === 0}
      empty={null}
    >
      {(data) => {
        // Rule 8 and rule 3: the plan decides what may apply, so the panel and the rules cannot disagree.
        const plan = planUpdates(
          data.rows.map((row) => row.update),
          {
            online,
            editedThemeIds: data.rows.filter((row) => row.edited).map((row) => row.update.themeId),
          },
        )
        const applicable = new Set(plan.apply.map((item) => item.themeId))
        return (
          <UpdateQueueView
            t={t}
            rows={data.rows}
            dropped={data.dropped}
            online={online}
            budgetLeft={budgetLeft}
            busy={busy}
            onApply={(row) => {
              if (!applicable.has(row.update.themeId)) return
              void applyRow(row, false)
            }}
            onKeepBoth={(row) => void applyRow(row, true)}
            onKeepMine={() => {
              /* Kept queued on purpose: the update waits and is offered again. */
            }}
            onSkip={(row) => {
              saveUpdates(skipUpdate(loadUpdates(), row.update.themeId, row.update.toVersion))
              updateRows((current) =>
                current.filter((item) => item.update.themeId !== row.update.themeId),
              )
            }}
          />
        )
      }}
    </ReadOutcome>
  )
}
