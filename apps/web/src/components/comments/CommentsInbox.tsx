'use client'

/**
 * The comment inbox (spec 09 COL-029): every thread that needs the reader —
 * mentions, threads they started, replies, resolved — across the workspace's
 * pages, newest activity first. Filters are tabs with counts, a page is 50
 * entries with "load more", opening an entry marks it read, and "mark all
 * read" clears the inbox without deleting anything. The `assigned` tab stays
 * disabled until review requests (COL-036) land, and says why.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Check, MessageSquare } from 'lucide-react'
import { INBOX_FILTERS, inboxCountBadge, type InboxFilter } from '@learning-hub/core/comments/index'
import { MotionItem, MotionSurface } from '@/motion'
import { readDeviceStorage } from '@/lib/device-storage'
import { apiGet, apiSend } from '@/lib/transport'
import { pagesRequest } from '@/lib/pages-api'
import { pageLink } from '@/lib/page-navigation'
import { useStoredSetting } from '@/lib/settings-store'
import { Badge, Button, EmptyState, PageHeader, Panel, Skeleton } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import './comments-lane-catalogs'
import { localizedFailureText } from '@/lib/localized-failure'
import { writeFailureText } from '@/lib/write-failure'

interface InboxRow {
  threadId: string
  pageId: string
  pageTitle: string
  preview: string
  commentCount: number
  resolved: boolean
  lastActivityAt: number
  memberships: InboxFilter[]
  unread: boolean
}

interface InboxResponse {
  entries: InboxRow[]
  hasMore: boolean
  nextOffset: number
  unread: number
  counts: Record<InboxFilter, number>
}

const WORKSPACE_KEY = 'pages-active-workspace'

/** The workspace the /p page last used, else the first one (same rule as Bookmarks). */
async function activeWorkspaceId(): Promise<string | null> {
  const stored = typeof window === 'undefined' ? null : readDeviceStorage(WORKSPACE_KEY)
  if (stored) return stored
  const r = await pagesRequest<{ workspaces: Array<{ id: string }> }>('workspaces')
  return r.workspaces[0]?.id ?? null
}

function inboxQuery(workspaceId: string, filter: InboxFilter, offset: number): string {
  const params = new URLSearchParams({ workspaceId, filter, offset: String(offset) })
  return params.toString()
}

export function CommentsInbox() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [workspaceId, setWorkspaceId] = useState<string | null>(null)
  const [filter, setFilter] = useState<InboxFilter>('all')
  const [rows, setRows] = useState<InboxRow[]>([])
  const [counts, setCounts] = useState<Record<InboxFilter, number> | null>(null)
  const [unread, setUnread] = useState(0)
  const [hasMore, setHasMore] = useState(false)
  const [nextOffset, setNextOffset] = useState(0)
  const [loading, setLoading] = useState(true)
  const [failure, setFailure] = useState<{ err: unknown } | null>(null)
  // A "load more" that failed is not a list that failed: the fifty rows already
  // on screen are still good, and the retry resumes from the offset it stopped at.
  const [appendFailure, setAppendFailure] = useState<{ err: unknown; offset: number } | null>(null)
  // A read receipt that did not land leaves the row looking read. The row is put
  // back and the failure is said out loud.
  const [receiptFailure, setReceiptFailure] = useState<unknown>(null)

  const load = useCallback(
    async (ws: string, nextFilter: InboxFilter, offset: number, append: boolean) => {
      setFailure(null)
      setAppendFailure(null)
      try {
        const r = await apiGet<InboxResponse>(
          `/api/comments/inbox?${inboxQuery(ws, nextFilter, offset)}`,
        )
        setRows((prev) => (append ? [...prev, ...r.entries] : r.entries))
        setCounts(r.counts)
        setUnread(r.unread)
        setHasMore(r.hasMore)
        setNextOffset(r.nextOffset)
      } catch (err) {
        if (append) setAppendFailure({ err, offset })
        else setFailure({ err })
      } finally {
        setLoading(false)
      }
    },
    [],
  )

  useEffect(() => {
    let cancelled = false
    activeWorkspaceId()
      .then((ws) => {
        if (cancelled || !ws) {
          if (!ws) setLoading(false)
          return
        }
        setWorkspaceId(ws)
        void load(ws, 'all', 0, false)
      })
      .catch((err: unknown) => {
        // Finding the workspace failed: say so, not an endless skeleton.
        if (cancelled) return
        setFailure({ err })
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [load])

  const pickFilter = (next: InboxFilter) => {
    setFilter(next)
    setLoading(true)
    if (workspaceId) void load(workspaceId, next, 0, false)
  }

  const markRead = (row: InboxRow) => {
    if (!row.unread || !workspaceId) return
    setReceiptFailure(null)
    setRows((prev) => prev.map((r) => (r.threadId === row.threadId ? { ...r, unread: false } : r)))
    setUnread((n) => Math.max(0, n - 1))
    void apiSend(`/api/comments/inbox/read?workspaceId=${workspaceId}`, 'POST', {
      threadIds: [row.threadId],
    }).catch((err: unknown) => {
      // The receipt did not land, so the row is not read. Put it back rather
      // than leave a count that disagrees with the server.
      setRows((prev) => prev.map((r) => (r.threadId === row.threadId ? { ...r, unread: true } : r)))
      setUnread((n) => n + 1)
      setReceiptFailure(err)
    })
  }

  const clearAll = () => {
    if (!workspaceId) return
    setReceiptFailure(null)
    const wasUnread = rows.filter((r) => r.unread).map((r) => r.threadId)
    setRows((prev) => prev.map((r) => ({ ...r, unread: false })))
    setUnread(0)
    void apiSend(`/api/comments/inbox/read?workspaceId=${workspaceId}`, 'POST', {
      all: true,
    }).catch((err: unknown) => {
      const back = new Set(wasUnread)
      setRows((prev) => prev.map((r) => (back.has(r.threadId) ? { ...r, unread: true } : r)))
      setUnread(wasUnread.length)
      setReceiptFailure(err)
    })
  }

  const fmt = useMemo(
    () =>
      new Intl.DateTimeFormat(locale === 'ar' ? 'ar-EG' : 'en', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }),
    [locale],
  )

  return (
    <div className="mx-auto max-w-3xl p-6">
      <PageHeader
        title={t('route.title.comments')}
        actions={
          <div className="flex items-center gap-2">
            {unread > 0 ? <Badge>{t('comments.inbox.unread', { count: unread })}</Badge> : null}
            <Button variant="ghost" onClick={clearAll} disabled={unread === 0}>
              <Check className="me-1 inline h-4 w-4" aria-hidden />
              {t('comments.inbox.clear')}
            </Button>
          </div>
        }
      />
      {receiptFailure ? (
        <p role="alert" className="mb-3 text-sm text-danger-text">
          {writeFailureText(receiptFailure, 'failure.what.change')}
        </p>
      ) : null}
      <div
        className="mb-4 flex flex-wrap gap-2"
        role="tablist"
        aria-label={t('route.title.comments')}
      >
        {INBOX_FILTERS.map((f) => {
          const disabled = f === 'assigned'
          return (
            <button
              key={f}
              role="tab"
              aria-selected={filter === f}
              aria-disabled={disabled}
              title={disabled ? t('comments.inbox.assigned-pending') : undefined}
              onClick={() => !disabled && pickFilter(f)}
              className={`rounded-full border px-3 py-1 text-sm ${
                filter === f
                  ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-200'
                  : 'border-neutral-300 text-neutral-600 dark:border-neutral-700 dark:text-neutral-300'
              } ${disabled ? 'cursor-not-allowed opacity-50' : ''}`}
            >
              {t(`comments.inbox.filter.${f}`)}
              {counts ? ` (${inboxCountBadge(counts[f] ?? 0)})` : ''}
            </button>
          )
        })}
      </div>
      {loading ? (
        <Skeleton className="h-40 w-full" />
      ) : failure && rows.length === 0 ? (
        <Panel>
          <p role="alert" className="text-sm text-danger-text">
            {localizedFailureText('load', failure.err, t('s4.failure.what.commentInbox'), t)}
          </p>
          <Button
            variant="ghost"
            className="mt-2"
            onClick={() => {
              setLoading(true)
              if (workspaceId) {
                void load(workspaceId, filter, 0, false)
              } else {
                activeWorkspaceId()
                  .then((ws) => {
                    if (!ws) return setLoading(false)
                    setWorkspaceId(ws)
                    void load(ws, filter, 0, false)
                  })
                  .catch((err: unknown) => {
                    setFailure({ err })
                    setLoading(false)
                  })
              }
            }}
          >
            {t('s4.failure.retry')}
          </Button>
        </Panel>
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<MessageSquare className="h-8 w-8" aria-hidden />}
          title={t(`comments.inbox.empty.${filter}`)}
        />
      ) : (
        <>
          {appendFailure ? (
            <Panel className="mb-3">
              <p role="alert" className="text-sm text-danger-text">
                {localizedFailureText(
                  'load',
                  appendFailure.err,
                  t('s4.failure.what.commentInbox'),
                  t,
                )}
              </p>
              <Button
                variant="ghost"
                className="mt-2"
                onClick={() =>
                  workspaceId && void load(workspaceId, filter, appendFailure.offset, true)
                }
              >
                {t('s4.failure.retry')}
              </Button>
            </Panel>
          ) : null}
          <MotionSurface id="comments.inbox" as="ul" className="space-y-2">
            {rows.map((row, i) => (
              <MotionItem key={row.threadId} index={i}>
                <Link
                  prefetch={false}
                  href={pageLink(row.pageId)}
                  onClick={() => markRead(row)}
                  data-testid={`inbox-row-${row.threadId}`}
                  data-unread={row.unread || undefined}
                  className="block rounded-xl border border-neutral-200/70 bg-white/60 p-3 backdrop-blur hover:border-indigo-300 dark:border-neutral-700/60 dark:bg-neutral-900/50"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-sm font-medium text-neutral-800 dark:text-neutral-100">
                      {row.unread ? (
                        <span
                          data-testid="inbox-unread-dot"
                          aria-label={t('comments.inbox.unread-one')}
                          className="inline-block h-2 w-2 rounded-full bg-indigo-500"
                        />
                      ) : null}
                      <span dir="auto">{row.pageTitle}</span>
                    </span>
                    <span className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                      {row.resolved ? <Badge>{t('comments.inbox.resolved')}</Badge> : null}
                      <span>{t('comments.inbox.comments', { count: row.commentCount })}</span>
                      <time dateTime={new Date(row.lastActivityAt).toISOString()}>
                        {fmt.format(row.lastActivityAt)}
                      </time>
                    </span>
                  </div>
                  {row.preview ? (
                    <p dir="auto" className="mt-1 text-sm text-neutral-600 dark:text-neutral-300">
                      {row.preview}
                    </p>
                  ) : null}
                </Link>
              </MotionItem>
            ))}
          </MotionSurface>
        </>
      )}
      {hasMore ? (
        <div className="mt-4 text-center">
          <Button
            variant="ghost"
            onClick={() => workspaceId && void load(workspaceId, filter, nextOffset, true)}
          >
            {t('comments.inbox.load-more')}
          </Button>
        </div>
      ) : null}
    </div>
  )
}
