'use client'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  dropZoneAt,
  MAX_PAGE_DEPTH,
  planTreeDrop,
  type DropRefusal,
  type DropZone,
  type Page,
} from '@learning-hub/core/pages/index'
import { useStoredSetting } from '@/lib/settings-store'
import { visiblePageRows } from '@/lib/page-navigation'
import { useAppTranslator } from '@/lib/use-app-translator'
import './pages-lane-catalogs'

/** Fixed-height windowing keeps the DOM small; children are flattened only on expansion. */
export function PageTree({
  pages,
  workspaceId,
  selectedId,
  onOpen,
  search = '',
  onMove,
  onRename,
  onTrash,
  onCopyLink,
  pinnedIds,
  onTogglePin,
  publishedIds,
  selectedIds,
  onSelect,
  onVisibleRows,
}: {
  pages: Page[]
  workspaceId: string
  selectedId?: string
  onOpen: (id: string) => void
  search?: string
  /** Drag and drop move. The host calls the move route; the tree has already checked the rules. */
  onMove?: (id: string, parentId: string | null, index: number) => void
  /** F2 and the context menu. The host puts the page title in edit. */
  onRename?: (id: string) => void
  /** Delete and the context menu. The host confirms and trashes. */
  onTrash?: (id: string) => void
  onCopyLink?: (id: string) => void
  /** Favorites: the ids the person pinned, and the menu action that adds or removes one. */
  pinnedIds?: ReadonlySet<string>
  onTogglePin?: (id: string, pinned: boolean) => void
  /**
   * The pages the server says are live (PGS-290 rule 8). One list read carries them, so marking a row
   * costs no request; a page that is not in this set is not marked, and the tree never guesses.
   */
  publishedIds?: ReadonlySet<string>
  /** The bulk selection (spec 04.31 PGS-420): rows already selected, and how a click selects. */
  selectedIds?: ReadonlySet<string>
  onSelect?: (id: string, mode: 'toggle' | 'range' | 'clear') => void
  /** Publishes the visible rows in visual order, which the shift range and select-all need. */
  onVisibleRows?: (ids: readonly string[]) => void
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [drag, setDrag] = useState<string | null>(null),
    [drop, setDrop] = useState<{ id: string; zone: DropZone; refusal: DropRefusal | null } | null>(
      null,
    ),
    [menu, setMenu] = useState<string | null>(null)
  const pageMap = useMemo(() => new Map(pages.map((p) => [p.id, p])), [pages])
  const [expanded, setExpanded] = useState<Set<string>>(new Set()),
    [active, setActive] = useState<string | undefined>(selectedId),
    [scrollTop, setScrollTop] = useState(0)
  const viewport = useRef<HTMLDivElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  // The menu is opened from the tree's own keyboard handler, so nothing inside it has focus yet.
  // Focus the first item on open, and put focus back on the tree when it closes.
  useEffect(() => {
    if (!menu) return
    menuRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]:not([disabled])')?.focus()
  }, [menu])
  useEffect(() => {
    setExpanded(new Set())
    setActive(undefined)
    setScrollTop(0)
    if (viewport.current) viewport.current.scrollTop = 0
  }, [workspaceId])
  useEffect(() => {
    if (!selectedId) return
    setActive(selectedId)
    setExpanded((previous) => {
      const next = new Set(previous),
        map = new Map(pages.map((p) => [p.id, p]))
      let parent = map.get(selectedId)?.parentId
      const seen = new Set<string>()
      while (parent && !seen.has(parent)) {
        seen.add(parent)
        next.add(parent)
        parent = map.get(parent)?.parentId
      }
      return next
    })
  }, [selectedId, pages])
  const rows = useMemo(
    () => visiblePageRows(pages, workspaceId, expanded, search),
    [pages, workspaceId, expanded, search],
  )
  const height = 44,
    windowHeight = 352,
    start = Math.max(0, Math.floor(scrollTop / height) - 3),
    end = Math.min(rows.length, start + 15)
  useEffect(() => {
    onVisibleRows?.(rows.map((r) => r.page.id))
  }, [rows, onVisibleRows])
  const selectedIndex = rows.findIndex((r) => r.page.id === active)
  const currentIndex = selectedIndex < 0 ? 0 : selectedIndex
  const current = rows[currentIndex]
  function focusIndex(index: number) {
    const i = Math.max(0, Math.min(rows.length - 1, index))
    if (!rows[i]) return
    setActive(rows[i].page.id)
    const el = viewport.current
    if (el) {
      if (i * height < el.scrollTop) el.scrollTop = i * height
      else if ((i + 1) * height > el.scrollTop + windowHeight)
        el.scrollTop = (i + 1) * height - windowHeight
      setScrollTop(el.scrollTop)
    }
  }
  function toggle(id: string, open?: boolean) {
    setExpanded((previous) => {
      const next = new Set(previous)
      if (open ?? !next.has(id)) next.add(id)
      else next.delete(id)
      return next
    })
  }
  const activeRendered = currentIndex >= start && currentIndex < end
  return (
    <nav aria-label={t('pagesWs.tree.label')}>
      <div
        ref={viewport}
        role="tree"
        aria-multiselectable={onSelect ? true : undefined}
        aria-label={search ? t('pagesWs.tree.matches') : t('pagesWs.tree.tree')}
        tabIndex={0}
        aria-activedescendant={
          current && activeRendered ? `page-tree-${current.page.id}` : undefined
        }
        className="max-h-88 overflow-auto rounded-lg focus-visible:outline-2"
        style={{ height: Math.min(windowHeight, Math.max(height, rows.length * height)) }}
        onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
        onKeyDown={(e) => {
          if (!current) return
          const rtl = getComputedStyle(e.currentTarget).direction === 'rtl',
            forward = rtl ? 'ArrowLeft' : 'ArrowRight',
            back = rtl ? 'ArrowRight' : 'ArrowLeft'
          if (e.key === 'F2' && onRename) {
            e.preventDefault()
            onRename(current.page.id)
            return
          }
          if (e.key === 'Delete' && onTrash) {
            e.preventDefault()
            onTrash(current.page.id)
            return
          }
          if ((e.key === 'F10' && e.shiftKey) || e.key === 'ContextMenu') {
            e.preventDefault()
            setMenu(current.page.id)
            return
          }
          if (e.key === 'Escape' && menu) {
            e.preventDefault()
            setMenu(null)
            return
          }
          // While the row menu is open over the tree, its own handler owns the arrows.
          if (menu) return
          if (e.key === 'Escape' && onSelect && (selectedIds?.size ?? 0) > 0) {
            e.preventDefault()
            onSelect(current.page.id, 'clear')
            return
          }
          if (['ArrowDown', 'ArrowUp', 'Home', 'End', forward, back, 'Enter', ' '].includes(e.key))
            e.preventDefault()
          if (e.key === 'ArrowDown') focusIndex(currentIndex + 1)
          else if (e.key === 'ArrowUp') focusIndex(currentIndex - 1)
          else if (e.key === 'Home') focusIndex(0)
          else if (e.key === 'End') focusIndex(rows.length - 1)
          else if (e.key === forward && current.hasChildren) {
            if (!expanded.has(current.page.id)) toggle(current.page.id, true)
            else focusIndex(currentIndex + 1)
          } else if (e.key === back) {
            if (current.hasChildren && expanded.has(current.page.id)) toggle(current.page.id, false)
            else {
              const i = rows.findIndex((r) => r.page.id === current.page.parentId)
              if (i >= 0) focusIndex(i)
            }
          } else if (e.key === 'Enter') onOpen(current.page.id)
          else if (e.key === ' ' && e.shiftKey && onSelect) onSelect(current.page.id, 'range')
          else if (e.key === ' ' && onSelect && !current.hasChildren)
            onSelect(current.page.id, 'toggle')
          else if (e.key === ' ' && current.hasChildren) toggle(current.page.id)
        }}
      >
        <div role="none" style={{ height: rows.length * height, position: 'relative' }}>
          {rows.slice(start, end).map((row, i) => (
            <div
              key={row.page.id}
              id={`page-tree-${row.page.id}`}
              role="treeitem"
              aria-level={row.level}
              aria-setsize={row.size}
              aria-posinset={row.index}
              aria-expanded={row.hasChildren ? expanded.has(row.page.id) : undefined}
              aria-selected={row.page.id === selectedId}
              aria-checked={onSelect ? (selectedIds?.has(row.page.id) ?? false) : undefined}
              draggable={Boolean(onMove) && !search && !row.page.locked}
              onDragStart={(e) => {
                setDrag(row.page.id)
                e.dataTransfer.effectAllowed = 'move'
                e.dataTransfer.setData('text/plain', row.page.id)
              }}
              onDragEnd={() => {
                setDrag(null)
                setDrop(null)
              }}
              onDragOver={(e) => {
                if (!drag || !onMove) return
                const box = e.currentTarget.getBoundingClientRect(),
                  zone = dropZoneAt((e.clientY - box.top) / Math.max(1, box.height)),
                  plan = planTreeDrop(pageMap, drag, row.page.id, zone, workspaceId)
                e.preventDefault()
                e.dataTransfer.dropEffect = plan.ok ? 'move' : 'none'
                setDrop({ id: row.page.id, zone, refusal: plan.ok ? null : plan.reason })
              }}
              onDragLeave={() => setDrop((d) => (d?.id === row.page.id ? null : d))}
              onDrop={(e) => {
                e.preventDefault()
                if (!drag || !onMove || !drop || drop.id !== row.page.id) return
                const plan = planTreeDrop(pageMap, drag, row.page.id, drop.zone, workspaceId)
                if (plan.ok) {
                  onMove(drag, plan.parentId, plan.index)
                  if (plan.parentId) setExpanded((prev) => new Set(prev).add(plan.parentId!))
                }
                setDrag(null)
                setDrop(null)
              }}
              onContextMenu={(e) => {
                if (!onRename && !onTrash && !onCopyLink) return
                e.preventDefault()
                setActive(row.page.id)
                setMenu(row.page.id)
              }}
              style={{
                position: 'absolute',
                top: (start + i) * height,
                height,
                paddingInlineStart: (row.level - 1) * 12,
                width: '100%',
              }}
              className={`flex min-w-0 items-center rounded-lg ${row.page.id === active ? 'ring-1 ring-inset ring-neutral-400' : ''} ${row.page.id === selectedId ? 'bg-black/10 dark:bg-white/10' : ''} ${drop?.id === row.page.id ? (drop.refusal ? 'cursor-not-allowed ring-2 ring-inset ring-rose-600' : drop.zone === 'inside' ? 'ring-2 ring-inset ring-blue-600' : drop.zone === 'before' ? 'border-t-2 border-blue-600' : 'border-b-2 border-blue-600') : ''}`}
            >
              {row.hasChildren ? (
                <button
                  tabIndex={-1}
                  aria-label={`${expanded.has(row.page.id) ? t('pagesWs.tree.collapse') : t('pagesWs.tree.expand')} ${row.page.title || t('pagesWs.untitledPage')}`}
                  className="h-11 w-8 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 shrink-0"
                  onClick={() => {
                    setActive(row.page.id)
                    toggle(row.page.id)
                    viewport.current?.focus()
                  }}
                >
                  {expanded.has(row.page.id) ? '▾' : '▸'}
                </button>
              ) : (
                <span className="w-8 shrink-0" />
              )}
              {onSelect && (
                <label className="inline-grid min-h-6 min-w-6 shrink-0 place-items-center [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 py-0.5 [@media(pointer:coarse)]:min-h-11">
                  <input
                    type="checkbox"
                    aria-label={`${t('s6d.bulk.selectRow')}: ${row.page.title || t('pagesWs.untitledPage')}`}
                    className="h-4 w-4 shrink-0"
                    checked={selectedIds?.has(row.page.id) ?? false}
                    onChange={() => onSelect(row.page.id, 'toggle')}
                  />
                </label>
              )}
              <button
                tabIndex={-1}
                className="h-11 min-w-0 flex-1 truncate px-2 text-start text-sm"
                title={row.page.title || t('pagesWs.untitledPage')}
                onClick={(event) => {
                  setActive(row.page.id)
                  if (onSelect && (event.metaKey || event.ctrlKey)) {
                    onSelect(row.page.id, 'toggle')
                    return
                  }
                  if (onSelect && event.shiftKey) {
                    onSelect(row.page.id, 'range')
                    return
                  }
                  onOpen(row.page.id)
                  viewport.current?.focus()
                }}
              >
                <span dir="auto">
                  {row.page.icon ? `${row.page.icon} ` : ''}
                  {row.page.title || t('pagesWs.untitledPage')}
                </span>
                {row.page.locked && <span className="ms-1 text-xs">(locked)</span>}
                {publishedIds?.has(row.page.id) && (
                  <span className="ms-1 text-xs opacity-70">{t('publish.badge.live')}</span>
                )}
              </button>
              {menu === row.page.id && (
                <div
                  ref={menuRef}
                  role="menu"
                  aria-label={t('pagesWs.tree.menu')}
                  className="absolute end-2 top-10 z-20 min-w-40 rounded-lg border bg-white p-1 text-sm shadow dark:bg-neutral-900"
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      e.stopPropagation()
                      setMenu(null)
                      viewport.current?.focus()
                      return
                    }
                    if (
                      e.key !== 'ArrowDown' &&
                      e.key !== 'ArrowUp' &&
                      e.key !== 'Home' &&
                      e.key !== 'End'
                    )
                      return
                    const items = Array.from(
                      e.currentTarget.querySelectorAll<HTMLButtonElement>(
                        '[role="menuitem"]:not([disabled])',
                      ),
                    )
                    if (items.length === 0) return
                    e.preventDefault()
                    e.stopPropagation()
                    const at = items.indexOf(document.activeElement as HTMLButtonElement)
                    const next =
                      e.key === 'Home'
                        ? 0
                        : e.key === 'End'
                          ? items.length - 1
                          : e.key === 'ArrowDown'
                            ? (at + 1 + items.length) % items.length
                            : (at - 1 + items.length) % items.length
                    items[next]?.focus()
                  }}
                >
                  {onTogglePin && (
                    <button
                      role="menuitem"
                      tabIndex={-1}
                      className="block min-h-11 w-full px-3 text-start"
                      onClick={() => {
                        setMenu(null)
                        viewport.current?.focus()
                        onTogglePin(row.page.id, pinnedIds?.has(row.page.id) ?? false)
                      }}
                    >
                      {t(pinnedIds?.has(row.page.id) ? 'pagesWs.fav.unpin' : 'pagesWs.fav.pin')}
                    </button>
                  )}
                  {onRename && (
                    <button
                      role="menuitem"
                      tabIndex={-1}
                      className="block min-h-11 w-full px-3 text-start"
                      onClick={() => {
                        setMenu(null)
                        viewport.current?.focus()
                        onRename(row.page.id)
                      }}
                    >
                      {t('pagesWs.tree.rename')}
                    </button>
                  )}
                  {onCopyLink && (
                    <button
                      role="menuitem"
                      tabIndex={-1}
                      className="block min-h-11 w-full px-3 text-start"
                      onClick={() => {
                        setMenu(null)
                        viewport.current?.focus()
                        onCopyLink(row.page.id)
                      }}
                    >
                      {t('pagesWs.tree.copyLink')}
                    </button>
                  )}
                  {onTrash && (
                    <button
                      role="menuitem"
                      tabIndex={-1}
                      className="block min-h-11 w-full px-3 text-start"
                      disabled={row.page.locked}
                      onClick={() => {
                        setMenu(null)
                        viewport.current?.focus()
                        onTrash(row.page.id)
                      }}
                    >
                      {t('pagesWs.tree.trash')}
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
      <p role="status" aria-live="polite" className="px-3 text-xs text-rose-700 dark:text-rose-400">
        {drop?.refusal ? t(`pagesWs.tree.refuse.${drop.refusal}`, { max: MAX_PAGE_DEPTH }) : ''}
      </p>
      {rows.length === 0 && (
        <p className="px-3 py-5 text-sm opacity-70">
          {search ? t('pagesWs.tree.noMatches') : t('pagesWs.tree.empty')}
        </p>
      )}
    </nav>
  )
}
