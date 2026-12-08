'use client'

/**
 * What an author sees about a unit's confusion (spec 20.22 LMS-222): the notes learners left, unit by
 * unit, and the exam's item analysis beside them (LMS-052). The rules are
 * `@learning-hub/core/courses/feedback-insight` and `.../item-analysis`; this panel only words them.
 * A unit above the median of the author's own units is marked, and the mark says what could be
 * checked, never what to change. The median's basis is stated, so a median of zero cannot read as if
 * a flagged unit were rare. Nothing here compares an author with anyone else, and nothing here is a
 * score. The two columns swap sides in a right-to-left layout.
 */
import React from 'react'
import {
  MIN_ATTEMPTS_FOR_FIGURE,
  feedbackInsightText,
  type FeedbackInsight,
  type FeedbackItemFigure,
} from '@learning-hub/core/courses/feedback-insight'
import { Badge, Button, Callout, EmptyState, Panel } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--lms-feedback'

export type InsightResponse = FeedbackInsight & { itemsConnected: boolean }

export function FeedbackInsightPanel({
  insight,
  authorId,
  locale,
}: {
  insight: InsightResponse
  authorId: string
  locale?: string
}) {
  const { t, dir } = useAppTranslator(locale)
  const figure = (f: FeedbackItemFigure) =>
    f.enough
      ? t('lmsfb.insight.item.figure', {
          item: f.itemId,
          percent: f.wrongPercent,
          attempts: f.attempts,
        })
      : t('lmsfb.insight.item.notEnough', {
          item: f.itemId,
          attempts: f.attempts,
          floor: MIN_ATTEMPTS_FOR_FIGURE,
        })
  const asText = () =>
    feedbackInsightText(
      insight,
      { id: authorId, authorIds: [authorId] },
      {
        title: (days) => t('lmsfb.insight.window', { days }),
        medianBasis: (units, withNotes) => t('lmsfb.insight.medianBasis', { units, withNotes }),
        itemsTitle: (count) => t('lmsfb.insight.items.title') + ` (${count})`,
        otherVersion: (count) => t('lmsfb.insight.items.otherVersion', { count }),
        unit: (unit, count, high) =>
          `${t('lmsfb.insight.unit', { unit })}: ${t('lmsfb.insight.notes', { count })}${high ? `. ${t('lmsfb.insight.high', { median: insight.median })}` : ''}`,
        item: figure,
        check: (code) => t(`lmsfb.insight.check.${code}`),
      },
    ) ?? ''
  const noNotes = insight.units.every((u) => u.noteCount === 0)
  return (
    <Panel className="space-y-3" dir={dir} data-testid="feedback-insight">
      <h3 className="font-semibold">{t('lmsfb.insight.title')}</h3>
      <p className="text-sm text-secondary">
        {t('lmsfb.insight.window', { days: insight.windowDays })}
      </p>
      {noNotes && insight.examItems.length === 0 ? (
        <EmptyState title={t('lmsfb.insight.empty')} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <section className="space-y-2" aria-label={t('lmsfb.insight.notes.title')}>
            <h4 className="text-sm font-medium">{t('lmsfb.insight.notes.title')}</h4>
            <p className="text-xs text-tertiary">
              {t('lmsfb.insight.medianBasis', {
                units: insight.medianUnits,
                withNotes: insight.unitsWithNotes,
              })}
            </p>
            {insight.median === 0 && (
              <p className="text-xs text-tertiary">{t('lmsfb.insight.medianZero')}</p>
            )}
            {noNotes ? (
              <p className="text-sm text-secondary">{t('lmsfb.insight.empty')}</p>
            ) : (
              <ul className="space-y-2">
                {insight.units.map((u) => (
                  <li
                    key={u.unitId}
                    className="rounded-xl border border-neutral-200 dark:border-(--hub-border) p-3 text-sm"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium" dir="auto">
                        {t('lmsfb.insight.unit', { unit: u.unitId })}
                      </span>
                      <Badge>{t('lmsfb.insight.notes', { count: u.noteCount })}</Badge>
                    </div>
                    {u.high && (
                      <div className="mt-1 space-y-1">
                        <p>{t('lmsfb.insight.high', { median: insight.median })}</p>
                        <ul className="list-disc ps-5 text-secondary">
                          {u.checks.map((c) => (
                            <li key={c}>{t(`lmsfb.insight.check.${c}`)}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {u.items.length > 0 && (
                      <ul className="mt-1 text-secondary">
                        {u.items.map((f) => (
                          <li key={f.itemId}>{figure(f)}</li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            )}
            <Button
              variant="secondary"
              onClick={() => void navigator.clipboard?.writeText(asText())}
            >
              {t('lmsfb.insight.export')}
            </Button>
          </section>
          <section className="space-y-2" aria-label={t('lmsfb.insight.items.title')}>
            <h4 className="text-sm font-medium">{t('lmsfb.insight.items.title')}</h4>
            {!insight.itemsConnected ? (
              <Callout tone="info">{t('lmsfb.insight.items.none')}</Callout>
            ) : (
              <>
                <p className="text-xs text-tertiary">{t('lmsfb.insight.items.connected')}</p>
                {insight.examItems.length === 0 ? (
                  <p className="text-sm text-secondary">{t('lmsfb.insight.items.empty')}</p>
                ) : (
                  <ul className="space-y-1 text-sm text-secondary">
                    {insight.examItems.map((f) => (
                      <li key={f.itemId}>{figure(f)}</li>
                    ))}
                  </ul>
                )}
                {insight.attemptsOtherVersion > 0 && (
                  <p className="text-xs text-tertiary">
                    {t('lmsfb.insight.items.otherVersion', {
                      count: insight.attemptsOtherVersion,
                    })}
                  </p>
                )}
              </>
            )}
          </section>
        </div>
      )}
    </Panel>
  )
}
