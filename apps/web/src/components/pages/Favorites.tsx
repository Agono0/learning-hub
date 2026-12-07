'use client'
import React, { useEffect, useMemo, useState } from 'react'
import type { Page } from '@learning-hub/core/pages/index'
import { useStoredSetting } from '@/lib/settings-store'
import { MAX_PINS } from '@learning-hub/core/pages/pins'
import type { PinRow } from './usePins'
import { readDeviceStorage, writeDeviceStorage } from '@/lib/device-storage'
import { useAppTranslator } from '@/lib/use-app-translator'
import './pages-lane-catalogs'

export interface FavoritesProps {
  pages: readonly Page[]
  workspaceId: string
  pins: readonly PinRow[]
  /** Message key of the last refused change; shown with a link that opens the section. */
  failure?: string
  onOpen: (id: string) => void
  onUnpin: (id: string) => void
  onMove: (id: string, index: number) => void
}

/**
 * The actor's pinned pages (PGS-089, PGS-270). Reordering uses buttons, so it works from the
 * keyboard and a screen reader; the list uses logical spacing so it mirrors in RTL. The section can
 * be collapsed and the choice is remembered (rule 8).
 */
export function Favorites({
  pages,
  workspaceId,
  pins,
  failure = '',
  onOpen,
  onUnpin,
  onMove,
}: FavoritesProps) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const key = `pages-favorites-collapsed:${workspaceId}`
  const [collapsed, setCollapsed] = useState(false)
  useEffect(() => {
    setCollapsed(readDeviceStorage(key) === '1')
  }, [key])
  function toggle(next: boolean) {
    setCollapsed(next)
    writeDeviceStorage(key, next ? '1' : '0')
  }
  const byId = useMemo(() => new Map(pages.map((p) => [p.id, p])), [pages])
  const shown = pins.filter((p) => byId.has(p.pageId))
  /** A move targets the neighbour's place in the full list, which can hold pages not loaded here. */
  const indexOf = (pageId: string) => pins.findIndex((p) => p.pageId === pageId)
  return (
    <nav aria-label={t('pagesWs.fav.title')} data-testid="favorites">
      <h2 className="m-0 text-xs font-semibold uppercase">
        <button
          type="button"
          className="min-h-11 w-full text-start uppercase"
          aria-expanded={!collapsed}
          aria-label={t(collapsed ? 'pagesWs.fav.expand' : 'pagesWs.fav.collapse')}
          onClick={() => toggle(!collapsed)}
        >
          {t('pagesWs.fav.title')}
        </button>
      </h2>
      {failure && (
        <p role="status" className="text-xs text-rose-700 dark:text-rose-400">
          {t(failure, { max: MAX_PINS })}
          {collapsed && (
            <button type="button" className="ms-2 min-h-11 underline" onClick={() => toggle(false)}>
              {t('pagesWs.fav.manage')}
            </button>
          )}
        </p>
      )}
      {!collapsed &&
        (shown.length === 0 ? (
          <p className="text-sm opacity-70">{t('pagesWs.fav.empty')}</p>
        ) : (
          <ul className="m-0 list-none p-0">
            {shown.map((pin, i) => {
              const page = byId.get(pin.pageId)!
              return (
                <li key={pin.pageId} className="flex min-w-0 items-center gap-1">
                  <button
                    type="button"
                    className="min-h-11 min-w-0 flex-1 truncate text-start"
                    dir="auto"
                    onClick={() => onOpen(pin.pageId)}
                  >
                    {page.icon ? `${page.icon} ` : ''}
                    {page.title || t('pagesWs.crumbs.untitled')}
                  </button>
                  <button
                    type="button"
                    className="min-h-11 min-w-11"
                    aria-label={t('pagesWs.fav.up')}
                    disabled={i === 0}
                    onClick={() => onMove(pin.pageId, indexOf(shown[i - 1].pageId))}
                  >
                    <span aria-hidden="true">↑</span>
                  </button>
                  <button
                    type="button"
                    className="min-h-11 min-w-11"
                    aria-label={t('pagesWs.fav.down')}
                    disabled={i === shown.length - 1}
                    onClick={() => onMove(pin.pageId, indexOf(shown[i + 1].pageId))}
                  >
                    <span aria-hidden="true">↓</span>
                  </button>
                  <button
                    type="button"
                    className="min-h-11 min-w-11"
                    aria-label={t('pagesWs.fav.unpin')}
                    onClick={() => onUnpin(pin.pageId)}
                  >
                    <span aria-hidden="true">★</span>
                  </button>
                </li>
              )
            })}
          </ul>
        ))}
    </nav>
  )
}
