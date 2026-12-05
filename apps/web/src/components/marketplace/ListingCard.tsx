'use client'

import React from 'react'
import { Download, Languages, ShieldAlert, ShieldCheck } from 'lucide-react'
import { Badge } from '@/ui'
import { MotionSurface } from '@/motion'
import type { BrowseItem } from '@/lib/marketplace-client'
import './marketplace-lane-catalogs'

type T = (key: string, params?: Record<string, string | number>) => string

/** A small two-mode colour chip built from the design's own seeds: a real preview, no image needed. */
export function SwatchChip({ item }: { item: Pick<BrowseItem, 'swatch' | 'name'> }) {
  return (
    <div
      className="grid grid-cols-2 overflow-hidden rounded-[14px] border border-black/5 dark:border-white/10"
      aria-hidden
    >
      {(['light', 'dark'] as const).map((mode) => {
        const s = item.swatch[mode]
        return (
          <div
            key={mode}
            className="flex h-20 flex-col justify-between p-2"
            style={{ background: s.bg }}
          >
            <div className="h-6 rounded-lg" style={{ background: s.surface }} />
            <div className="flex items-center gap-1.5">
              <span className="h-2 w-8 rounded-full" style={{ background: s.text, opacity: 0.8 }} />
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.accent }} />
            </div>
          </div>
        )
      })}
    </div>
  )
}

export function ListingCard({
  item,
  installedVersion,
  t,
  onOpen,
}: {
  item: BrowseItem
  installedVersion: number | undefined
  t: T
  onOpen: (id: string) => void
}) {
  const hasUpdate = installedVersion !== undefined && item.version > installedVersion
  return (
    <button
      type="button"
      onClick={() => onOpen(item.id)}
      className="panel group flex w-full flex-col gap-3 text-start transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] hover:-translate-y-0.5 focus-visible:outline-2"
      aria-label={t('marketplace.card.open', { name: item.name })}
    >
      <MotionSurface
        id="marketplace.card"
        className="flex w-full min-w-0 flex-col gap-3 text-start"
      >
        <SwatchChip item={item} />
        <div className="min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h3 className="truncate text-sm font-semibold text-strong" dir="auto">
              {item.name}
            </h3>
            <Badge tone="neutral">{t('marketplace.type.theme')}</Badge>
          </div>
          <p className="mt-0.5 truncate text-xs text-secondary" dir="auto">
            {item.author || t('marketplace.author.unknown')}
          </p>
          {item.description && (
            <p className="mt-1.5 line-clamp-2 text-xs text-secondary" dir="auto">
              {item.description}
            </p>
          )}
        </div>
        <div className="mt-auto flex flex-wrap items-center gap-1.5">
          {item.passesAA ? (
            <Badge tone="success" icon={<ShieldCheck size={12} aria-hidden />}>
              {t('marketplace.badge.aa')}
            </Badge>
          ) : (
            <Badge tone="warning" icon={<ShieldAlert size={12} aria-hidden />}>
              {t('marketplace.badge.notRecommended')}
            </Badge>
          )}
          {item.supportsArabic && (
            <Badge tone="cyan" icon={<Languages size={12} aria-hidden />}>
              {t('marketplace.badge.arabic')}
            </Badge>
          )}
          {installedVersion !== undefined && (
            <Badge tone={hasUpdate ? 'accent' : 'neutral'}>
              {hasUpdate ? t('marketplace.badge.update') : t('marketplace.badge.installed')}
            </Badge>
          )}
          <span className="ms-auto inline-flex items-center gap-1 text-xs text-secondary">
            <Download size={12} aria-hidden /> {item.installCount}
          </span>
        </div>
      </MotionSurface>
    </button>
  )
}
