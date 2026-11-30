'use client'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import type { Page } from '@learning-hub/core/pages/index'
import { visiblePageRows } from '@/lib/page-navigation'

/** Fixed-height windowing keeps the DOM small; children are flattened only on expansion. */
export function PageTree({
  pages,
  workspaceId,
  selectedId,
  onOpen,
  search = '',
}: {
  pages: Page[]
  workspaceId: string
  selectedId?: string
  onOpen: (id: string) => void
  search?: string
}) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set()),
    [active, setActive] = useState<string | undefined>(selectedId),
    [scrollTop, setScrollTop] = useState(0)
  const viewport = useRef<HTMLDivElement>(null)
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
    <nav aria-label="Workspace pages">
      <div
        ref={viewport}
        role="tree"
        aria-label={search ? 'Matching workspace pages' : 'Page tree'}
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
              style={{
                position: 'absolute',
                top: (start + i) * height,
                height,
                paddingInlineStart: (row.level - 1) * 12,
                width: '100%',
              }}
              className={`flex min-w-0 items-center rounded-lg ${row.page.id === active ? 'ring-1 ring-inset ring-neutral-400' : ''} ${row.page.id === selectedId ? 'bg-black/10 dark:bg-white/10' : ''}`}
            >
              {row.hasChildren ? (
                <button
                  tabIndex={-1}
                  aria-label={`${expanded.has(row.page.id) ? 'Collapse' : 'Expand'} ${row.page.title || 'Untitled page'}`}
                  className="h-11 w-8 shrink-0"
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
              <button
                tabIndex={-1}
                className="h-11 min-w-0 flex-1 truncate px-2 text-start text-sm"
                title={row.page.title || 'Untitled page'}
                onClick={() => {
                  setActive(row.page.id)
                  onOpen(row.page.id)
                  viewport.current?.focus()
                }}
              >
                <span dir="auto">
                  {row.page.icon ? `${row.page.icon} ` : ''}
                  {row.page.title || 'Untitled page'}
                </span>
                {row.page.locked && <span className="ms-1 text-xs">(locked)</span>}
              </button>
            </div>
          ))}
        </div>
      </div>
      {rows.length === 0 && (
        <p className="px-3 py-5 text-sm opacity-70">
          {search ? 'No matching pages.' : 'No pages yet. Create one to begin.'}
        </p>
      )}
    </nav>
  )
}
