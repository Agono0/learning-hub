'use client'

/**
 * @file apps/web/src/ui/CognitiveApprenticeshipHUD.tsx
 * @description High-density HUD visualizing Cognitive Apprenticeship stages (Collins et al., 1989)
 * and Legitimate Peripheral Participation trajectory (Lave & Wenger, 1991).
 */

import { formatAppPercent } from '@/lib/format'
import React from 'react'
import {
  type ApprenticeshipMetrics,
  type ApprenticeshipStage,
  type ParticipationLevel,
} from '@learning-hub/core/apprenticeship'
import { useAppTranslator } from '@/lib/use-app-translator'
import { Badge, Panel, ProgressBar } from '@/ui'
import { Brain, CheckCircle2, Compass, Eye, Layers, Sparkles, Users } from 'lucide-react'
import './lane-catalogs/subsets/src-ui--s54-hud-keys'

export interface CognitiveApprenticeshipHUDProps {
  readonly currentStage: ApprenticeshipStage
  readonly metrics: ApprenticeshipMetrics
  readonly onSelectStage?: (stage: ApprenticeshipStage) => void
  readonly className?: string
}

/**
 * The stage and participation words as keys the surface generator can see: it
 * resolves a literal map bound to a name containing `KEY` and cannot resolve
 * `t(info.name)` or `t(participation.title)`, which is why these twenty painted as
 * keys. `PARTICIPATION_COLOR` keeps the one non-word field.
 */
const STAGE_NAME_KEYS: Record<ApprenticeshipStage, string> = {
  modeling: 's54.apprenticeship.stage-modeling',
  coaching: 's54.apprenticeship.stage-coaching',
  scaffolding: 's54.apprenticeship.stage-scaffolding',
  articulation: 's54.apprenticeship.stage-articulation',
  reflection: 's54.apprenticeship.stage-reflection',
  exploration: 's54.apprenticeship.stage-exploration',
}

const STAGE_DESC_KEYS: Record<ApprenticeshipStage, string> = {
  modeling: 's54.apprenticeship.stage-modeling-desc',
  coaching: 's54.apprenticeship.stage-coaching-desc',
  scaffolding: 's54.apprenticeship.stage-scaffolding-desc',
  articulation: 's54.apprenticeship.stage-articulation-desc',
  reflection: 's54.apprenticeship.stage-reflection-desc',
  exploration: 's54.apprenticeship.stage-exploration-desc',
}

const PARTICIPATION_TITLE_KEYS: Record<ParticipationLevel, string> = {
  peripheral_observer: 's54.apprenticeship.participation-peripheral',
  guided_contributor: 's54.apprenticeship.participation-guided',
  autonomous_practitioner: 's54.apprenticeship.participation-autonomous',
  master_modeler: 's54.apprenticeship.participation-master',
}

const PARTICIPATION_DESC_KEYS: Record<ParticipationLevel, string> = {
  peripheral_observer: 's54.apprenticeship.participation-peripheral-desc',
  guided_contributor: 's54.apprenticeship.participation-guided-desc',
  autonomous_practitioner: 's54.apprenticeship.participation-autonomous-desc',
  master_modeler: 's54.apprenticeship.participation-master-desc',
}

const PARTICIPATION_COLOR: Record<ParticipationLevel, string> = {
  peripheral_observer:
    'bg-neutral-100 text-tertiary border-neutral-200 dark:bg-neutral-800 dark:border-hub-border',
  guided_contributor: 'bg-sky-500/10 text-status-info-text border-sky-500/30',
  autonomous_practitioner: 'bg-emerald-500/10 text-status-success-text border-emerald-500/30',
  master_modeler: 'bg-purple-500/10 text-ac-text border-purple-500/30',
}

export function CognitiveApprenticeshipHUD({
  currentStage,
  metrics,
  onSelectStage,
  className = '',
}: CognitiveApprenticeshipHUDProps) {
  const { t } = useAppTranslator()
  const stages: ApprenticeshipStage[] = [
    'modeling',
    'coaching',
    'scaffolding',
    'articulation',
    'reflection',
    'exploration',
  ]

  return (
    <Panel className={`space-y-4 p-4 sm:p-5 ${className}`}>
      {/* Top Banner: LPP Status & Key Metrics */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-neutral-200/60 dark:border-(--hub-border)/60 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10 text-ac-text dark:text-indigo-400">
            <Compass className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-semibold text-strong">
                {t('s54.apprenticeship.title')}
              </span>
              <Badge
                className={`text-10 font-medium border ${PARTICIPATION_COLOR[metrics.participationLevel]}`}
              >
                <Users className="mr-1 h-3 w-3 inline" />
                {t(PARTICIPATION_TITLE_KEYS[metrics.participationLevel])}
              </Badge>
            </div>
            <p className="text-xs text-tertiary mt-0.5">
              {t(PARTICIPATION_DESC_KEYS[metrics.participationLevel])}
            </p>
          </div>
        </div>

        {/* Numeric Stat Badges */}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="panel-inset flex items-center gap-1.5 px-2.5 py-1.5">
            <Brain className="h-3.5 w-3.5 text-ac-text dark:text-indigo-400" />
            <span className="text-tertiary">{t('s54.apprenticeship.tacit-extraction')}</span>
            <span className="font-bold text-strong">
              {formatAppPercent(metrics.tacitExtractionRate)}
            </span>
          </div>

          <div className="panel-inset flex items-center gap-1.5 px-2.5 py-1.5">
            <Layers className="h-3.5 w-3.5 text-status-info-text" />
            <span className="text-tertiary">{t('s54.apprenticeship.fading-index')}</span>
            <span className="font-bold text-strong">{formatAppPercent(metrics.fadingIndex)}</span>
          </div>

          <div className="panel-inset flex items-center gap-1.5 px-2.5 py-1.5">
            <Sparkles className="h-3.5 w-3.5 text-status-warning-text" />
            <span className="text-tertiary">{t('s54.apprenticeship.principles')}</span>
            <span className="font-bold text-strong">
              <bdi dir="ltr">
                {metrics.extractedPrincipleCount}/{metrics.totalAvailablePrinciples}
              </bdi>
            </span>
          </div>
        </div>
      </div>

      {/* Apprenticeship Stages Pipeline */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-tertiary">
          <span className="font-medium text-strong flex items-center gap-1.5">
            <Eye className="h-3.5 w-3.5 text-ac-text dark:text-indigo-400" />
            {t('s54.apprenticeship.progression')}
          </span>
          <span>
            {t('s54.apprenticeship.readiness', {
              count: Object.values(metrics.stageReadiness).filter(Boolean).length,
            })}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {stages.map((st) => {
            const isCurrent = currentStage === st
            const isUnlocked = metrics.stageReadiness[st]

            return (
              <button
                key={st}
                type="button"
                onClick={() => onSelectStage?.(st)}
                className={`flex flex-col text-start rounded-lg p-2.5 border transition-[color,background-color,border-color,opacity] text-xs ${
                  isCurrent
                    ? 'border-indigo-600 dark:border-indigo-400 bg-indigo-500/10 shadow-sm ring-1 ring-indigo-500/40'
                    : isUnlocked
                      ? 'border-neutral-200 dark:border-(--hub-border) bg-neutral-100/40 dark:bg-(--hub-panel-2)/40 hover:bg-white dark:hover:bg-(--hub-panel)'
                      : 'border-neutral-200/40 dark:border-(--hub-border)/40 bg-neutral-100/20 dark:bg-(--hub-panel-2)/20 opacity-75'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`font-semibold ${
                      isCurrent ? 'text-ac-text dark:text-indigo-400' : 'text-strong'
                    }`}
                  >
                    {t(STAGE_NAME_KEYS[st])}
                  </span>
                  {isUnlocked && <CheckCircle2 className="h-3 w-3 text-status-success-text" />}
                </div>
                <span className="text-10 text-tertiary mt-1 line-clamp-1">
                  {t(STAGE_DESC_KEYS[st])}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Progress Bars: Extraction and Fading */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
        <div className="space-y-1.5">
          <div className="flex justify-between text-11">
            <span className="text-tertiary">{t('s54.apprenticeship.tacit-mastery')}</span>
            <span className="font-medium text-strong">
              {t('s54.apprenticeship.maxims', {
                done: metrics.extractedPrincipleCount,
                total: metrics.totalAvailablePrinciples ?? 0,
              })}
            </span>
          </div>
          <ProgressBar value={metrics.tacitExtractionRate} />
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-11">
            <span className="text-tertiary">{t('s54.apprenticeship.fading')}</span>
            <span className="font-medium text-strong">
              {t('s54.apprenticeship.autonomy', { n: Math.round(metrics.fadingIndex * 100) })}
            </span>
          </div>
          <ProgressBar value={metrics.fadingIndex} />
        </div>
      </div>
    </Panel>
  )
}
