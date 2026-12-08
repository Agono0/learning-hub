'use client'

/**
 * TagPane (spec 04.02 PGS-050): the tag registry surface. A tree with live
 * usage counts, a create form (name, optional color and parent), rename and
 * merge dialogs that preview what happens, a delete flow that asks before
 * deleting a parent (rule 3), and a filtered usage view that paginates
 * (rule 6). A failing color is refused with the measured ratio (rule 7).
 * All rules are enforced server-side by the registry; this pane only asks.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronDown, ChevronUp, Plus, Tag as TagIcon } from 'lucide-react'
import { useStoredSetting } from '@/lib/settings-store'
import { choiceOptions, prefillField } from '@learning-hub/core/cognitive/defaults'
import { cleanTagInput, suggestTagFix } from '@learning-hub/core/cognitive/forgiving'
import {
  FORGIVING_INPUT_ID,
  REMEMBER_RECENT_ID,
} from '@learning-hub/core/cognitive/preferences-S6-U'
import { readRecentStore, rememberRecentValue } from '@/lib/recent-values'
import { hubFetch } from '@/lib/transport'
import { Button } from '@/ui'
import { FocusTrap } from '@/ui/FocusTrap'
import { useModalOverlay } from '@/lib/modal-overlay'
import { writeFailureText } from '@/lib/write-failure'
import { cx } from '@/ui/cx'
import { useAppTranslator } from '@/lib/use-app-translator'

type TagRecord = {
  id: string
  name: string
  color: string | null
  parentId: string | null
  count?: number
}

type TagView = { total: number; items: { targetKind: string; targetId: string }[] }

async function api(path: string, init?: RequestInit) {
  const res = await hubFetch(path, init)
  return res.json()
}

export function TagPane() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [tags, setTags] = useState<TagRecord[]>([])
  const forgiving = useStoredSetting<boolean>(FORGIVING_INPUT_ID) !== false
  const remember = useStoredSetting<boolean>(REMEMBER_RECENT_ID) !== false
  const [name, setName] = useState('')
  const [color, setColor] = useState('')
  const [recentColors, setRecentColors] = useState<string[]>([])
  const [colorTouched, setColorTouched] = useState(false)
  const [parentId, setParentId] = useState('')
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  // Refusal of a rename or merge: shown inside the dialog, which covers the page-level error.
  const [dialogError, setDialogError] = useState<string | null>(null)
  const [selected, setSelected] = useState<TagRecord | null>(null)
  const [view, setView] = useState<TagView | null>(null)
  const [dialog, setDialog] = useState<
    | { kind: 'rename'; tag: TagRecord; value: string }
    | { kind: 'merge'; tag: TagRecord; value: string }
    | { kind: 'delete'; tag: TagRecord; children?: string[] }
    | null
  >(null)

  useEffect(() => {
    if (!dialog) setDialogError(null)
  }, [dialog])

  const refresh = useCallback(async () => {
    const body = await api('/api/tags?counts=1')
    setTags(body.tags ?? [])
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const openTag = useCallback(async (tag: TagRecord, offset = 0) => {
    setSelected(tag)
    const body = await api(`/api/tags/${tag.id}?limit=50&offset=${offset}`)
    setView(body.view ?? null)
  }, [])

  // Recent colours (SET-3, remember recent values): offered as a list, the newest prefilled until
  // the person types their own. Off, the field stays empty and nothing is stored.
  useEffect(() => {
    if (!remember) {
      setRecentColors([])
      return
    }
    const store = readRecentStore()
    setRecentColors(choiceOptions('tag.color', store))
    const newest = prefillField('tag.color', store).value
    if (newest && !colorTouched) setColor(newest)
  }, [remember, colorTouched])

  // Forgiving input (SET-3): near-miss existing tags for what is typed, never applied unasked.
  const fixes = forgiving
    ? suggestTagFix(
        name,
        tags.map((tag) => tag.name),
      )
    : []

  const create = async () => {
    setError(null)
    setNotice(null)
    const sentName = forgiving ? cleanTagInput(name) : name
    const body = await api('/api/tags', {
      method: 'POST',
      body: JSON.stringify({
        name: sentName,
        color: color || undefined,
        parentId: parentId || undefined,
      }),
    })
    if (!body.ok) {
      if (body.error?.code === 'contrast')
        setError(
          t('tags.contrast.refused', {
            theme: body.error.theme,
            ratio: String(body.error.ratio),
            minimum: String(body.error.minimum),
          }),
        )
      else setError(body.error?.code ?? 'error')
      return
    }
    if (body.existing) setNotice(t('tags.create.opened-existing'))
    let nextColor = ''
    if (remember && color.trim()) {
      const store = rememberRecentValue('tag.color', color)
      setRecentColors(choiceOptions('tag.color', store))
      nextColor = prefillField('tag.color', store).value ?? ''
    }
    setName('')
    setColor(nextColor)
    setColorTouched(false)
    await refresh()
  }

  const act = async () => {
    if (!dialog) return
    setError(null)
    setDialogError(null)
    if (dialog.kind === 'rename' || dialog.kind === 'merge') {
      // A refused PATCH keeps the dialog and the typed value and says so; closing and
      // reloading read as "done" when the tag was not renamed or merged.
      const body = await api(`/api/tags/${dialog.tag.id}`, {
        method: 'PATCH',
        body: JSON.stringify(
          dialog.kind === 'rename' ? { rename_to: dialog.value } : { merge_into: dialog.value },
        ),
      }).catch(() => null)
      if (body?.ok !== true) {
        setDialogError(
          writeFailureText(new Error(body?.error?.code ?? 'error'), 'failure.what.tagChange'),
        )
        return
      }
    } else {
      const force = dialog.children ? '?force=1' : ''
      const body = await api(`/api/tags/${dialog.tag.id}${force}`, { method: 'DELETE' })
      if (!body.ok && body.error?.code === 'has_children') {
        setDialog({
          kind: 'delete',
          tag: dialog.tag,
          children: body.error.children.map((c: TagRecord) => c.name),
        })
        return
      }
      if (selected?.id === dialog.tag.id) {
        setSelected(null)
        setView(null)
      }
    }
    setDialog(null)
    await refresh()
    if (selected) await openTag(selected)
  }

  const roots = tags.filter((tag) => !tag.parentId)
  const childrenOf = (id: string) => tags.filter((tag) => tag.parentId === id)

  const renderRow = (tag: TagRecord, depth: number) => (
    <React.Fragment key={tag.id}>
      <div
        className={cx(
          'flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-surface-2',
          selected?.id === tag.id && 'bg-surface-2',
        )}
        style={{ marginInlineStart: depth * 16 }}
      >
        <button
          type="button"
          className="flex flex-1 items-center gap-2 text-start"
          onClick={() => void openTag(tag)}
        >
          <span
            className="inline-block size-3 rounded-full"
            style={{ background: tag.color ?? 'var(--tint)' }}
          />
          <span className="text-sm text-strong">{tag.name}</span>
          <span className="text-xs text-tertiary">
            {t('tags.count', { count: tag.count ?? 0 })}
          </span>
        </button>
        <Button
          variant="ghost"
          onClick={() => setDialog({ kind: 'rename', tag, value: tag.name })}
          aria-label={t('tags.rename')}
        >
          {t('tags.rename')}
        </Button>
        <Button
          variant="ghost"
          onClick={() => setDialog({ kind: 'merge', tag, value: '' })}
          aria-label={t('tags.merge')}
        >
          {t('tags.merge')}
        </Button>
        <Button
          variant="ghost"
          onClick={() => setDialog({ kind: 'delete', tag })}
          aria-label={t('tags.delete')}
        >
          {t('tags.delete')}
        </Button>
      </div>
      {childrenOf(tag.id).map((child) => renderRow(child, depth + 1))}
    </React.Fragment>
  )

  const rootRef = useRef<HTMLDivElement | null>(null)
  useModalOverlay(rootRef, dialog !== null)
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4 p-4" data-testid="tag-pane">
      <h1 className="flex items-center gap-2 text-lg font-semibold text-strong">
        <TagIcon className="size-5" /> {t('tags.title')}
      </h1>

      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          void create()
        }}
      >
        <label className="flex flex-col gap-1 text-xs text-tertiary">
          {t('tags.create.name')}
          <input
            className="rounded-md border border-neutral-200 dark:border-(--hub-border) bg-white dark:bg-(--hub-panel) px-2 py-1.5 text-sm text-strong"
            value={name}
            onChange={(event) => setName(event.target.value)}
            aria-label={t('tags.create.name')}
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-tertiary">
          {t('tags.create.color')}
          <input
            className="rounded-md border border-neutral-200 dark:border-(--hub-border) bg-white dark:bg-(--hub-panel) px-2 py-1.5 text-sm text-strong"
            value={color}
            placeholder="#6366f1"
            onChange={(event) => {
              setColorTouched(true)
              setColor(event.target.value)
            }}
            list={recentColors.length > 0 ? 'tag-recent-colors' : undefined}
            aria-label={t('tags.create.color')}
          />
          {recentColors.length > 0 ? (
            <datalist id="tag-recent-colors">
              {recentColors.map((value) => (
                <option key={value} value={value} />
              ))}
            </datalist>
          ) : null}
        </label>
        <label className="flex flex-col gap-1 text-xs text-tertiary">
          {t('tags.create.parent')}
          <select
            className="rounded-md border border-neutral-200 dark:border-(--hub-border) bg-white dark:bg-(--hub-panel) px-2 py-1.5 text-sm text-strong"
            value={parentId}
            onChange={(event) => setParentId(event.target.value)}
            aria-label={t('tags.create.parent')}
          >
            <option value="">—</option>
            {tags.map((tag) => (
              <option key={tag.id} value={tag.id}>
                {tag.name}
              </option>
            ))}
          </select>
        </label>
        <Button type="submit" disabled={!name.trim()}>
          <Plus className="size-4" /> {t('tags.create.submit')}
        </Button>
      </form>
      {fixes.length > 0 ? (
        <p className="text-sm text-secondary" data-testid="tag-did-you-mean">
          {t('cognitive.prefs.forgiving.didYouMean')}{' '}
          {fixes.map((fix) => (
            <button
              key={fix.tag}
              type="button"
              className="me-2 underline"
              onClick={() => setName(fix.tag)}
            >
              {fix.tag}
            </button>
          ))}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-danger-text">
          {error}
        </p>
      ) : null}
      {notice ? <p className="text-sm text-status-info-text">{notice}</p> : null}

      <div className="rounded-lg border border-neutral-200 dark:border-(--hub-border)">
        {tags.length === 0 ? (
          <p className="p-4 text-sm text-tertiary">{t('tags.empty')}</p>
        ) : (
          roots.map((tag) => renderRow(tag, 0))
        )}
      </div>

      {selected && view ? (
        <section
          className="rounded-lg border border-neutral-200 dark:border-(--hub-border) p-3"
          aria-label={t('tags.view.usages')}
        >
          <h2 className="mb-2 text-sm font-medium text-strong">
            {selected.name} — {t('tags.view.total', { total: view.total })}
          </h2>
          <ul className="flex flex-col gap-1">
            {view.items.map((item) => (
              <li key={`${item.targetKind}:${item.targetId}`} className="text-sm text-body">
                {item.targetKind} · {item.targetId}
              </li>
            ))}
          </ul>
          {view.items.length < view.total ? (
            <Button variant="ghost" onClick={() => void openTag(selected, view.items.length)}>
              <ChevronDown className="size-4" /> {t('tags.view.more')}
            </Button>
          ) : (
            <ChevronUp className="size-4 text-tertiary" />
          )}
        </section>
      ) : null}

      {dialog ? (
        <div
          ref={rootRef}
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 grid place-items-center bg-black/40"
        >
          <FocusTrap className="contents" onEscape={() => setDialog(null)}>
            <div className="w-96 rounded-lg border border-neutral-200 dark:border-(--hub-border) bg-white dark:bg-(--hub-panel) p-4 shadow-lg">
              {dialog.kind === 'rename' ? (
                <>
                  <p className="mb-2 text-sm text-strong">
                    {t('tags.rename.prompt', { name: dialog.tag.name })}
                  </p>
                  <input
                    className="mb-3 w-full rounded-md border border-neutral-200 dark:border-(--hub-border) bg-white dark:bg-(--hub-panel) px-2 py-1.5 text-sm text-strong"
                    value={dialog.value}
                    maxLength={200}
                    onChange={(event) => setDialog({ ...dialog, value: event.target.value })}
                    aria-label={t('tags.rename')}
                  />
                </>
              ) : null}
              {dialog.kind === 'merge' ? (
                <>
                  <p className="mb-2 text-sm text-strong">
                    {t('tags.merge.prompt', { name: dialog.tag.name })}
                  </p>
                  <p className="mb-2 text-xs text-tertiary">
                    {t('tags.merge.preview', { name: dialog.tag.name })}
                  </p>
                  <select
                    className="mb-3 w-full rounded-md border border-neutral-200 dark:border-(--hub-border) bg-white dark:bg-(--hub-panel) px-2 py-1.5 text-sm text-strong"
                    value={dialog.value}
                    onChange={(event) => setDialog({ ...dialog, value: event.target.value })}
                    aria-label={t('tags.merge')}
                  >
                    <option value="">—</option>
                    {tags
                      .filter((tag) => tag.id !== dialog.tag.id)
                      .map((tag) => (
                        <option key={tag.id} value={tag.id}>
                          {tag.name}
                        </option>
                      ))}
                  </select>
                </>
              ) : null}
              {dialog.kind === 'delete' ? (
                <p className="mb-3 text-sm text-strong">
                  {dialog.children
                    ? t('tags.delete.has-children', {
                        name: dialog.tag.name,
                        children: dialog.children.join(', '),
                      })
                    : t('tags.delete.confirm', { name: dialog.tag.name })}
                </p>
              ) : null}
              {dialogError ? (
                <p role="alert" className="mb-3 text-sm text-danger-text">
                  {dialogError}
                </p>
              ) : null}
              <div className="flex justify-end gap-2">
                <Button variant="ghost" onClick={() => setDialog(null)}>
                  {t('tags.cancel')}
                </Button>
                <Button
                  onClick={() => void act()}
                  disabled={
                    (dialog.kind === 'rename' && !dialog.value.trim()) ||
                    (dialog.kind === 'merge' && !dialog.value)
                  }
                >
                  {t('tags.confirm')}
                </Button>
              </div>
            </div>
          </FocusTrap>
        </div>
      ) : null}
    </div>
  )
}
