'use client'
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { CellValue, DatabaseRow, DatabaseState } from '@learning-hub/core/databases/index'
import {
  PANEL,
  ROW_PANEL_TABS,
  clampPanelWidth,
  navigationShortcut,
  panelPlacement,
  rememberedPanelWidth,
  rowActivity,
  rowNavigation,
  type ActivityFilter,
  type RowCommentEntry,
  type RowHistoryEntry,
  type RowMenuAction,
  type RowMenuContext,
  type RowPanelTab,
} from '@learning-hub/core/databases/row-page'
import { useAppTranslator } from '@/lib/use-app-translator'
import { RowMenu } from './RowMenu'
import { RowProperties } from './RowProperties'
import './databases-lane-catalogs'

const WIDTH_KEY = 'database.rowPanelWidth'

function storedWidth(): number | null {
  if (typeof window === 'undefined') return null
  const raw = window.localStorage.getItem(WIDTH_KEY)
  if (!raw) return null
  const parsed = Number.parseInt(raw, 10)
  return Number.isFinite(parsed) ? parsed : null
}

/**
 * The row panel (DBS-344). It docks inline-end, resizes between 360 and 720 px,
 * remembers its width per user, becomes a full-screen sheet under 768 px, and
 * carries previous/next over the order the view had when it opened (DBS-348).
 */
export function RowPanel({
  database,
  row,
  locale,
  direction = 'ltr',
  viewportWidth,
  order,
  onNavigate,
  onClose,
  onOpenAsPage,
  onSaveTemplate,
  onEditCell,
  onMenuAction,
  menuContext,
  computed,
  history = [],
  comments = [],
}: {
  database: DatabaseState
  row: DatabaseRow
  locale?: string
  direction?: 'ltr' | 'rtl'
  viewportWidth: number
  order: readonly string[]
  onNavigate: (rowId: string) => void
  onClose: () => void
  onSaveTemplate?: () => Promise<void>
  onOpenAsPage: () => void
  onEditCell?: (propertyId: string, value: CellValue) => void | Promise<void>
  onMenuAction?: (action: RowMenuAction) => void
  menuContext?: RowMenuContext
  computed?: (propertyId: string) => CellValue
  history?: readonly RowHistoryEntry[]
  comments?: readonly RowCommentEntry[]
}) {
  const { t } = useAppTranslator(locale)
  const [width, setWidth] = useState(() => rememberedPanelWidth(storedWidth()))
  const [tab, setTab] = useState<RowPanelTab>('properties')
  const [filter, setFilter] = useState<ActivityFilter>('all')
  const placement = panelPlacement(direction, viewportWidth)
  const navigation = useMemo(() => rowNavigation(order, row.id), [order, row.id])
  const activity = useMemo(
    () => rowActivity(history, comments, { filter }),
    [history, comments, filter],
  )
  const dragging = useRef(false)
  const dialog = useRef<HTMLElement | null>(null)
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    dialog.current?.querySelector<HTMLElement>('button:not([disabled])')?.focus()
    const trap = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return
      const controls = [
        ...(dialog.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex="0"]',
        ) ?? []),
      ]
      const first = controls[0],
        last = controls.at(-1)
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last?.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first?.focus()
      }
    }
    document.addEventListener('keydown', trap)
    return () => {
      document.removeEventListener('keydown', trap)
      previous?.focus()
    }
  }, [])

  const remember = useCallback((next: number) => {
    const clamped = clampPanelWidth(next)
    setWidth(clamped)
    if (typeof window !== 'undefined') window.localStorage.setItem(WIDTH_KEY, String(clamped))
  }, [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
        return
      }
      const move = navigationShortcut(event.key, event.altKey)
      if (move === 'previous' && navigation.previousId) {
        event.preventDefault()
        onNavigate(navigation.previousId)
      }
      if (move === 'next' && navigation.nextId) {
        event.preventDefault()
        onNavigate(navigation.nextId)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [navigation.nextId, navigation.previousId, onClose, onNavigate])

  useEffect(() => {
    const onMove = (event: MouseEvent) => {
      if (!dragging.current) return
      // The handle sits on the inline-end edge, so dragging left widens in LTR.
      const next = direction === 'rtl' ? event.clientX : window.innerWidth - event.clientX
      setWidth(clampPanelWidth(next))
    }
    const onUp = () => {
      if (!dragging.current) return
      dragging.current = false
      setWidth((current) => {
        if (typeof window !== 'undefined') window.localStorage.setItem(WIDTH_KEY, String(current))
        return current
      })
    }
    document.addEventListener('mousemove', onMove)
    document.addEventListener('mouseup', onUp)
    return () => {
      document.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseup', onUp)
    }
  }, [direction])

  const chrome =
    placement === 'sheet'
      ? 'fixed inset-0 z-40 flex h-full w-full flex-col bg-white dark:bg-neutral-900'
      : 'relative flex h-full shrink-0 flex-col border-s border-neutral-200 bg-white dark:border-neutral-700 dark:bg-neutral-900'
  const style = placement === 'sheet' ? undefined : { width: `${width}px` }

  return (
    <>
      {placement === 'sheet' ? (
        <div className="fixed inset-0 z-30 bg-black/30" aria-hidden="true" onClick={onClose} />
      ) : null}
      <aside
        ref={dialog}
        aria-modal="true"
        role="dialog"
        aria-label={t('database.row.panelLabel')}
        className={chrome}
        style={style}
        dir={direction === 'rtl' ? 'rtl' : 'ltr'}
      >
        {placement === 'inline-end' && (
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label={t('database.row.resize')}
            className="absolute inset-y-0 start-0 w-1 cursor-col-resize hover:bg-neutral-300 dark:hover:bg-neutral-600"
            onMouseDown={() => {
              dragging.current = true
            }}
            onDoubleClick={() => remember(PANEL.defaultWidth)}
          />
        )}
        <header className="flex min-w-0 flex-wrap items-start gap-2 border-b border-neutral-200 p-3 dark:border-neutral-700">
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-base font-semibold" dir="auto">
              {row.title || t('database.row.untitled')}
            </h2>
            <p className="truncate text-xs opacity-70" dir="auto">
              {database.title}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              className="min-h-11 rounded-lg focus-visible:ring-2 focus-visible:ring-(--ac-strong) px-2 text-sm disabled:opacity-40"
              aria-label={t('database.row.previous')}
              disabled={!navigation.previousId}
              onClick={() => navigation.previousId && onNavigate(navigation.previousId)}
            >
              {direction === 'rtl' ? '›' : '‹'}
            </button>
            <button
              type="button"
              className="min-h-11 rounded-lg focus-visible:ring-2 focus-visible:ring-(--ac-strong) px-2 text-sm disabled:opacity-40"
              aria-label={t('database.row.next')}
              disabled={!navigation.nextId}
              onClick={() => navigation.nextId && onNavigate(navigation.nextId)}
            >
              {direction === 'rtl' ? '‹' : '›'}
            </button>
            <button
              type="button"
              className="min-h-11 rounded-lg focus-visible:ring-2 focus-visible:ring-(--ac-strong) px-2 text-sm hover:bg-neutral-100 dark:hover:bg-neutral-800"
              onClick={onOpenAsPage}
            >
              {t('database.row.openAsPage')}
            </button>
            {menuContext && (
              <RowMenu
                context={menuContext}
                locale={locale}
                onAction={(action) => onMenuAction?.(action)}
              />
            )}
            <button
              type="button"
              className="min-h-11 rounded-lg focus-visible:ring-2 focus-visible:ring-(--ac-strong) px-2 text-sm hover:bg-neutral-100 dark:hover:bg-neutral-800"
              aria-label={t('database.row.close')}
              onClick={onClose}
            >
              ✕
            </button>
          </div>
        </header>
        {onSaveTemplate && (
          <button
            type="button"
            className="min-h-11 px-3 py-2 text-start text-sm focus-visible:ring-2 focus-visible:ring-(--ac-strong)"
            onClick={() => void onSaveTemplate()}
          >
            {t('database.row.saveTemplate')}
          </button>
        )}
        <div
          role="tablist"
          className="flex gap-1 border-b border-neutral-200 px-2 dark:border-neutral-700"
        >
          {ROW_PANEL_TABS.map((candidate) => (
            <button
              key={candidate}
              role="tab"
              type="button"
              aria-selected={tab === candidate}
              className={`min-h-11 px-3 text-sm ${tab === candidate ? 'border-b-2 border-neutral-900 dark:border-neutral-100' : 'opacity-70'}`}
              onClick={() => setTab(candidate)}
            >
              {t(`database.row.tab.${candidate}`)}
            </button>
          ))}
        </div>
        <div className="min-h-0 flex-1 overflow-auto p-2">
          {tab === 'properties' ? (
            <RowProperties
              database={database}
              row={row}
              locale={locale}
              computed={computed}
              onEdit={onEditCell}
            />
          ) : (
            <section className="min-w-0 space-y-2" aria-label={t('database.row.tab.activity')}>
              <div className="flex gap-1">
                {(['all', 'comments', 'history'] as ActivityFilter[]).map((candidate) => (
                  <button
                    key={candidate}
                    type="button"
                    aria-pressed={filter === candidate}
                    className={`min-h-11 rounded-lg focus-visible:ring-2 focus-visible:ring-(--ac-strong) px-2 text-xs ${filter === candidate ? 'bg-neutral-200 dark:bg-neutral-700' : 'opacity-70'}`}
                    onClick={() => setFilter(candidate)}
                  >
                    {t(`database.row.activityFilter.${candidate}`)}
                  </button>
                ))}
              </div>
              {activity.entries.length === 0 ? (
                <p className="px-2 py-6 text-sm opacity-70">{t('database.row.activityEmpty')}</p>
              ) : (
                <ol className="grid gap-1">
                  {activity.entries.map((entry) => (
                    <li
                      key={entry.id}
                      className="rounded-lg focus-visible:ring-2 focus-visible:ring-(--ac-strong) px-2 py-1.5 text-sm"
                      dir="auto"
                    >
                      <span className="opacity-70">{entry.actorName}</span>{' '}
                      {entry.kind === 'comment' ? (
                        <span>{entry.text}</span>
                      ) : (
                        <span>
                          {entry.propertyName ?? ''}{' '}
                          {entry.before !== undefined || entry.after !== undefined
                            ? `${entry.before ?? ''} → ${entry.after ?? ''}`
                            : ''}
                        </span>
                      )}
                    </li>
                  ))}
                </ol>
              )}
              {activity.hasMore && (
                <p className="px-2 text-xs opacity-60">{t('database.row.activityMore')}</p>
              )}
            </section>
          )}
        </div>
      </aside>
    </>
  )
}
