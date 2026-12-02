'use client'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import type { Page } from '@learning-hub/core/pages/index'
import { useStoredSetting } from '@/lib/settings-store'
import { apiGet, apiSend } from '@/lib/transport'

interface Pin {
  pageId: string
  position: number
}

export interface FavoritesProps {
  pages: readonly Page[]
  workspaceId: string
  onOpen: (id: string) => void
}

/**
 * The actor's pinned pages (PGS-089, PGS-270). Reordering uses buttons, so it works from the
 * keyboard and a screen reader; the list uses logical spacing so it mirrors in RTL.
 */
export function Favorites({ pages, workspaceId, onOpen }: FavoritesProps) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useMemo(() => createTranslator(locale), [locale])
  const [pins, setPins] = useState<Pin[]>([])
  const url = `/api/nav/pins?workspaceId=${encodeURIComponent(workspaceId)}`
  const send = useCallback(
    async (method: 'GET' | 'PATCH' | 'DELETE', body?: unknown) => {
      try {
        const json =
          method === 'GET'
            ? await apiGet<{ pins?: Pin[] }>(url)
            : await apiSend<{ pins?: Pin[] }>(url, method, body)
        if (json.pins) setPins(json.pins)
      } catch {
        // A refused or failed change leaves the list as it was.
      }
    },
    [url],
  )
  useEffect(() => {
    void send('GET')
  }, [send])
  const byId = useMemo(() => new Map(pages.map((p) => [p.id, p])), [pages])
  if (pins.length === 0) return <p className="text-sm opacity-70">{t('pagesWs.fav.empty')}</p>
  return (
    <nav aria-label={t('pagesWs.fav.title')}>
      <h2 className="text-xs font-semibold uppercase">{t('pagesWs.fav.title')}</h2>
      <ul className="m-0 list-none p-0">
        {pins.map((pin, i) => {
          const page = byId.get(pin.pageId)
          if (!page) return null
          return (
            <li key={pin.pageId} className="flex min-w-0 items-center gap-1">
              <button
                type="button"
                className="min-h-11 min-w-0 flex-1 truncate text-start"
                dir="auto"
                onClick={() => onOpen(pin.pageId)}
              >
                {page.title || t('pagesWs.crumbs.untitled')}
              </button>
              <button
                type="button"
                className="min-h-11 min-w-11"
                aria-label={t('pagesWs.fav.up')}
                disabled={i === 0}
                onClick={() => void send('PATCH', { pageId: pin.pageId, index: i - 1 })}
              >
                <span aria-hidden="true">↑</span>
              </button>
              <button
                type="button"
                className="min-h-11 min-w-11"
                aria-label={t('pagesWs.fav.down')}
                disabled={i === pins.length - 1}
                onClick={() => void send('PATCH', { pageId: pin.pageId, index: i + 1 })}
              >
                <span aria-hidden="true">↓</span>
              </button>
              <button
                type="button"
                className="min-h-11 min-w-11"
                aria-label={t('pagesWs.fav.unpin')}
                onClick={() => void send('DELETE', { pageId: pin.pageId })}
              >
                <span aria-hidden="true">★</span>
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
