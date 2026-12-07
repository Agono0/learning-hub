'use client'

/**
 * The reading inbox (spec 18/06 RWF-009 and RWF-011): what to read later, grouped by why.
 *
 * The queue is the list the core sorted (`sortReadingQueue`), so the order on screen is the order the
 * rules describe: this week, reference, course, fun, then everything without a reason. The counts come
 * from the same rows, and the three states are told apart, because "nothing saved" and "everything
 * read" ask for different next steps.
 *
 * The import posts the file's text, not the file: the parser is the same one the native app and the
 * CLI run, and nothing is fetched during an import (RWF-011 rule 5).
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import Link from 'next/link'
import { BookMarked, Check, ExternalLink, FolderDown, Trash2, X } from 'lucide-react'
import { apiGet, apiSend } from '@/lib/transport'
import { Button } from '@/ui'
import { useReadingTranslator } from '@/components/reading/reading-locale'
import {
  READING_REASONS,
  nextUnread,
  queueState,
  reasonHintKey,
  reasonLabelKey,
  sortReadingQueue,
  type QueueReason,
  type ReadingQueueItem,
  type ReasonCounts,
} from '@learning-hub/core/reading/inbox'

interface InboxResponse {
  items: ReadingQueueItem[]
  counts: ReasonCounts
  next: ReadingQueueItem | null
  state: 'empty' | 'read' | 'waiting'
}

interface ImportSummary {
  added: number
  skippedDuplicates: number
  failed: number
  folders: string[]
  truncated: boolean
}

type Filter = QueueReason | 'all'

const FILTERS: readonly Filter[] = ['all', ...READING_REASONS, null]

export function ReadingInboxPanel({ className }: { className?: string }) {
  const { t } = useReadingTranslator()
  const [items, setItems] = useState<ReadingQueueItem[]>([])
  const [counts, setCounts] = useState<ReasonCounts | null>(null)
  const [state, setState] = useState<'empty' | 'read' | 'waiting' | 'failed'>('empty')
  const [loadError, setLoadError] = useState<unknown>(null)
  const [filter, setFilter] = useState<Filter>('all')
  const [note, setNote] = useState<string | null>(null)
  const [importing, setImporting] = useState(false)
  const [busy, setBusy] = useState(false)
  const fileRef = useRef<HTMLInputElement | null>(null)

  const load = useCallback(async () => {
    try {
      const res = await apiGet<InboxResponse>('/api/reading/inbox')
      setItems(sortReadingQueue(res.items))
      setCounts(res.counts)
      setState(res.state)
      setLoadError(null)
    } catch (error) {
      // A request that failed is not a queue with nothing in it: saying "nothing saved yet" here
      // would claim something about the person's reading that the failed read never established.
      setItems([])
      setCounts(null)
      setLoadError(error)
      setState('failed')
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const visible = useMemo(
    () => (filter === 'all' ? items : items.filter((item) => (item.reason ?? null) === filter)),
    [items, filter],
  )

  const next = useMemo(() => nextUnread(items), [items])

  const patch = async (item: ReadingQueueItem, body: Record<string, unknown>) => {
    setBusy(true)
    try {
      await apiSend(`/api/reading/inbox/${item.id}`, 'PATCH', body)
      await load()
    } catch {
      setNote(t('l18.inbox.error'))
    } finally {
      setBusy(false)
    }
  }

  const remove = async (item: ReadingQueueItem) => {
    setBusy(true)
    try {
      await apiSend(`/api/reading/inbox/${item.id}`, 'DELETE')
      await load()
    } catch {
      setNote(t('l18.inbox.error'))
    } finally {
      setBusy(false)
    }
  }

  const importFile = async (file: File) => {
    setImporting(true)
    setNote(null)
    try {
      const html = await file.text()
      const summary = await apiSend<ImportSummary & { ok: true }>(
        '/api/reading/import-bookmarks',
        'POST',
        { html, fileName: file.name },
      )
      setNote(
        summary.added === 0 && summary.failed === 0 && summary.skippedDuplicates === 0
          ? t('l18.inbox.import.empty')
          : t('l18.inbox.import.result', {
              added: String(summary.added),
              skipped: String(summary.skippedDuplicates),
              failed: String(summary.failed),
            }) + (summary.truncated ? ` ${t('l18.inbox.import.truncated')}` : ''),
      )
      await load()
    } catch {
      setNote(t('l18.inbox.import.empty'))
    } finally {
      setImporting(false)
    }
  }

  return (
    <section className={className} data-testid="reading-inbox">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-medium">{t('l18.inbox.title')}</h2>
          <p className="text-xs text-tertiary">{t('l18.inbox.subtitle')}</p>
        </div>
        <div className="flex items-center gap-2">
          {next ? (
            <Button
              size="sm"
              onClick={() => {
                if (next.sourceId) window.location.assign(`/reading/${next.sourceId}`)
                else if (next.url) window.open(next.url, '_blank', 'noopener,noreferrer')
              }}
            >
              <BookMarked aria-hidden className="size-4" />
              {t('l18.inbox.continue')}
            </Button>
          ) : null}
          <Button
            size="sm"
            variant="secondary"
            disabled={importing}
            onClick={() => fileRef.current?.click()}
            data-testid="inbox-import"
          >
            <FolderDown aria-hidden className="size-4" />
            {t('l18.inbox.import.choose')}
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept=".html,.htm,text/html"
            className="hidden"
            aria-label={t('l18.inbox.import.title')}
            onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (file) void importFile(file)
            }}
          />
        </div>
      </header>

      {counts ? (
        <p className="mt-1 text-xs text-tertiary" data-testid="inbox-counts">
          {t('l18.inbox.counts', {
            unread: counts.unread,
            total: counts.total,
          })}
        </p>
      ) : null}

      {state === 'failed' ? (
        <div className="mt-4">
          <LocalizedLoadFailure
            error={loadError}
            what={t('l18.inbox.title')}
            onRetry={() => void load()}
          />
        </div>
      ) : state === 'empty' ? (
        <div className="mt-4 rounded-2xl border border-dashed border-neutral-200 dark:border-(--hub-border) p-4">
          <p className="text-sm font-medium">{t('l18.inbox.empty.title')}</p>
          <p className="mt-1 text-xs text-tertiary">{t('l18.inbox.empty.hint')}</p>
        </div>
      ) : (
        <>
          {state === 'read' ? (
            <p className="mt-3 text-sm text-tertiary">{t('l18.inbox.allRead')}</p>
          ) : null}
          <nav aria-label={t('l18.inbox.title')} className="mt-3 flex flex-wrap gap-1.5">
            {FILTERS.map((value) => {
              const active = value === filter
              const label = value === 'all' ? t('l18.inbox.filter.all') : t(reasonLabelKey(value))
              const count =
                value === 'all'
                  ? (counts?.total ?? 0)
                  : value === null
                    ? (counts?.none ?? 0)
                    : (counts?.byReason[value] ?? 0)
              return (
                <button
                  key={value ?? 'none'}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilter(value)}
                  className={`inline-flex min-h-9 items-center gap-1.5 rounded-xl px-2.5 text-xs ${
                    active
                      ? 'bg-neutral-100 font-medium text-secondary dark:bg-(--hub-panel)'
                      : 'text-tertiary hover:text-secondary'
                  }`}
                >
                  {label}
                  <span className="rounded-md bg-neutral-200/60 px-1 text-[10px] dark:bg-white/10">
                    {count}
                  </span>
                </button>
              )
            })}
          </nav>

          <ul
            className="mt-3 divide-y divide-neutral-200 dark:divide-(--hub-border)"
            data-testid="inbox-list"
          >
            {visible.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center gap-2 py-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm">
                    {item.sourceId ? (
                      <Link href={`/reading/${item.sourceId}`} className="hover:underline">
                        {item.title}
                      </Link>
                    ) : item.url ? (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="hover:underline"
                      >
                        {item.title}
                      </a>
                    ) : (
                      item.title
                    )}
                  </p>
                  <p className="truncate text-[11px] text-tertiary">
                    {t(reasonLabelKey(item.reason))}
                    {item.folder ? ` · ${t('l18.inbox.folder', { folder: item.folder })}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  {item.reason !== null ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={busy}
                      title={t(reasonHintKey(item.reason))}
                      onClick={() => void patch(item, { reason: null })}
                    >
                      <X aria-hidden className="size-3.5" />
                      <span className="sr-only">{t('l18.inbox.clearReason')}</span>
                    </Button>
                  ) : null}
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busy}
                    onClick={() => void patch(item, { read: item.readAt === null })}
                  >
                    <Check aria-hidden className="size-3.5" />
                    <span className="sr-only">
                      {item.readAt === null ? t('l18.inbox.markRead') : t('l18.inbox.markUnread')}
                    </span>
                  </Button>
                  {item.url ? (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex min-h-9 items-center px-1.5 text-tertiary hover:text-secondary h-6 [@media(pointer:coarse)]:min-h-11"
                      title={t('l18.inbox.open')}
                    >
                      <ExternalLink aria-hidden className="size-3.5" />
                      <span className="sr-only">{t('l18.inbox.open')}</span>
                    </a>
                  ) : null}
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busy}
                    onClick={() => void remove(item)}
                    title={t('l18.inbox.remove')}
                  >
                    <Trash2 aria-hidden className="size-3.5" />
                    <span className="sr-only">{t('l18.inbox.remove')}</span>
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {note ? (
        <p className="mt-3 text-xs text-secondary" role="status">
          {note}
        </p>
      ) : null}
      <p className="mt-2 text-[11px] text-tertiary">{t('l18.inbox.import.hint')}</p>
    </section>
  )
}
