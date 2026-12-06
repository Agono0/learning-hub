'use client'

import { formatAppPercent } from '@/lib/format'
import React from 'react'
import { Badge } from './Feedback'
import { ProgressBar } from './Progress'
import { useAppTranslator } from '@/lib/use-app-translator'
import './lane-catalogs/subsets/src-ui--s57-hud-keys'

export interface SuccessiveRelearningHUDProps {
  currentSessionIndex: number
  totalSessions: number
  sessionCriterionPercent: number
  activeQueueCount: number
  completedCount: number
  ebbinghausSavingsPercent: number
  retentionDecayLambda: number
  estimatedRetention: number
  nextSessionDueInDays: number | null
  onAdvanceSession?: () => void
  canAdvanceSession?: boolean
}

export function SuccessiveRelearningHUD({
  currentSessionIndex,
  totalSessions,
  sessionCriterionPercent,
  activeQueueCount,
  completedCount,
  ebbinghausSavingsPercent,
  retentionDecayLambda,
  estimatedRetention,
  nextSessionDueInDays,
  onAdvanceSession,
  canAdvanceSession,
}: SuccessiveRelearningHUDProps) {
  const { t } = useAppTranslator()
  const isAcquisition = currentSessionIndex === 0
  const isAllComplete = currentSessionIndex >= totalSessions

  return (
    <div className="panel p-5 space-y-5">
      {/* Top Header & Session Wave Status */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 dark:border-(--hub-border) pb-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold tracking-wider uppercase text-secondary">
              {t('s57.successiverelearninghud.01')}
            </span>
            <Badge
              tone={isAcquisition ? 'accent' : 'success'}
              className="shrink-0 whitespace-nowrap"
            >
              {isAcquisition
                ? t('s57.successiverelearninghud.02', { n: 0 })
                : t('s57.successiverelearninghud.03', {
                    current: currentSessionIndex,
                    total: totalSessions,
                  })}
            </Badge>
            {isAllComplete && <Badge tone="success">{t('s57.successiverelearninghud.04')}</Badge>}
            <Badge tone="neutral" className="shrink-0 whitespace-nowrap">
              Rawson &amp; Dunlosky (2012)
            </Badge>
          </div>
          <h3 className="text-base font-medium text-strong">
            {isAcquisition
              ? t('s57.successiverelearninghud.05')
              : t('s57.successiverelearninghud.06', { index: currentSessionIndex })}
          </h3>
        </div>

        {/* Advance Wave CTA */}
        {canAdvanceSession && onAdvanceSession && (
          <button
            type="button"
            onClick={onAdvanceSession}
            className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
          >
            {t('s57.successiverelearninghud.07')}
          </button>
        )}
      </div>

      {/* Telemetry Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Session Criterion Completion */}
        <div className="panel-inset p-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-strong">{t('s57.successiverelearninghud.08')}</span>
            <span className="font-bold text-strong">{sessionCriterionPercent}%</span>
          </div>
          <ProgressBar value={sessionCriterionPercent / 100} />
          <div className="flex justify-between text-11 text-secondary">
            <span>{t('s57.successiverelearninghud.09', { count: activeQueueCount })}</span>
            <span className="text-status-success-text dark:text-status-success-text font-medium">
              {t('s57.successiverelearninghud.10', { count: completedCount })}
            </span>
          </div>
        </div>

        {/* Metric 2: Ebbinghaus Savings Metric */}
        <div className="panel-inset p-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-strong">{t('s57.successiverelearninghud.11')}</span>
            <span className="font-bold text-ac-text dark:text-indigo-400 text-sm">
              {isAcquisition ? t('s57.successiverelearninghud.12') : `${ebbinghausSavingsPercent}%`}
            </span>
          </div>
          <ProgressBar value={isAcquisition ? 0.05 : ebbinghausSavingsPercent / 100} />
          <div className="flex justify-between text-11 text-secondary">
            <span>{t('s57.successiverelearninghud.13', { n: 0 })}</span>
            <span className="text-secondary font-medium">
              {isAcquisition
                ? t('s57.successiverelearninghud.14')
                : t('s57.successiverelearninghud.15')}
            </span>
          </div>
        </div>

        {/* Metric 3: Forgetting Decay Deceleration */}
        <div className="panel-inset p-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-strong">{t('s57.successiverelearninghud.16')}</span>
            <span className="font-bold text-status-warning-text dark:text-status-warning-text">
              {retentionDecayLambda.toFixed(4)}
            </span>
          </div>
          <ProgressBar value={Math.max(0.1, 1 - retentionDecayLambda / 0.12)} />
          <div className="flex justify-between text-11 text-secondary">
            <span>{t('s57.successiverelearninghud.17')}</span>
            <span className="text-status-success-text dark:text-status-success-text font-medium">
              {t('s57.successiverelearninghud.18')}
            </span>
          </div>
        </div>

        {/* Metric 4: Cohort Retention Confidence */}
        <div className="panel-inset p-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-strong">{t('s57.successiverelearninghud.19')}</span>
            <span className="font-bold text-status-success-text dark:text-status-success-text text-sm">
              {formatAppPercent(estimatedRetention)}
            </span>
          </div>
          <ProgressBar value={estimatedRetention} />
          <div className="flex justify-between text-11 text-secondary">
            <span>
              {nextSessionDueInDays !== null
                ? t('s57.successiverelearninghud.20', { days: nextSessionDueInDays })
                : t('s57.successiverelearninghud.21')}
            </span>
            <span className="text-secondary font-medium">
              {t('s57.successiverelearninghud.22')}
            </span>
          </div>
        </div>
      </div>

      {/* Research Citation Callout */}
      <div className="rounded-lg bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/40 p-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-ac-text dark:text-indigo-300">
        <div>
          <strong>Rawson &amp; Dunlosky (2012):</strong> &ldquo;Successive relearning yields large
          and durable gains in retention when items are practiced to a criterion of 1–2 correct
          recalls across spaced relearning intervals.&rdquo;
        </div>
        <Badge tone="accent" className="shrink-0 whitespace-nowrap">
          {t('s57.successiverelearninghud.23')}
        </Badge>
      </div>
    </div>
  )
}
