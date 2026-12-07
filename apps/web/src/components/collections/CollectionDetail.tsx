'use client'

/**
 * One collection (spec 05.39 KNW-520/521/522/523): the ordered list of notes.
 *
 * The list shows only what the reader can read: a note they cannot read is one
 * counted line with no title (KNW-521 rules 1 and 7), a trashed note stays
 * listed and dimmed so a restore brings it back (rule 2), and a note that no
 * longer exists leaves only when the owner runs cleanup (rule 6). A share is a
 * role on the LIST — view or edit — and never grants access to the notes in it
 * (KNW-522 rule 1).
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, FileText, GripVertical, Plus, Trash2, Users } from 'lucide-react'
import { COLLECTION_LIMITS } from '@learning-hub/core/knowledge/collections'
import { apiGet, apiSend } from '@/lib/transport'
import { readDeviceStorage } from '@/lib/device-storage'
import { pagesRequest } from '@/lib/pages-api'
import { pageLink } from '@/lib/page-navigation'
import { useStoredSetting } from '@/lib/settings-store'
import { Callout, EmptyState, IconButton, PageHeader, Panel, Skeleton } from '@/ui'
import { MotionSurface } from '@/motion'
import { useAppTranslator } from '@/lib/use-app-translator'
import './collections-lane-catalogs'
import { writeFailureText } from '@/lib/write-failure'

interface ItemRow {
  id: string
  noteId: string
  position: string
  state: 'readable' | 'trashed' | 'unreadable' | 'removed'
  title: string | null
}

interface CollectionDetailResponse {
  collection: {
    id: string
    name: string
    icon: string | null
    description: string | null
    itemCount: number
  }
  items: ItemRow[]
  hiddenCount: number
  removedCount: number
}

interface PageOption {
  id: string
  title: string
}

interface ShareRow {
  principalKind: string
  principalId: string
  role: 'view' | 'edit'
}

const WORKSPACE_KEY = 'pages-active-workspace'

async function activeWorkspaceId(): Promise<string | null> {
  const stored = typeof window === 'undefined' ? null : readDeviceStorage(WORKSPACE_KEY)
  if (stored) return stored
  const r = await pagesRequest<{ workspaces: Array<{ id: string }> }>('workspaces')
  return r.workspaces[0]?.id ?? null
}

export function CollectionDetail({ id }: { id: string }) {
  const router = useRouter()
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)

  const [workspaceId, setWorkspaceId] = useState<string | null>(null)
  const [data, setData] = useState<CollectionDetailResponse | null>(null)
  const [pages, setPages] = useState<PageOption[]>([])
  const [shares, setShares] = useState<ShareRow[]>([])
  const [error, setError] = useState<string | null>(null)
  const [reload, setReload] = useState(0)
  const refresh = useCallback(() => setReload((n) => n + 1), [])

  const [pick, setPick] = useState('')
  const [noteError, setNoteError] = useState<string | null>(null)
  const [cleanupNote, setCleanupNote] = useState<string | null>(null)
  const [sharePrincipal, setSharePrincipal] = useState('')
  const [shareRole, setShareRole] = useState<'view' | 'edit'>('view')
  const dragId = useRef<string | null>(null)

  useEffect(() => {
    // retry counter: bumping it re-runs this effect
    void reload
    let alive = true
    setError(null)
    activeWorkspaceId()
      .then(async (ws) => {
        if (!ws) throw new Error('no-workspace')
        if (alive) setWorkspaceId(ws)
        const base = `workspaceId=${encodeURIComponent(ws)}`
        const cid = encodeURIComponent(id)
        const [detail, pageList, shareList] = await Promise.all([
          apiGet<CollectionDetailResponse>(`/api/collections/${cid}?${base}`),
          pagesRequest<{ pages: PageOption[] }>('pages', ws).catch(() => ({ pages: [] })),
          apiGet<{ shares: ShareRow[] }>(
            `/api/collections/${encodeURIComponent(id)}/share?${base}`,
          ).catch(() => ({ shares: [] })),
        ])
        if (!alive) return
        setData(detail)
        setPages(pageList.pages)
        setShares(shareList.shares)
      })
      .catch((err) => {
        if (!alive) return
        setError(writeFailureText(err, 'failure.what.change'))
      })
    return () => {
      alive = false
    }
  }, [id, reload])

  const send = useCallback(
    async (path: string, method: 'POST' | 'PATCH' | 'PUT' | 'DELETE', body?: unknown) => {
      if (!workspaceId) return null
      const joiner = path.includes('?') ? '&' : '?'
      const result = await apiSend(
        `${path}${joiner}workspaceId=${encodeURIComponent(workspaceId)}`,
        method,
        body,
      )
      refresh()
      return result
    },
    [workspaceId, refresh],
  )

  async function addNote(noteId: string) {
    setNoteError(null)
    setPick('')
    const result = await send(`/api/collections/${encodeURIComponent(id)}/items`, 'POST', {
      noteId,
    })
    if (result && typeof result === 'object' && 'ok' in result && result.ok === false) {
      const code = (result as { error?: { code?: string } }).error?.code
      setNoteError(
        code === 'collection_full'
          ? t('collections.add-note.full', { limit: COLLECTION_LIMITS.itemsMax })
          : t('collections.add-note.invalid'),
      )
    }
  }

  async function move(noteId: string, beforeNoteId?: string) {
    await send(`/api/collections/${encodeURIComponent(id)}/items`, 'PATCH', {
      noteId,
      beforeNoteId,
    })
  }

  async function remove(noteId: string) {
    await send(
      `/api/collections/${encodeURIComponent(id)}/items?noteId=${encodeURIComponent(noteId)}`,
      'DELETE',
    )
  }

  async function cleanup() {
    const result = await send(`/api/collections/${encodeURIComponent(id)}/cleanup`, 'POST')
    if (result && typeof result === 'object' && 'removed' in result) {
      const counts = result as { removed: number; keptTrashed: number }
      setCleanupNote(
        t('collections.cleanup.done', { removed: counts.removed, kept: counts.keptTrashed }),
      )
    }
  }

  async function share() {
    const principalId = sharePrincipal.trim()
    if (!principalId) return
    setSharePrincipal('')
    await send(`/api/collections/${encodeURIComponent(id)}/share`, 'PUT', {
      principalKind: principalId.includes('@') ? 'user' : 'link',
      principalId,
      role: shareRole,
    })
  }

  const candidates = useMemo(() => {
    const term = pick.trim().toLowerCase()
    const inList = new Set((data?.items ?? []).map((item) => item.noteId))
    return pages
      .filter((page) => !inList.has(page.id))
      .filter((page) => (term ? page.title.toLowerCase().includes(term) : true))
      .slice(0, 8)
  }, [pages, pick, data])

  if (error) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-6">
        <Callout tone="danger">
          {t('collections.error')}
          <button type="button" onClick={refresh} className="ms-2 font-medium underline">
            {t('collections.retry')}
          </button>
        </Callout>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-6">
        <Skeleton className="h-8 w-56" />
        <div className="mt-4 space-y-2">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6">
      <Link href="/collections" className="inline-flex items-center gap-1 text-sm text-tertiary">
        <ArrowLeft className="h-4 w-4 rtl:-scale-x-100" />
        {t('collections.title')}
      </Link>
      <PageHeader
        title={`${data.collection.icon ? `${data.collection.icon} ` : ''}${data.collection.name}`}
        subtitle={data.collection.description ?? undefined}
      />

      <Panel className="mt-4 p-3">
        <label className="block">
          <span className="sr-only">{t('collections.add-note.placeholder')}</span>
          <input
            value={pick}
            onChange={(e) => setPick(e.target.value)}
            placeholder={t('collections.add-note.placeholder')}
            className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm dark:border-(--hub-border) dark:bg-transparent"
          />
        </label>
        {pick.trim() ? (
          <ul className="mt-2 space-y-1">
            {candidates.map((page) => (
              <li key={page.id}>
                <button
                  type="button"
                  onClick={() => void addNote(page.id)}
                  className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-start text-sm hover:bg-neutral-100 dark:hover:bg-neutral-800"
                >
                  <Plus className="h-4 w-4 text-tertiary" />
                  <span className="truncate">{page.title}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        {noteError ? (
          <p role="alert" dir="auto" className="mt-2 text-sm text-danger-text">
            {noteError}
          </p>
        ) : null}
      </Panel>

      {data.items.length === 0 ? (
        <div className="mt-4">
          <EmptyState icon={<FileText className="h-6 w-6" />} title={t('collections.empty.items')}>
            {t('collections.empty.items.hint')}
          </EmptyState>
        </div>
      ) : (
        <MotionSurface id="collections.detail" as="ul" className="mt-4 space-y-2">
          {data.items.map((item, index) => (
            <li
              key={item.id}
              draggable
              tabIndex={0}
              onKeyDown={(e) => {
                // KNW-523 rule 6: Delete removes the selected row.
                if (e.key === 'Delete') void remove(item.noteId)
              }}
              onDragStart={(e) => {
                dragId.current = item.noteId
                e.dataTransfer.effectAllowed = 'move'
              }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault()
                const dragged = dragId.current
                dragId.current = null
                if (dragged && dragged !== item.noteId) void move(dragged, item.noteId)
              }}
              className={`flex items-center gap-2 rounded-xl border border-neutral-200 px-3 py-2.5 dark:border-(--hub-border) ${
                item.state === 'trashed' ? 'opacity-60' : ''
              }`}
              data-collection-item={item.noteId}
              data-state={item.state}
            >
              <GripVertical
                className="h-4 w-4 shrink-0 cursor-grab text-faint"
                aria-label={t('collections.drag.hint')}
              />
              <span className="w-6 shrink-0 text-xs text-tertiary">{index + 1}</span>
              <div className="min-w-0 flex-1">
                {item.state === 'trashed' ? (
                  <>
                    <span className="truncate text-sm">{item.title}</span>
                    <p className="text-xs text-tertiary">{t('collections.trashed.hint')}</p>
                  </>
                ) : (
                  <Link href={pageLink(item.noteId)} className="truncate text-sm hover:underline">
                    {item.title}
                  </Link>
                )}
              </div>
              <IconButton label={t('collections.remove')} onClick={() => void remove(item.noteId)}>
                <Trash2 className="h-4 w-4" />
              </IconButton>
            </li>
          ))}
        </MotionSurface>
      )}

      {data.hiddenCount > 0 ? (
        <p className="mt-3 text-xs text-tertiary">
          {t('collections.hidden', { count: data.hiddenCount })}
        </p>
      ) : null}

      {data.removedCount > 0 ? (
        <div className="mt-3">
          <Callout tone="warning">
            {t('collections.removed', { count: data.removedCount })}
            <button
              type="button"
              onClick={() => void cleanup()}
              className="ms-2 font-medium underline"
            >
              {t('collections.cleanup')}
            </button>
          </Callout>
        </div>
      ) : null}
      {cleanupNote ? <p className="mt-2 text-xs text-tertiary">{cleanupNote}</p> : null}

      <Panel className="mt-6 p-4">
        <h2 className="flex items-center gap-2 text-sm font-medium">
          <Users className="h-4 w-4" />
          {t('collections.share.title')}
        </h2>
        <p className="mt-1 text-xs text-tertiary">{t('collections.share.hint')}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <input
            value={sharePrincipal}
            onChange={(e) => setSharePrincipal(e.target.value)}
            placeholder={t('collections.share.principal.placeholder')}
            className="flex-1 rounded-lg border border-neutral-300 px-3 py-2 text-sm dark:border-(--hub-border) dark:bg-transparent"
          />
          <select
            value={shareRole}
            onChange={(e) => setShareRole(e.target.value === 'edit' ? 'edit' : 'view')}
            className="rounded-lg border border-neutral-300 px-2 py-2 text-sm dark:border-(--hub-border) dark:bg-transparent"
          >
            <option value="view">{t('collections.share.role.view')}</option>
            <option value="edit">{t('collections.share.role.edit')}</option>
          </select>
          <button
            type="button"
            onClick={() => void share()}
            className="rounded-lg bg-neutral-900 px-3 py-2 text-sm font-medium text-white dark:bg-white dark:text-neutral-900"
          >
            {t('collections.share.add')}
          </button>
        </div>
        {shares.length === 0 ? (
          <p className="mt-3 text-xs text-tertiary">{t('collections.share.none')}</p>
        ) : (
          <ul className="mt-3 space-y-1">
            {shares.map((row) => (
              <li
                key={`${row.principalKind}:${row.principalId}`}
                className="flex items-center justify-between gap-2 text-sm"
                data-share={`${row.principalKind}:${row.principalId}`}
              >
                <span className="truncate">{row.principalId}</span>
                <span className="text-xs text-tertiary">
                  {row.role === 'edit'
                    ? t('collections.share.role.edit')
                    : t('collections.share.role.view')}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    void send(
                      `/api/collections/${encodeURIComponent(id)}/share?principalKind=${encodeURIComponent(row.principalKind)}&principalId=${encodeURIComponent(row.principalId)}`,
                      'DELETE',
                    )
                  }
                  className="text-xs font-medium text-danger-text"
                >
                  {t('collections.share.revoke')}
                </button>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <div className="mt-6">
        <button
          type="button"
          onClick={async () => {
            await send(`/api/collections/${encodeURIComponent(id)}`, 'DELETE')
            router.push('/collections')
          }}
          className="text-sm font-medium text-danger-text"
        >
          {t('collections.delete')}
        </button>
      </div>
    </div>
  )
}
