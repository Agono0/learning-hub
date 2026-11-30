'use client'
import { useMemo, useRef } from 'react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { useStoredSetting } from '@/lib/settings-store'
import { arrowTarget } from '@/lib/page-tabs'

export interface PageTabsProps {
  tabs: { id: string; title: string; dirty?: boolean }[]
  activeId: string | null
  onActivate: (id: string) => void
  onClose: (id: string) => void
}

/**
 * Tab strip for open pages. Logical (start/end) layout, so it mirrors in RTL;
 * arrow keys follow the computed direction. Titles use dir="auto".
 * Callbacks only: the host decides about dirty-guards and routing.
 */
export function PageTabs({ tabs, activeId, onActivate, onClose }: PageTabsProps) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useMemo(() => createTranslator(locale), [locale])
  const refs = useRef(new Map<string, HTMLButtonElement>())
  if (tabs.length === 0) return null
  return (
    <div
      role="tablist"
      aria-label={t('editor.tabs.listLabel')}
      className="flex max-w-full gap-1 overflow-x-auto border-b border-neutral-200 ps-1 dark:border-neutral-800"
    >
      {tabs.map((tab, i) => {
        const title = tab.title.trim() || t('editor.tabs.untitled')
        const active = tab.id === activeId
        return (
          <div
            key={tab.id}
            className={`flex shrink-0 items-center rounded-t-md border border-b-0 ${
              active
                ? 'border-neutral-300 bg-white dark:border-neutral-700 dark:bg-neutral-900'
                : 'border-transparent'
            }`}
          >
            <button
              type="button"
              role="tab"
              id={`page-tab-${tab.id}`}
              aria-selected={active}
              tabIndex={active ? 0 : -1}
              ref={(el) => {
                if (el) refs.current.set(tab.id, el)
                else refs.current.delete(tab.id)
              }}
              onClick={() => onActivate(tab.id)}
              onKeyDown={(e) => {
                const rtl = getComputedStyle(e.currentTarget).direction === 'rtl'
                const next = arrowTarget(e.key, i, tabs.length, rtl)
                if (next === null) return
                e.preventDefault()
                const target = tabs[next]
                if (!target) return
                onActivate(target.id)
                refs.current.get(target.id)?.focus()
              }}
              className="max-w-[12rem] truncate py-1 ps-3 pe-1 text-sm min-h-9"
            >
              <span dir="auto" className="truncate">
                {title}
              </span>
              {tab.dirty ? (
                <span role="img" aria-label={t('editor.tabs.dirtyMark')} className="ms-1">
                  •
                </span>
              ) : null}
            </button>
            <button
              type="button"
              aria-label={t('editor.tabs.close', { title })}
              onClick={() => onClose(tab.id)}
              className="min-h-9 min-w-9 text-sm"
            >
              ×
            </button>
          </div>
        )
      })}
    </div>
  )
}
