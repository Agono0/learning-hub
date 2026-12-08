'use client'

/**
 * Bookmarks (spec 04.02 PGS-051): the standalone /bookmarks surface. Two sections — the
 * ungrouped list and the user's groups — each ordered by the fractional order index the
 * server keeps. Drag a row onto another row to land before it, or onto a section header to
 * land at the end of that section; every drop is one PATCH move. Broken targets (a trashed
 * or deleted page) stay listed with a notice instead of vanishing, and revive on their own
 * when the target comes back. Kinds are page, external URL and tag (a registry tag, shown
 * under its current name and opening the tag's search).
 *
 * Drag is not the only way to move a row (KNW-523 rule 6): two arrows on every row step it up
 * or down inside its own section, and the group picker on the row is the group change. The
 * arrows stop at the section edge instead of spilling into the next group, so a group change
 * never happens as a side effect of a step.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import {
  AlertTriangle,
  Bookmark as BookmarkIcon,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileText,
  Folder,
  FolderPlus,
  GripVertical,
  Hash,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
import { apiGet, apiSend } from '@/lib/transport'
import { readDeviceStorage } from '@/lib/device-storage'
import { pagesRequest } from '@/lib/pages-api'
import { pageLink } from '@/lib/page-navigation'
import { useStoredSetting } from '@/lib/settings-store'
import { Badge, Button, Callout, EmptyState, IconButton, PageHeader, Panel, Skeleton } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l2-pages-graph'
import { writeFailureText } from '@/lib/write-failure'
import { LoadFailure } from '@/ui/LoadFailure'

interface BookmarkRow {
  id: string
  kind: string
  target: string
  title: string | null
  groupId: string | null
  orderIndex: string
  broken: boolean
  createdAt: string
}
interface GroupRow {
  id: string
  name: string
  orderIndex: string
}
interface BookmarksResponse {
  ungrouped: BookmarkRow[]
  groups: (GroupRow & { bookmarks: BookmarkRow[] })[]
}
interface PageOption {
  id: string
  title: string
}

const WORKSPACE_KEY = 'pages-active-workspace'

/** Resolve the workspace the /p page last used, else the first one (QuickSwitcher rule). */
async function activeWorkspaceId(): Promise<string | null> {
  const stored = typeof window === 'undefined' ? null : readDeviceStorage(WORKSPACE_KEY)
  if (stored) return stored
  const r = await pagesRequest<{ workspaces: Array<{ id: string }> }>('workspaces')
  return r.workspaces[0]?.id ?? null
}

function tagSearchHref(name: string): string {
  return `/search?q=${encodeURIComponent(/\s/.test(name) ? `tag:"${name}"` : `tag:${name}`)}`
}

/**
 * The list area's height, in both states, and the same height for every shelf (#5871).
 *
 * The loading state is not a placeholder the size of three blocks: it stands in for the shelf, so it
 * takes the height the shelf takes and the swap fills it instead of pushing everything below it
 * down. A minimum alone only covered a short shelf: past 20rem the shelf grew the page as the rows
 * arrived, and everything below moved by the difference, which is the layout shift the reservation
 * was for. So the region is a fixed height that scrolls, not a minimum that grows. A shelf longer
 * than the region keeps the page still and scrolls inside it, which is the one thing a reader
 * arriving at this screen must not have to re-find.
 */
const LIST_AREA = 'h-[20rem] space-y-5 overflow-y-auto'

export function Bookmarks() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)

  const [workspaceId, setWorkspaceId] = useState<string | null>(null)
  const [data, setData] = useState<BookmarksResponse | null>(null)
  const [pages, setPages] = useState<PageOption[]>([])
  const [loading, setLoading] = useState(true)
  // The read keeps its own error, apart from the two writes' sentences: the list failing to load
  // and a delete failing to land are different situations and only one of them can be retried
  // from here (#3953).
  const [readError, setReadError] = useState<unknown>(null)
  const [error, setError] = useState<string | null>(null)
  const [reload, setReload] = useState(0)
  const refresh = useCallback(() => setReload((n) => n + 1), [])

  const [linkDraft, setLinkDraft] = useState('')
  const [linkError, setLinkError] = useState<string | null>(null)
  const [pagePick, setPagePick] = useState('')
  const [tags, setTags] = useState<Array<{ id: string; name: string; color: string | null }>>([])
  const [tagPick, setTagPick] = useState('')
  const [groupDraft, setGroupDraft] = useState('')
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null)
  const [confirmDeleteGroup, setConfirmDeleteGroup] = useState<string | null>(null)
  const [groupDeleteError, setGroupDeleteError] = useState<string | null>(null)
  const [removed, setRemoved] = useState<{ id: string; title: string } | null>(null)
  const dragId = useRef<string | null>(null)

  useEffect(() => {
    // retry counter: bumping it re-runs this effect
    void reload
    let alive = true
    setLoading(true)
    setReadError(null)
    // Tags are the registry's; a failed read only hides the tag picker.
    apiGet<{ tags: Array<{ id: string; name: string; color: string | null }> }>('/api/tags')
      .then((r) => alive && setTags(r.tags))
      .catch(() => undefined)
    activeWorkspaceId()
      .then(async (ws) => {
        if (!ws) throw new Error('no-workspace')
        if (alive) setWorkspaceId(ws)
        const [list, pageList] = await Promise.all([
          apiGet<BookmarksResponse>(`/api/bookmarks?workspaceId=${encodeURIComponent(ws)}`),
          pagesRequest<{ pages: PageOption[] }>('pages', ws).catch(() => ({ pages: [] })),
        ])
        if (!alive) return
        setData(list)
        setPages(pageList.pages)
        setLoading(false)
      })
      .catch((err) => {
        if (!alive) return
        setReadError(err)
        setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [reload])

  const api = useCallback(
    async <T,>(path: string, method: 'POST' | 'PUT' | 'PATCH' | 'DELETE', body?: unknown) => {
      if (!workspaceId) return null
      const joiner = path.includes('?') ? '&' : '?'
      const result = await apiSend<T>(
        `${path}${joiner}workspaceId=${encodeURIComponent(workspaceId)}`,
        method,
        body,
      )
      refresh()
      return result
    },
    [workspaceId, refresh],
  )

  /**
   * Removes one bookmark and keeps what the row said, so the page can offer the
   * door back. A failed remove is stated instead of swallowed: the old code
   * dropped the promise, so a refusal looked exactly like a success.
   */
  async function removeOne(b: BookmarkRow) {
    setRemoved(null)
    try {
      await api(`/api/bookmarks/${encodeURIComponent(b.id)}`, 'DELETE')
      setError(null)
      setRemoved({ id: b.id, title: b.title?.trim() || b.target })
    } catch (err) {
      setError(writeFailureText(err, 'failure.what.bookmark'))
    }
  }

  async function undoRemove() {
    if (!removed) return
    try {
      await api(`/api/bookmarks/${encodeURIComponent(removed.id)}`, 'PUT')
      setError(null)
      setRemoved(null)
    } catch (err) {
      setError(writeFailureText(err, 'failure.what.bookmark'))
    }
  }

  async function addLink() {
    const target = linkDraft.trim()
    if (!/^https?:\/\//.test(target)) {
      setLinkError(t('bookmarks.add-link.invalid'))
      return
    }
    setLinkError(null)
    try {
      await api('/api/bookmarks', 'POST', { kind: 'url', target })
      setLinkDraft('')
    } catch (err) {
      // The typed link stays so the person can retry it, and the refusal is said.
      setLinkError(writeFailureText(err, 'failure.what.thatLink'))
    }
  }

  async function deleteGroup(id: string, keep: boolean) {
    setGroupDeleteError(null)
    try {
      await api(`/api/bookmarks/groups/${encodeURIComponent(id)}${keep ? '?keep=1' : ''}`, 'DELETE')
      setConfirmDeleteGroup(null)
    } catch (err) {
      // The confirm stays open: closing it would leave the group in place with no word.
      setGroupDeleteError(writeFailureText(err, 'failure.what.group'))
    }
  }

  async function addPage() {
    if (!pagePick) return
    const target = pagePick
    setPagePick('')
    await api('/api/bookmarks', 'POST', { kind: 'page', target })
  }

  async function addTag() {
    if (!tagPick) return
    const target = tagPick
    setTagPick('')
    await api('/api/bookmarks', 'POST', { kind: 'tag', target })
  }

  async function move(id: string, groupId: string | null, beforeId?: string) {
    await api(`/api/bookmarks/${encodeURIComponent(id)}`, 'PATCH', { groupId, beforeId })
  }

  /**
   * The keyboard reorder, the same shape CollectionsIndex carries: one arrow is one sibling
   * step, and the payload is the one the drop sends - `beforeId` is the row the bookmark
   * lands before, `undefined` the end of the section. The step is bounded by the section the
   * row is in: the first row has no up step and the last row has no down step, because a
   * step that crossed the section edge would change the bookmark's group as a side effect,
   * and a group change is the picker's job, stated as one.
   */
  async function moveBy(id: string, delta: number, list: BookmarkRow[], groupId: string | null) {
    const index = list.findIndex((row) => row.id === id)
    const target = index + delta
    if (index < 0 || target < 0 || target >= list.length) return
    await move(id, groupId, delta < 0 ? list[target].id : list[target + 1]?.id)
  }

  const knownTargets = useMemo(() => {
    const known = new Set<string>()
    for (const b of data?.ungrouped ?? []) known.add(`${b.kind}:${b.target}`)
    for (const g of data?.groups ?? [])
      for (const b of g.bookmarks) known.add(`${b.kind}:${b.target}`)
    return known
  }, [data])

  function row(b: BookmarkRow, list: BookmarkRow[], groupId: string | null) {
    const index = list.findIndex((x) => x.id === b.id)
    const canUp = index > 0
    const canDown = index >= 0 && index < list.length - 1
    const groups = data?.groups ?? []
    const href =
      b.kind === 'page'
        ? pageLink(b.target)
        : b.kind === 'tag'
          ? tagSearchHref(b.title ?? '')
          : b.target
    const external = b.kind === 'url'
    const Icon = b.kind === 'page' ? FileText : b.kind === 'tag' ? Hash : ExternalLink
    return (
      <li
        key={b.id}
        draggable
        onDragStart={(e) => {
          dragId.current = b.id
          e.dataTransfer.effectAllowed = 'move'
        }}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          const dragged = dragId.current
          dragId.current = null
          if (dragged && dragged !== b.id) void move(dragged, b.groupId, b.id)
        }}
        className="flex flex-wrap items-center gap-2 rounded-lg border border-neutral-200 px-2.5 py-2 dark:border-(--hub-border)"
        data-bookmark={b.id}
        data-broken={b.broken ? '1' : '0'}
      >
        <GripVertical
          className="h-4 w-4 shrink-0 cursor-grab text-faint"
          aria-label={t('bookmarks.drag.hint')}
        />
        <Icon className="h-4 w-4 shrink-0 text-tertiary" />
        {external ? (
          <a
            href={href}
            target="_blank"
            rel="noreferrer"
            className="min-w-0 flex-1 truncate text-sm hover:underline max-sm:min-w-40"
          >
            {b.title?.trim() || b.target}
          </a>
        ) : (
          <Link
            href={href}
            className="min-w-0 flex-1 truncate text-sm hover:underline max-sm:min-w-40"
          >
            {b.title?.trim() || b.target}
          </Link>
        )}
        {b.broken && (
          <Badge tone="warning" className="shrink-0">
            <AlertTriangle className="h-3 w-3" /> {t('bookmarks.broken')}
          </Badge>
        )}
        {/* Below sm the controls join the row itself (`contents`), so the group picker can take the
            whole last line instead of squeezing beside the arrows: a name that does not fit its
            box was clipped mid-word at 360 (#5839). From sm up nothing changes. */}
        <div className="ms-auto flex shrink-0 items-center gap-1 max-sm:contents">
          <div className="flex items-center gap-0.5 max-sm:ms-auto">
            <button
              type="button"
              onClick={() => void moveBy(b.id, -1, list, groupId)}
              disabled={!canUp}
              aria-label={t('bookmarks.move.up')}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-secondary transition-colors hover:bg-neutral-100 disabled:cursor-not-allowed disabled:text-neutral-300 disabled:hover:bg-transparent dark:disabled:text-neutral-700 dark:hover:bg-white/10 dark:disabled:hover:bg-transparent [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11"
            >
              <ChevronUp className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => void moveBy(b.id, 1, list, groupId)}
              disabled={!canDown}
              aria-label={t('bookmarks.move.down')}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-secondary transition-colors hover:bg-neutral-100 disabled:cursor-not-allowed disabled:text-neutral-300 disabled:hover:bg-transparent dark:disabled:text-neutral-700 dark:hover:bg-white/10 dark:disabled:hover:bg-transparent [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11"
            >
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          {groups.length > 0 && (
            <select
              className="input h-8 w-auto max-w-44 shrink-0 text-xs max-sm:order-last max-sm:h-11 max-sm:w-full max-sm:max-w-none"
              value={b.groupId ?? ''}
              aria-label={t('bookmarks.group.picker')}
              onChange={(e) => void move(b.id, e.target.value || null)}
            >
              <option value="">{t('bookmarks.ungrouped')}</option>
              {groups.map((group) => (
                <option key={group.id} value={group.id}>
                  {group.name}
                </option>
              ))}
            </select>
          )}
          <IconButton label={t('bookmarks.remove')} onClick={() => void removeOne(b)}>
            <Trash2 className="h-4 w-4" />
          </IconButton>
        </div>
      </li>
    )
  }

  function section(groupId: string | null, bookmarks: BookmarkRow[]) {
    return (
      <ul
        className="space-y-2"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          const dragged = dragId.current
          dragId.current = null
          if (dragged) void move(dragged, groupId)
        }}
      >
        {bookmarks.map((b) => row(b, bookmarks, groupId))}
      </ul>
    )
  }

  /**
   * The add-link / add-page / add-tag panel. It needs no data, so the loading state renders it
   * too: the page's own chrome must not arrive a beat after the list does, or the reader watches
   * the page move before anything has loaded. `placeholder` keeps the tag row's space while the
   * tag registry is still answering, so the panel keeps its height when it does.
   */
  function addPanel(placeholder: boolean) {
    return (
      <Panel>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            className="input flex-1"
            placeholder={t('bookmarks.add-link.placeholder')}
            value={linkDraft}
            onChange={(e) => setLinkDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void addLink()
            }}
            aria-label={t('bookmarks.add-link.placeholder')}
          />
          <button
            type="button"
            className="btn shrink-0"
            onClick={() => void addLink()}
            disabled={!linkDraft.trim()}
          >
            <Plus className="h-4 w-4" /> {t('bookmarks.add-link.button')}
          </button>
        </div>
        {linkError && (
          <p role="alert" className="mt-1.5 text-xs text-danger-text">
            {linkError}
          </p>
        )}
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <select
            className="input flex-1"
            value={pagePick}
            onChange={(e) => setPagePick(e.target.value)}
            aria-label={t('bookmarks.add-page.placeholder')}
          >
            <option value="">{t('bookmarks.add-page.placeholder')}</option>
            {pages
              .filter((p) => !knownTargets.has(`page:${p.id}`))
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title || p.id}
                </option>
              ))}
          </select>
          <button
            type="button"
            className="btn-secondary shrink-0"
            onClick={() => void addPage()}
            disabled={!pagePick}
          >
            <BookmarkIcon className="h-4 w-4" /> {t('bookmarks.add-page.button')}
          </button>
        </div>
        {(tags.length > 0 || placeholder) && (
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <select
              className="input flex-1"
              value={tagPick}
              onChange={(e) => setTagPick(e.target.value)}
              aria-label={t('bookmarks.add-tag.placeholder')}
            >
              <option value="">{t('bookmarks.add-tag.placeholder')}</option>
              {tags
                .filter((tag) => !knownTargets.has(`tag:${tag.id}`))
                .map((tag) => (
                  <option key={tag.id} value={tag.id}>
                    {tag.name}
                  </option>
                ))}
            </select>
            <button
              type="button"
              className="btn-secondary shrink-0"
              onClick={() => void addTag()}
              disabled={!tagPick}
            >
              <BookmarkIcon className="h-4 w-4" /> {t('bookmarks.add-tag.button')}
            </button>
          </div>
        )}
      </Panel>
    )
  }

  /** The new-group form. Like the add panel it needs no data, so both states render it. */
  function newGroupPanel() {
    return (
      <Panel>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            className="input flex-1"
            placeholder={t('bookmarks.group.new.placeholder')}
            value={groupDraft}
            onChange={(e) => setGroupDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && groupDraft.trim()) {
                const name = groupDraft.trim()
                setGroupDraft('')
                void api('/api/bookmarks/groups', 'POST', { name })
              }
            }}
            aria-label={t('bookmarks.group.new.placeholder')}
          />
          <button
            type="button"
            className="btn-secondary shrink-0"
            disabled={!groupDraft.trim()}
            onClick={() => {
              const name = groupDraft.trim()
              setGroupDraft('')
              void api('/api/bookmarks/groups', 'POST', { name })
            }}
          >
            <FolderPlus className="h-4 w-4" /> {t('bookmarks.group.new.button')}
          </button>
        </div>
      </Panel>
    )
  }

  if (loading) {
    // The page paints its own shape while it waits: the header and the panel it always has, and a
    // list area that reserves the rows it is about to fill. The old three-block skeleton was a
    // sixth of the height of the screen it stood in for, so the swap moved everything below it by
    // 438px (CLS 0.26 on /bookmarks). A row slot is the height of a real row (h-10: py-2 plus the
    // 14px line) and a heading slot is the height of a section heading.
    return (
      <div className="space-y-5" aria-busy="true" aria-label={t('bookmarks.loading')}>
        <PageHeader title={t('bookmarks.title')} subtitle={t('bookmarks.subtitle')} />
        {addPanel(true)}
        <div className={LIST_AREA}>
          <div className="space-y-2">
            <Skeleton className="h-4 w-24" />
            {[0, 1, 2].map((slot) => (
              <Skeleton key={slot} className="h-10 w-full rounded-lg" />
            ))}
          </div>
        </div>
        {newGroupPanel()}
      </div>
    )
  }
  if (readError !== null || !data) {
    return <LoadFailure error={readError} what={t('bookmarks.title')} onRetry={refresh} />
  }

  const empty = data.ungrouped.length === 0 && data.groups.length === 0

  return (
    <div className="space-y-5">
      <PageHeader title={t('bookmarks.title')} subtitle={t('bookmarks.subtitle')} />

      {error ? (
        <Callout tone="danger" title={t('bookmarks.error')}>
          {error}
        </Callout>
      ) : null}

      {removed && (
        <Callout tone="neutral">
          <p className="text-sm">{t('bookmarks.removed', { title: removed.title })}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => void undoRemove()}>
              {t('bookmarks.removed.undo')}
            </Button>
            <button type="button" className="btn-ghost" onClick={() => setRemoved(null)}>
              {t('bookmarks.group.delete.cancel')}
            </button>
          </div>
        </Callout>
      )}

      {addPanel(false)}

      {/* A scroll region is reachable by keyboard, or a reader who does not use a pointer cannot
          reach the rows past the fold. */}
      <div className={LIST_AREA} tabIndex={0} aria-label={t('bookmarks.title')}>
        {empty ? (
          <EmptyState
            title={t('bookmarks.empty')}
            icon={<BookmarkIcon className="h-10 w-10 text-faint" />}
          >
            <p>{t('bookmarks.empty.hint')}</p>
          </EmptyState>
        ) : (
          <>
            {data.ungrouped.length > 0 && (
              <section aria-label={t('bookmarks.ungrouped')}>
                <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-tertiary">
                  {t('bookmarks.ungrouped')}
                </h2>
                {section(null, data.ungrouped)}
              </section>
            )}
            {data.groups.map((group) => (
              <section key={group.id} aria-label={group.name}>
                <div
                  className="mb-2 flex items-center gap-2"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault()
                    const dragged = dragId.current
                    dragId.current = null
                    if (dragged) void move(dragged, group.id)
                  }}
                >
                  <Folder className="h-4 w-4 text-tertiary" />
                  {renaming?.id === group.id ? (
                    <>
                      <input
                        className="input h-8 flex-1"
                        value={renaming.name}
                        onChange={(e) => setRenaming({ id: group.id, name: e.target.value })}
                        aria-label={t('bookmarks.group.rename')}
                      />
                      <IconButton
                        label={t('bookmarks.group.rename')}
                        onClick={() => {
                          const name = renaming.name.trim()
                          setRenaming(null)
                          if (name)
                            void api(
                              `/api/bookmarks/groups/${encodeURIComponent(group.id)}`,
                              'PATCH',
                              { name },
                            )
                        }}
                      >
                        <Check className="h-4 w-4" />
                      </IconButton>
                      <IconButton
                        label={t('bookmarks.group.delete.cancel')}
                        onClick={() => setRenaming(null)}
                      >
                        <X className="h-4 w-4" />
                      </IconButton>
                    </>
                  ) : (
                    <>
                      <h2 className="flex-1 text-sm font-semibold">{group.name}</h2>
                      <IconButton
                        label={t('bookmarks.group.rename')}
                        onClick={() => setRenaming({ id: group.id, name: group.name })}
                      >
                        <Pencil className="h-4 w-4" />
                      </IconButton>
                      <IconButton
                        label={t('bookmarks.group.delete')}
                        onClick={() => {
                          setGroupDeleteError(null)
                          setConfirmDeleteGroup(group.id)
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </IconButton>
                    </>
                  )}
                </div>
                {confirmDeleteGroup === group.id && (
                  <div className="mb-2">
                    <Callout tone="neutral">
                      <p className="text-sm">{t('bookmarks.group.delete.prompt')}</p>
                      {groupDeleteError && (
                        <p role="alert" className="mt-1 text-sm text-danger-text">
                          {groupDeleteError}
                        </p>
                      )}
                      <div className="mt-2 flex flex-wrap gap-2">
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => void deleteGroup(group.id, true)}
                        >
                          {t('bookmarks.group.delete.keep')}
                        </button>
                        <Button variant="danger" onClick={() => void deleteGroup(group.id, false)}>
                          {t('bookmarks.group.delete.all')}
                        </Button>
                        <button
                          type="button"
                          className="btn-ghost"
                          onClick={() => {
                            setConfirmDeleteGroup(null)
                            setGroupDeleteError(null)
                          }}
                        >
                          {t('bookmarks.group.delete.cancel')}
                        </button>
                      </div>
                    </Callout>
                  </div>
                )}
                {section(group.id, group.bookmarks)}
              </section>
            ))}
          </>
        )}
      </div>

      {newGroupPanel()}
    </div>
  )
}
