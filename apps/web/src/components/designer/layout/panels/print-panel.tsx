'use client'

/**
 * The print panel (DSG-407, MKT-606): the layout turned into a single-column print plan, the page
 * breaks that plan produces, and the document preview built on the same page geometry the export
 * uses. What the preview cannot show is stated, never implied, and the page cap says when only the
 * first pages are drawn.
 *
 * Print is static: density and motion are not part of the plan, an empty widget prints "no data"
 * rather than a blank box, and nothing is uploaded.
 */
import React, { useMemo } from 'react'
import {
  PRINT_PAGE_HEIGHT_PX,
  paginate,
  printPlan,
  type PrintWidgetInput,
  type PrintWidgetKind,
} from '@learning-hub/core/designer/print-layout'
import {
  previewA11yNodes,
  previewPlan,
  type PrintBlock,
} from '@learning-hub/core/designer/print-preview'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../../designer-lane-catalogs'
import { GlassPanel } from '@/components/ui/glass-panel'

const KIND: Record<string, PrintWidgetKind> = {
  'analytics-glimpse': 'chart',
  stats: 'gauge',
  quote: 'text',
  timer: 'timer',
  agenda: 'list',
  timeline: 'list',
  insights: 'table',
}

export function PrintPanel({
  items,
  titles,
  layoutName,
  date,
  theme = 'light',
}: {
  items: readonly {
    id: string
    widget: string
    hidden?: boolean
    config?: Record<string, unknown>
  }[]
  titles: Readonly<Record<string, string>>
  layoutName: string
  date: string
  theme?: 'light' | 'dark'
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale)

  const widgets: PrintWidgetInput[] = useMemo(
    () =>
      items
        .filter((item) => item.hidden !== true)
        .map((item) => ({
          id: item.id,
          title: titles[item.widget] ?? item.widget,
          kind: KIND[item.widget] ?? 'unknown',
          values: typeof item.config?.title === 'string' ? item.config.title : '',
          heightPx: 320,
          hasTableFallback: KIND[item.widget] === 'chart' || KIND[item.widget] === 'gauge',
        })),
    [items, titles],
  )

  const plan = useMemo(
    () => printPlan({ widgets, title: layoutName, date, theme, options: { includeFooter: true } }),
    [widgets, layoutName, date, theme],
  )
  const breaks = useMemo(() => paginate(widgets, PRINT_PAGE_HEIGHT_PX), [widgets])

  const blocks: PrintBlock[] = useMemo(
    () =>
      plan.widgets.flatMap((widget) => [
        {
          id: `${widget.id}:title`,
          kind: 'heading' as const,
          heightMm: 8,
          keepWithNext: true,
        },
        {
          id: `${widget.id}:values`,
          kind: 'paragraph' as const,
          heightMm: Math.max(6, Math.round((widget.values.length || 1) / 2)),
        },
      ]),
    [plan.widgets],
  )
  const preview = useMemo(
    () => previewPlan(blocks, { pageSize: 'A4', margin: 'normal', orientation: 'portrait' }),
    [blocks],
  )
  const landmarks = useMemo(() => previewA11yNodes(preview), [preview])

  return (
    <div dir={dir} className="flex flex-col gap-4">
      <GlassPanel as="section" radius={16} className="p-4">
        <h3 className="text-sm font-medium text-body">{t('designerPanels.print.title')}</h3>
        <p className="mt-1 text-xs text-secondary">
          {t('designerPanels.print.pages', { count: breaks.pages.length })}
        </p>
        {breaks.split.length > 0 && (
          <p className="mt-1 text-xs text-secondary">
            {t('designerPanels.print.split', { ids: breaks.split.join(', ') })}
          </p>
        )}
        <ul className="mt-2 flex flex-col gap-1">
          {plan.widgets.map((widget) => (
            <li key={widget.id} className="text-xs text-secondary">
              {widget.title} — {widget.values || 'no data'}
              {widget.table ? ' · table' : ''}
              {widget.asOf === null ? '' : ' · as of'}
            </li>
          ))}
        </ul>
        {plan.footer && (
          <p className="mt-2 text-11 text-tertiary">
            {t('designerPanels.print.footer', { text: plan.footer })}
          </p>
        )}
        <p className="mt-1 text-11 text-tertiary">
          {plan.lightBackground ? 'light background forced' : 'theme background kept'} · uploads{' '}
          {String(plan.uploads)}
        </p>
      </GlassPanel>

      <GlassPanel as="section" radius={16} className="p-4">
        <h3 className="text-sm font-medium text-body">{t('designerPanels.print.limitations')}</h3>
        <ul className="mt-2 flex flex-col gap-1">
          {preview.limitations.map((limitation) => (
            <li key={limitation} className="text-xs text-secondary">
              {limitation}
            </li>
          ))}
        </ul>
        <p className="mt-2 text-11 text-tertiary">
          <bdi dir="ltr">
            {preview.previewedPages} / {preview.totalPages}
          </bdi>{' '}
          pages · rerender {preview.rerenderBudgetMs}ms
          {preview.previewLimitNotice ? ` · ${preview.previewLimitNotice}` : ''}
        </p>
        {preview.oversizedBlocks.length > 0 && (
          <p className="mt-1 text-xs text-secondary">{preview.oversizedBlocks.join(', ')}</p>
        )}
      </GlassPanel>

      <GlassPanel as="section" radius={16} className="p-4">
        <h3 className="text-sm font-medium text-body">{t('designerPanels.print.landmarks')}</h3>
        <ul className="mt-2 flex flex-col gap-1">
          {landmarks.map((node) => (
            <li key={`${node.page}:${node.label}`} className="text-xs text-secondary">
              {node.page} · {node.label} · tabindex {node.tabIndex}
            </li>
          ))}
        </ul>
      </GlassPanel>
    </div>
  )
}
