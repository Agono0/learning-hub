'use client'

/**
 * The accessibility panel (DSG-301, DSG-302, DSG-306): the layout's own check, run on the placements
 * that are actually on it, with blocking and advisory findings separated and publishing refused
 * while a blocking rule fails. The report carries the revision it was run for, so a report left over
 * from an older revision says so instead of being trusted.
 *
 * Beside the check the panel shows what each widget announces: its section semantics, whether it has
 * a table alternative, the sentence it reads when it is empty, and the scrim that keeps text over a
 * cover at the ratio its size demands.
 */
import React, { useMemo } from 'react'
import {
  a11yBlocksPublish,
  a11yReportTrustedFor,
  checkLayoutA11y,
} from '@learning-hub/core/designer/a11y-checks'
import {
  emptyWidgetSentence,
  spokenValue,
  tableFallback,
  widgetSemantics,
  type WidgetKind,
} from '@learning-hub/core/designer/widget-a11y'
import {
  averageLuminance,
  compositeScrim,
  resolveScrim,
  targetRatio,
  type CoverSample,
} from '@learning-hub/core/designer/contrast'
import type { Rgb } from '@learning-hub/core/design-tokens'
import { useStoredSetting } from '@/lib/settings-store'
import { a11yInputsFor } from '../widget-settings'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../../designer-lane-catalogs'
import { GlassPanel } from '@/components/ui/glass-panel'

export function A11yPanel({
  items,
  titles,
  revision,
  reportRevision,
  cover,
  onPublish,
}: {
  items: readonly {
    id: string
    widget: string
    hidden?: boolean
    config?: Record<string, unknown>
  }[]
  titles: Readonly<Record<string, string>>
  revision: number
  reportRevision?: number
  cover?: { samples: readonly CoverSample[]; foreground: Rgb; scrim: Rgb; fontSizePx?: number }
  onPublish?: () => void
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale)

  const widgets = useMemo(() => a11yInputsFor(items, titles), [items, titles])
  const report = useMemo(
    () => checkLayoutA11y({ revision: reportRevision ?? revision, widgets }),
    [revision, widgets],
  )
  const blocked = a11yBlocksPublish(report)
  const trusted = a11yReportTrustedFor(report, revision)

  const contrast = useMemo(() => {
    if (!cover || cover.samples.length === 0) return null
    const mean = cover.samples.reduce(
      (sum, sample) => ({ r: sum.r + sample.r, g: sum.g + sample.g, b: sum.b + sample.b }),
      { r: 0, g: 0, b: 0 },
    )
    const background: Rgb = {
      r: Math.round(mean.r / cover.samples.length),
      g: Math.round(mean.g / cover.samples.length),
      b: Math.round(mean.b / cover.samples.length),
    }
    return {
      luminance: averageLuminance(cover.samples),
      target: targetRatio(cover.fontSizePx ?? 16),
      scrim: resolveScrim(background, {
        foreground: cover.foreground,
        scrim: cover.scrim,
        fontSizePx: cover.fontSizePx,
      }),
      composited: compositeScrim(background, cover.scrim, 0.4),
    }
  }, [cover])

  const semantics = useMemo(
    () =>
      widgets.map((widget) => {
        const registration = { labelKey: widget.title ?? widget.id, tableFallback: true }
        const kind = (widget.kind ?? 'unknown') as WidgetKind
        return {
          id: widget.id,
          label: widget.title ?? widget.id,
          semantics: widgetSemantics(registration, { liveEnabled: false }),
          table: tableFallback(kind, registration),
          empty: emptyWidgetSentence(),
          spoken: spokenValue(String(widget.kind ?? 'unknown'), null),
        }
      }),
    [widgets],
  )

  return (
    <div dir={dir} className="flex flex-col gap-4">
      <GlassPanel as="section" radius={16} className="p-4">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="flex-1 text-sm font-medium text-body">{t('designerPanels.a11y.title')}</h3>
          <span className="text-xs text-secondary">
            {t('designerPanels.a11y.blocking', { count: report.blocking })}
          </span>
          <span className="text-xs text-tertiary">
            {t('designerPanels.a11y.advisory', { count: report.advisory })}
          </span>
        </div>

        {report.ok ? (
          <p className="mt-2 text-xs text-secondary">{t('designerPanels.a11y.ok')}</p>
        ) : (
          <ul className="mt-2 flex flex-col gap-1.5">
            {report.issues.map((issue) => (
              <li key={`${issue.rule}:${issue.widgetId}`} className="text-xs">
                <span
                  className={issue.severity === 'blocking' ? 'text-danger-text' : 'text-secondary'}
                >
                  {issue.rule}
                </span>{' '}
                <span className="text-secondary">
                  {issue.widgetId}: {issue.fix}
                </span>
              </li>
            ))}
          </ul>
        )}

        {!trusted && (
          <p className="mt-2 text-xs text-danger-text">{t('designerPanels.a11y.stale')}</p>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {onPublish && (
            <button
              type="button"
              onClick={onPublish}
              disabled={blocked}
              aria-describedby={blocked ? 'a11y-publish-blocked' : undefined}
              className="rounded-xl bg-neutral-900 px-3 py-1.5 text-xs text-white disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white dark:text-neutral-900"
            >
              {t('designerPanels.publish')}
            </button>
          )}
          {blocked && (
            <p id="a11y-publish-blocked" role="status" className="text-xs text-danger-text">
              {t('designerPanels.publishBlocked', { count: report.blocking })}
            </p>
          )}
        </div>
      </GlassPanel>

      {contrast && (
        <GlassPanel as="section" radius={16} className="p-4 text-xs text-secondary">
          <p>
            {t('designerPanels.a11y.contrast', {
              alpha: contrast.scrim.alpha.toFixed(2),
              ratio: contrast.scrim.ratio.toFixed(2),
            })}
          </p>
          {contrast.scrim.fallback && (
            <p className="mt-1 text-danger-text">{t('designerPanels.a11y.contrastFallback')}</p>
          )}
          <p className="mt-1 text-tertiary">
            target {contrast.target.toFixed(1)}:1 · cover luminance {contrast.luminance.toFixed(3)}
          </p>
        </GlassPanel>
      )}

      <GlassPanel as="section" radius={16} className="p-4">
        <h3 className="text-sm font-medium text-body">{t('designerPanels.a11y.semantics')}</h3>
        <ul className="mt-2 flex flex-col gap-2">
          {semantics.map((entry) => (
            <li key={entry.id} className="text-xs text-secondary">
              <p className="text-body">{entry.label}</p>
              <p>
                {entry.semantics.role} · h{entry.semantics.headingLevel} · {entry.semantics.live}
              </p>
              <p>
                {entry.table.available
                  ? t('designerPanels.a11y.table')
                  : t('designerPanels.a11y.tableMissing')}
              </p>
              <p>
                {t('designerPanels.a11y.emptySentence')}: {entry.empty.sentenceKey}
              </p>
              <p>
                {t('designerPanels.a11y.spoken')}: {entry.spoken}
              </p>
            </li>
          ))}
        </ul>
      </GlassPanel>
    </div>
  )
}
