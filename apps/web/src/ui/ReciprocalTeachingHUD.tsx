'use client'

/**
 * Learning HUB — Reciprocal Teaching & Dialogic Questioning HUD
 *
 * Real-time cognitive telemetry tracking:
 * - Ann L. Brown & Annemarie Palincsar (1984) Reciprocal Teaching
 * - Michelene T. H. Chi & Ruth Wylie (2014) The ICAP Engagement Framework
 * - Alison King (1990, 1999) Guided Reciprocal Peer Questioning
 * - Shannon Entropy Reciprocal Strategy Balance Score (RSBS)
 * - Elaboration Depth Index (EDI) & Metacognitive Repair Ratio (MRR)
 * - Composite Reciprocal Dialogue Maturity Score (RDMS)
 */

import React from 'react'
import type { ReciprocalEvaluation } from '@learning-hub/core/reciprocal-teaching'
import { useAppTranslator } from '@/lib/use-app-translator'
import { Badge } from './Feedback'
import { Panel } from './Panel'
import { ProgressBar } from './Progress'
import {
  BookOpen,
  CheckCircle2,
  HelpCircle,
  Layers,
  Lightbulb,
  MessageCircleQuestion,
  Sparkles,
  TrendingUp,
  Wrench,
} from 'lucide-react'
import { MetricText } from '@/ui/MetricText'
import './lane-catalogs/subsets/src-ui--s57-hud-keys'

export interface ReciprocalTeachingHUDProps {
  evaluation: ReciprocalEvaluation
  activePassageTitle?: string
  className?: string
}

export function ReciprocalTeachingHUD({
  evaluation,
  activePassageTitle,
  className = '',
}: ReciprocalTeachingHUDProps) {
  const { t } = useAppTranslator()
  const bandMeta: Record<
    ReciprocalEvaluation['masteryBand'],
    {
      label: string
      tone: 'neutral' | 'warning' | 'accent' | 'success'
      desc: string
    }
  > = {
    mastery_interactive: {
      label: 's57.reciprocalhud.01',
      tone: 'success',
      desc: 's57.reciprocalhud.02',
    },
    proficient_constructive: {
      label: 's57.reciprocalhud.03',
      tone: 'accent',
      desc: 's57.reciprocalhud.04',
    },
    developing_active: {
      label: 's57.reciprocalhud.05',
      tone: 'warning',
      desc: 's57.reciprocalhud.06',
    },
    novice_passive: {
      label: 's57.reciprocalhud.07',
      tone: 'neutral',
      desc: 's57.reciprocalhud.08',
    },
  }

  const currentBand = bandMeta[evaluation.masteryBand]

  return (
    <Panel className={`space-y-4 ${className}`}>
      {/* Header Banner */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-neutral-200 dark:border-(--hub-border) pb-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-(--hub-primary-soft,rgba(59,130,246,0.1)) text-(--hub-primary,#2563eb)">
            <MessageCircleQuestion className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-strong">{t('s57.reciprocalhud.09')}</h3>
            {activePassageTitle && (
              <p className="text-xs text-secondary">
                {t('s57.reciprocalhud.10', { title: activePassageTitle })}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Badge tone={currentBand.tone}>{t(currentBand.label)}</Badge>
          <Badge tone="neutral">
            {t('s57.reciprocalhud.11', {
              user: evaluation.userTurnsCount,
              total: evaluation.totalTurns,
            })}
          </Badge>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {/* 1. RDMS Master Score */}
        <div className="rounded-lg border border-neutral-200 dark:border-(--hub-border) bg-white dark:bg-(--hub-panel) p-3 space-y-2">
          <div className="flex items-center justify-between text-xs text-secondary">
            <span className="font-medium flex items-center gap-1">
              <Sparkles className="h-3.5 w-3.5 text-(--hub-primary,#2563eb)" />
              {t('s57.reciprocalhud.12')}
            </span>
            <span className="font-semibold text-strong">{evaluation.rdms}/100</span>
          </div>
          <ProgressBar percent={evaluation.rdms} className="h-2" />
          <p className="text-11 text-secondary leading-tight">{t('s57.reciprocalhud.13')}</p>
        </div>

        {/* 2. ICAP Composite (ICS) */}
        <div className="rounded-lg border border-neutral-200 dark:border-(--hub-border) bg-white dark:bg-(--hub-panel) p-3 space-y-2">
          <div className="flex items-center justify-between text-xs text-secondary">
            <span className="font-medium flex items-center gap-1">
              <Layers className="h-3.5 w-3.5 text-(--hub-accent,#8b5cf6)" />
              {t('s57.reciprocalhud.14')}
            </span>
            <span className="font-semibold text-strong">{evaluation.icap.ics}/100</span>
          </div>
          <ProgressBar percent={evaluation.icap.ics} className="h-2" />
          <div className="flex items-center justify-between text-10 text-secondary">
            <MetricText
              label={t('s57.reciprocalhud.15')}
              value={Math.round(evaluation.icap.interactiveRatio * 100)}
              unit="%"
            />
            <MetricText
              label={t('s57.reciprocalhud.16')}
              value={Math.round(evaluation.icap.constructiveRatio * 100)}
              unit="%"
            />
            <MetricText
              label={t('s57.reciprocalhud.17')}
              value={Math.round(evaluation.icap.activeRatio * 100)}
              unit="%"
            />
          </div>
        </div>

        {/* 3. Strategy Balance Score (RSBS) */}
        <div className="rounded-lg border border-neutral-200 dark:border-(--hub-border) bg-white dark:bg-(--hub-panel) p-3 space-y-2">
          <div className="flex items-center justify-between text-xs text-secondary">
            <span className="font-medium flex items-center gap-1">
              <TrendingUp className="h-3.5 w-3.5 text-(--hub-success,#10b981)" />
              {t('s57.reciprocalhud.18')}
            </span>
            <span className="font-semibold text-strong">{evaluation.strategy.rsbs}/100</span>
          </div>
          <ProgressBar percent={evaluation.strategy.rsbs} className="h-2" />
          <p className="text-11 text-secondary leading-tight">
            {t('s57.reciprocalhud.19')}
            <span className="font-medium capitalize">{evaluation.strategy.dominantRole}</span>
          </p>
        </div>

        {/* 4. Elaboration & Metacognitive Repair */}
        <div className="rounded-lg border border-neutral-200 dark:border-(--hub-border) bg-white dark:bg-(--hub-panel) p-3 space-y-2">
          <div className="flex items-center justify-between text-xs text-secondary">
            <span className="font-medium flex items-center gap-1">
              <Wrench className="h-3.5 w-3.5 text-(--hub-warning,#f59e0b)" />
              {t('s57.reciprocalhud.20')}
            </span>
            <span className="font-semibold text-strong">
              {t('s57.reciprocalhud.21', { value: evaluation.elaboration.edi })}
            </span>
          </div>
          <ProgressBar percent={evaluation.elaboration.edi} className="h-2" />
          <div className="flex items-center justify-between text-10 text-secondary">
            <span>
              {t('s57.reciprocalhud.22', { count: evaluation.elaboration.causalConnectorsCount })}
            </span>
            <MetricText
              label={t('s57.reciprocalhud.23')}
              value={Math.round(evaluation.repair.mrr * 100)}
              unit="%"
            />
          </div>
        </div>
      </div>

      {/* Reciprocal 4-Role Mini Strip */}
      <div className="rounded-lg border border-neutral-200 dark:border-(--hub-border) bg-white dark:bg-(--hub-panel) p-2.5">
        <div className="text-11 font-medium text-secondary mb-2 flex items-center justify-between">
          <span>{t('s57.reciprocalhud.24')}</span>
          {evaluation.strategy.neglectedRoles.length > 0 && (
            <span className="text-status-warning-text dark:text-status-warning-text">
              {t('s57.reciprocalhud.25', { roles: evaluation.strategy.neglectedRoles.join(', ') })}
            </span>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="flex items-center justify-between rounded bg-neutral-100 dark:bg-neutral-800/50 px-2 py-1 text-xs">
            <span className="text-secondary flex items-center gap-1">
              <HelpCircle className="h-3 w-3 text-blue-500" /> {t('s57.reciprocalhud.26')}
            </span>
            <span className="font-semibold text-strong">
              {evaluation.strategy.roleFrequencies.questioner}
            </span>
          </div>
          <div className="flex items-center justify-between rounded bg-neutral-100 dark:bg-neutral-800/50 px-2 py-1 text-xs">
            <span className="text-secondary flex items-center gap-1">
              <Wrench className="h-3 w-3 text-status-success-text" /> {t('s57.reciprocalhud.27')}
            </span>
            <span className="font-semibold text-strong">
              {evaluation.strategy.roleFrequencies.clarifier}
            </span>
          </div>
          <div className="flex items-center justify-between rounded bg-neutral-100 dark:bg-neutral-800/50 px-2 py-1 text-xs">
            <span className="text-secondary flex items-center gap-1">
              <BookOpen className="h-3 w-3 text-ac-text" /> {t('s57.reciprocalhud.28')}
            </span>
            <span className="font-semibold text-strong">
              {evaluation.strategy.roleFrequencies.summarizer}
            </span>
          </div>
          <div className="flex items-center justify-between rounded bg-neutral-100 dark:bg-neutral-800/50 px-2 py-1 text-xs">
            <span className="text-secondary flex items-center gap-1">
              <Lightbulb className="h-3 w-3 text-status-warning-text" /> {t('s57.reciprocalhud.29')}
            </span>
            <span className="font-semibold text-strong">
              {evaluation.strategy.roleFrequencies.predictor}
            </span>
          </div>
        </div>
      </div>

      {/* Feedback & Recommendations */}
      {evaluation.feedback.length > 0 && (
        <div className="rounded-lg border border-neutral-200 dark:border-(--hub-border) bg-white/50 dark:bg-(--hub-panel)/50 p-3 space-y-1 text-xs">
          <div className="font-medium text-strong flex items-center gap-1">
            <CheckCircle2 className="h-3.5 w-3.5 text-(--hub-success,#10b981)" />
            {t('s57.reciprocalhud.30')}
          </div>
          <ul className="list-disc ps-4 space-y-0.5 text-secondary">
            {evaluation.feedback.map((item, idx) => (
              <li key={`fb-${idx}`}>{item}</li>
            ))}
            {evaluation.recommendations.map((rec, idx) => (
              <li key={`rec-${idx}`} className="text-(--hub-primary,#2563eb)">
                {t('s57.reciprocalhud.31')}
                {rec}
              </li>
            ))}
          </ul>
        </div>
      )}
    </Panel>
  )
}
