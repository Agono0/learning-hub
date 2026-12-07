'use client'

/**
 * Collections index (spec 05.39 KNW-520, KNW-523): the hand-picked lists.
 *
 * A collection is a named, ordered list of notes. This surface creates one,
 * renames it, reorders it (drag or the keyboard buttons) and deletes it — never
 * the notes inside it (rule 6). Names are unique per owner, compared
 * case-folded, so a duplicate name opens the existing list instead of making a
 * second one (rule 1).
 */
import React, { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { GripVertical, ListOrdered, Pencil, Plus, Trash2, X } from 'lucide-react'
import { apiGet, apiSend } from '@/lib/transport'
import { readDeviceStorage } from '@/lib/device-storage'
import { pagesRequest } from '@/lib/pages-api'
import { useStoredSetting } from '@/lib/settings-store'
import { Callout, EmptyState, IconButton, PageHeader, Panel, Skeleton } from '@/ui'
import { MotionSurface } from '@/motion'
import { useAppTranslator } from '@/lib/use-app-translator'
import './collections-lane-catalogs'
import { writeFailureText } from '@/lib/write-failure'

interface CollectionRow {
  id: string
  name: string
  icon: string | null
  description: string | null
  position: string
  itemCount: number
}

const WORKSPACE_KEY = 'pages-active-workspace'

async function activeWorkspaceId(): Promise<string | null> {
  const stored = typeof window === 'undefined' ? null : readDeviceStorage(WORKSPACE_KEY)
  if (stored) return stored
  const r = await pagesRequest<{ workspaces: Array<{ id: string }> }>('workspaces')
  return r.workspaces[0]?.id ?? null
}

export function CollectionsIndex() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)

  const [workspaceId, setWorkspaceId] = useState<string | null>(null)
  const [rows, setRows] = useState<CollectionRow[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [reload, setReload] = useState(0)
  const refresh = useCallback(() => setReload((n) => n + 1), [])

  const [nameDraft, setNameDraft] = useState('')
  const [descriptionDraft, setDescriptionDraft] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)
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
        const list = await apiGet<{ collections: CollectionRow[] }>(
          `/api/collections?workspaceId=${encodeURIComponent(ws)}`,
        )
        if (alive) setRows(list.collections)
      })
      .catch((err) => {
        if (!alive) return
        setError(writeFailureText(err, 'failure.what.change'))
      })
    return () => {
      alive = false
    }
  }, [reload])

  const send = useCallback(
    async (path: string, method: 'POST' | 'PATCH' | 'DELETE', body?: unknown) => {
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

  async function create() {
    const name = nameDraft.trim()
    if (!name) {
      setFormError(t('collections.name.empty'))
      return
    }
    setFormError(null)
    setNameDraft('')
    setDescriptionDraft('')
    await send('/api/collections', 'POST', { name, description: descriptionDraft.trim() || null })
  }

  async function move(id: string, beforeId?: string) {
    await send(`/api/collections/${encodeURIComponent(id)}`, 'PATCH', { beforeId })
  }

  /** KNW-523 rule 6: the keyboard reorder, so drag is never the only way. */
  async function moveBy(id: string, delta: number) {
    const list = rows ?? []
    const index = list.findIndex((row) => row.id === id)
    const target = index + delta
    if (index < 0 || target < 0 || target >= list.length) return
    await move(id, delta < 0 ? list[target].id : list[target + 1]?.id)
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6">
      <PageHeader title={t('collections.title')} subtitle={t('collections.subtitle')} />
      {error ? (
        <div className="mt-4">
          <Callout tone="danger">
            {t('collections.error')}
            <button type="button" onClick={refresh} className="ms-2 font-medium underline">
              {t('collections.retry')}
            </button>
          </Callout>
        </div>
      ) : (
        <>
          <Panel className="mt-4 p-4">
            <div className="flex flex-wrap items-end gap-2">
              <label className="flex-1">
                <span className="sr-only">{t('collections.new.placeholder')}</span>
                <input
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  placeholder={t('collections.new.placeholder')}
                  maxLength={80}
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm dark:border-(--hub-border) dark:bg-transparent"
                />
              </label>
              <label className="flex-1">
                <span className="sr-only">{t('collections.new.description')}</span>
                <input
                  value={descriptionDraft}
                  onChange={(e) => setDescriptionDraft(e.target.value)}
                  placeholder={t('collections.new.description')}
                  maxLength={300}
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm dark:border-(--hub-border) dark:bg-transparent"
                />
              </label>
              <button
                type="button"
                onClick={() => void create()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-900 px-3 py-2 text-sm font-medium text-white dark:bg-white dark:text-neutral-900 [@media(pointer:coarse)]:min-h-11"
              >
                <Plus className="h-4 w-4" />
                {t('collections.new.button')}
              </button>
            </div>
            {formError ? (
              <p role="alert" className="mt-2 text-sm text-danger-text">
                {formError}
              </p>
            ) : null}
          </Panel>

          {rows === null ? (
            <div className="mt-4 space-y-2" aria-label={t('collections.loading')}>
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          ) : rows.length === 0 ? (
            <div className="mt-4">
              <EmptyState icon={<ListOrdered className="h-6 w-6" />} title={t('collections.empty')}>
                {t('collections.empty.hint')}
              </EmptyState>
            </div>
          ) : (
            <MotionSurface id="collections.index" as="ul" className="mt-4 space-y-2">
              {rows.map((row) => (
                <li
                  key={row.id}
                  draggable
                  onDragStart={(e) => {
                    dragId.current = row.id
                    e.dataTransfer.effectAllowed = 'move'
                  }}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault()
                    const dragged = dragId.current
                    dragId.current = null
                    if (dragged && dragged !== row.id) void move(dragged, row.id)
                  }}
                  className="flex items-center gap-2 rounded-xl border border-neutral-200 px-3 py-2.5 dark:border-(--hub-border)"
                  data-collection={row.id}
                >
                  <GripVertical
                    className="h-4 w-4 shrink-0 cursor-grab text-faint"
                    aria-label={t('collections.drag.hint')}
                  />
                  <div className="min-w-0 flex-1">
                    {renaming?.id === row.id ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault()
                          const name = renaming.name.trim()
                          if (name)
                            void send(`/api/collections/${encodeURIComponent(row.id)}`, 'PATCH', {
                              name,
                            })
                          setRenaming(null)
                        }}
                        className="flex items-center gap-2"
                      >
                        <input
                          autoFocus
                          value={renaming.name}
                          onChange={(e) => setRenaming({ id: row.id, name: e.target.value })}
                          maxLength={80}
                          className="w-full rounded-lg border border-neutral-300 px-2 py-1 text-sm dark:border-(--hub-border) dark:bg-transparent"
                        />
                        <button type="submit" className="text-sm font-medium">
                          {t('collections.save')}
                        </button>
                        <IconButton
                          label={t('collections.cancel')}
                          onClick={() => setRenaming(null)}
                        >
                          <X className="h-4 w-4" />
                        </IconButton>
                      </form>
                    ) : (
                      <>
                        <Link
                          href={`/collections?id=${encodeURIComponent(row.id)}`}
                          className="truncate text-sm font-medium hover:underline"
                        >
                          {row.icon ? `${row.icon} ` : ''}
                          {row.name}
                        </Link>
                        <p className="text-xs text-tertiary">
                          {row.itemCount === 1
                            ? t('collections.count.one')
                            : t('collections.count', { count: row.itemCount })}
                          {row.description ? ` · ${row.description}` : ''}
                        </p>
                      </>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <IconButton
                      label={t('collections.rename')}
                      onClick={() => setRenaming({ id: row.id, name: row.name })}
                    >
                      <Pencil className="h-4 w-4" />
                    </IconButton>
                    <button
                      type="button"
                      onClick={() => void moveBy(row.id, -1)}
                      aria-label={t('collections.drag.hint')}
                      className="px-1 text-xs text-tertiary"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      onClick={() => void moveBy(row.id, 1)}
                      aria-label={t('collections.drag.hint')}
                      className="px-1 text-xs text-tertiary"
                    >
                      ↓
                    </button>
                    {confirmDelete === row.id ? (
                      <span className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmDelete(null)
                            void send(`/api/collections/${encodeURIComponent(row.id)}`, 'DELETE')
                          }}
                          className="text-xs font-medium text-danger-text"
                        >
                          {t('collections.delete.confirm')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(null)}
                          className="text-xs text-tertiary"
                        >
                          {t('collections.cancel')}
                        </button>
                      </span>
                    ) : (
                      <IconButton
                        label={t('collections.delete')}
                        onClick={() => setConfirmDelete(row.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </IconButton>
                    )}
                  </div>
                </li>
              ))}
            </MotionSurface>
          )}
        </>
      )}
    </div>
  )
}
