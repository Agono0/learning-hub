'use client'

/**
 * List views (spec 18/50 RLE-007).
 *
 * A view is a saved filter and a sort: one list, one due day, or everything by title. Saving one is
 * what makes a reader's habit survive a reload, and the count sits beside the name so a view says how
 * much it holds before it is opened. An empty view names itself instead of showing a blank page, and
 * the rows answer the keyboard the same way the rest of the reader does: Enter or Space opens, j and k
 * move.
 */
import React, { useMemo, useRef, useState } from 'react'
import { formatAppNumber } from '@/lib/format'
import { Button, Panel, SelectField, TextField } from '@/ui'
import {
  applyView,
  emptyStateKey,
  keyboardAction,
  viewCounts,
  type ListView,
  type SortKey,
  type ViewKind,
} from '@learning-hub/core/lists/views'
import { useStudioSources } from '@/components/reading/studio/use-studio-sources'
import { useLists } from './use-lists'
import { dueDayLabel } from './due-day'
import { useReadingTranslator } from '@/components/reading/reading-locale'
import '../reading-lane-catalogs'

export function ListViewsPanel({ className }: { className?: string }) {
  const { t } = useReadingTranslator()
  const lists = useLists()
  const { sources } = useStudioSources()
  const byId = useMemo(() => new Map(sources.map((source) => [source.id, source])), [sources])
  const [name, setName] = useState('')
  const [kind, setKind] = useState<ViewKind>('list')
  const [sort, setSort] = useState<SortKey>('listOrder')
  const [activeId, setActiveId] = useState<string | null>(null)
  const rowRefs = useRef<Array<HTMLLIElement | null>>([])

  const counts = viewCounts(lists.state.lists, lists.state.views, lists.state.due)
  const active = lists.state.views.find((view) => view.id === activeId) ?? null
  const rows = active === null ? [] : applyView(lists.state.lists, active, lists.state.due)

  const create = () => {
    const trimmed = name.trim()
    if (trimmed === '') return
    const view: ListView = {
      id: `view-${Date.now().toString(36)}`,
      name: trimmed,
      kind,
      value: kind === 'list' ? (lists.state.lists[0]?.id ?? null) : null,
      sort,
    }
    lists.keepView(view)
    setName('')
    setActiveId(view.id)
  }

  const onKey = (event: React.KeyboardEvent<HTMLLIElement>, index: number) => {
    const action = keyboardAction(event.key)
    if (action === 'none') return
    event.preventDefault()
    if (action === 'open') setActiveId(active?.id ?? null)
    if (action === 'next') rowRefs.current[index + 1]?.focus()
    if (action === 'previous') rowRefs.current[index - 1]?.focus()
  }

  return (
    <Panel className={className} title={t('l6u.views.title')} data-testid="list-views-panel">
      <p className="text-xs text-tertiary">{t('l6u.views.intro')}</p>

      <div className="flex flex-wrap items-end gap-2">
        <TextField
          label={t('l6u.views.name')}
          value={name}
          onChange={(event) => setName(event.target.value)}
          className="min-w-36 flex-1"
        />
        <SelectField
          label={t('l6u.views.kind')}
          value={kind}
          onChange={(event) => setKind(event.target.value as ViewKind)}
          className="w-36"
        >
          <option value="list">{t('l6u.views.kindList')}</option>
          <option value="due">{t('l6u.views.kindDue')}</option>
          <option value="course">{t('l6u.views.kindCourse')}</option>
        </SelectField>
        <SelectField
          label={t('l6u.views.sort')}
          value={sort}
          onChange={(event) => setSort(event.target.value as SortKey)}
          className="w-36"
        >
          <option value="listOrder">{t('l6u.views.sortOrder')}</option>
          <option value="title">{t('l6u.views.sortTitle')}</option>
          <option value="dueDate">{t('l6u.views.sortDue')}</option>
        </SelectField>
        <Button disabled={name.trim() === ''} onClick={create}>
          {t('l6u.views.save')}
        </Button>
      </div>

      {lists.state.views.length === 0 ? (
        <p className="text-sm text-tertiary">{t('l6u.views.empty')}</p>
      ) : (
        <ul className="flex flex-wrap gap-1" role="list">
          {lists.state.views.map((view) => {
            const count = counts.find((entry) => entry.id === view.id)?.count ?? 0
            return (
              <li key={view.id} className="flex items-center gap-1">
                <Button
                  size="sm"
                  variant={view.id === activeId ? 'primary' : 'secondary'}
                  aria-pressed={view.id === activeId}
                  onClick={() => setActiveId(view.id)}
                >
                  {view.name} ({formatAppNumber(count)})
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label={`${t('l6u.views.delete')}: ${view.name}`}
                  onClick={() => {
                    lists.dropView(view.id)
                    if (activeId === view.id) setActiveId(null)
                  }}
                >
                  ×
                </Button>
              </li>
            )
          })}
        </ul>
      )}

      {active !== null ? (
        rows.length === 0 ? (
          <p className="text-sm text-tertiary">
            {t(emptyStateKey(active).key, { name: emptyStateKey(active).name })}
          </p>
        ) : (
          <ul className="space-y-1 text-sm" data-testid="view-rows">
            {rows.map((row, index) => (
              <li
                key={`${row.listId}:${row.docId}`}
                ref={(node) => {
                  rowRefs.current[index] = node
                }}
                tabIndex={0}
                onKeyDown={(event) => onKey(event, index)}
                className="flex flex-wrap items-center gap-2 rounded-lg border border-neutral-200 px-2 py-1 dark:border-(--hub-border)"
              >
                <span
                  className="min-w-0 flex-1 truncate"
                  title={byId.get(row.docId)?.title ?? row.docId}
                >
                  {byId.get(row.docId)?.title ?? t('l6u.lists.missingDoc')}
                </span>
                <span className="text-xs text-tertiary">{row.listTitle}</span>
                {row.dayKey !== null ? (
                  <span className="text-xs text-tertiary">{dueDayLabel(row.dayKey)}</span>
                ) : null}
              </li>
            ))}
          </ul>
        )
      ) : null}
    </Panel>
  )
}
