'use client'

/**
 * @file SelfExplanationHUD.tsx
 * @description Real-time Justification Depth Index (JDS), Rule Naming, and Schema Inversion Telemetry HUD.
 *
 * Grounded in:
 * - Michelene T. H. Chi et al. (1989) Principle-Based Self-Explanation vs Paraphrasing.
 * - Vincent Aleven & Kenneth R. Koedinger (2002) Cognitive Tutor Rule-Naming Accuracy.
 * - Alexander Renkl (2002) Schema Inversion & Boundary Counterfactual Testing.
 */

import { formatAppPercent } from '@/lib/format'
import React from 'react'
import {
  ExplanationEvaluationTelemetry,
  JustificationType,
} from '@learning-hub/core/explanation/self-explanation-engine'
import { Badge } from './Feedback'
import { ProgressBar } from './Progress'
import {
  Award,
  Brain,
  CheckCircle2,
  HelpCircle,
  Sparkles,
  Target,
  XCircle,
  Zap,
} from 'lucide-react'
import { useAppTranslator } from '@/lib/use-app-translator'
import './lane-catalogs/subsets/src-ui--s57-hud-keys'

export interface SelfExplanationHUDProps {
  telemetry: ExplanationEvaluationTelemetry | null
  currentStepNumber: number
  totalSteps: number
  activeRuleName?: string | null
  className?: string
}

/**
 * The justification words as keys the surface generator can see: it cannot resolve
 * `t(config.label)`, which is why these eight painted as keys.
 */
const JUSTIFICATION_LABEL_KEYS: Record<JustificationType, string> = {
  principle_based: 's57.selfexplanationhud.01',
  goal_operator: 's57.selfexplanationhud.03',
  coherence_building: 's57.selfexplanationhud.05',
  superficial_paraphrase: 's57.selfexplanationhud.07',
}

const JUSTIFICATION_DESC_KEYS: Record<JustificationType, string> = {
  principle_based: 's57.selfexplanationhud.02',
  goal_operator: 's57.selfexplanationhud.04',
  coherence_building: 's57.selfexplanationhud.06',
  superficial_paraphrase: 's57.selfexplanationhud.08',
}

const JUSTIFICATION_CONFIG: Record<
  JustificationType,
  { tone: 'success' | 'cyan' | 'violet' | 'warning' }
> = {
  principle_based: {
    tone: 'success',
  },
  goal_operator: {
    tone: 'cyan',
  },
  coherence_building: {
    tone: 'violet',
  },
  superficial_paraphrase: {
    tone: 'warning',
  },
}

export function SelfExplanationHUD({
  telemetry,
  currentStepNumber,
  totalSteps,
  activeRuleName,
  className = '',
}: SelfExplanationHUDProps) {
  const { t } = useAppTranslator()
  const depthScore = telemetry ? telemetry.justificationDepthScore : 0
  const justType: JustificationType = telemetry
    ? telemetry.justificationType
    : 'superficial_paraphrase'
  const config = JUSTIFICATION_CONFIG[justType]

  return (
    <div
      className={`rounded-xl border border-neutral-200/80 dark:border-(--hub-border)/80 bg-white/70 dark:bg-(--hub-panel)/70 p-4 shadow-sm backdrop-blur-md ${className}`}
    >
      {/* Top Header & Badges */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200/40 dark:border-(--hub-border)/40 pb-3">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600/10 text-ac-text">
            <Brain className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-strong">{t('s57.selfexplanationhud.09')}</h3>
            <p className="text-xs text-tertiary">{t('s57.selfexplanationhud.25')}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Badge tone={config.tone}>{t(JUSTIFICATION_LABEL_KEYS[justType])}</Badge>
          <span className="font-mono text-xs font-semibold text-tertiary">
            {t('s57.selfexplanationhud.10', { step: currentStepNumber, total: totalSteps })}
          </span>
        </div>
      </div>

      {/* Main Grid Telemetry */}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left Column: Justification Depth Score & Potentiation Multiplier (5 cols) */}
        <div className="panel-inset lg:col-span-5 flex flex-col justify-between p-3.5 space-y-3">
          <div className="flex items-center justify-between text-xs font-semibold text-strong">
            <span className="flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-ac-text" /> {t('s57.selfexplanationhud.11')}
            </span>
            <span className="font-mono text-ac-text font-bold">{depthScore} / 100</span>
          </div>

          <ProgressBar value={depthScore / 100} />

          {/* Retention Multiplier Display */}
          <div className="panel-inset p-2.5 flex items-center justify-between">
            <div className="text-11 text-tertiary">
              <span className="block font-medium text-strong">
                {t('s57.selfexplanationhud.12')}
              </span>
              <span>{t('s57.selfexplanationhud.13')}</span>
            </div>
            <span className="font-mono text-base font-bold text-status-success-text dark:text-status-success-text">
              {telemetry ? `${telemetry.retentionPotentiationMultiplier}x` : '1.00x'}
            </span>
          </div>

          <p className="text-11 text-tertiary leading-tight">
            {t(JUSTIFICATION_DESC_KEYS[justType])}
          </p>
        </div>

        {/* Right Column: Rule-Naming & Schema Inversion Verification (7 cols) */}
        <div className="panel-inset lg:col-span-7 flex flex-col justify-between p-3.5 space-y-3">
          <div className="flex items-center justify-between text-xs font-semibold text-strong">
            <span className="flex items-center gap-1.5">
              <Award className="h-4 w-4 text-status-success-text" /> Cognitive Dual-Check
              {t('s57.selfexplanationhud.14')}
            </span>
            <span className="text-10 text-tertiary">{t('s57.selfexplanationhud.26')}</span>
          </div>

          {/* Dual Check Cards: Rule Naming & Schema Inversion */}
          <div className="grid grid-cols-2 gap-2 text-xs">
            {/* Rule Naming Verification */}
            <div className="panel-inset p-2.5 space-y-1">
              <div className="flex items-center justify-between text-11 text-tertiary">
                <span className="flex items-center gap-1 font-medium">
                  <Target className="h-3.5 w-3.5 text-ac-text" /> {t('s57.selfexplanationhud.15')}
                </span>
                {telemetry ? (
                  telemetry.ruleNamingAccuracy ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-status-success-text" />
                  ) : (
                    <XCircle className="h-3.5 w-3.5 text-status-warning-text" />
                  )
                ) : (
                  <HelpCircle className="h-3.5 w-3.5 text-tertiary" />
                )}
              </div>
              <div className="text-11 font-semibold text-strong">
                {activeRuleName ?? t('s57.selfexplanationhud.16')}
              </div>
              <span className="text-10 text-tertiary block">
                {telemetry?.ruleNamingAccuracy
                  ? t('s57.selfexplanationhud.17')
                  : t('s57.selfexplanationhud.18')}
              </span>
            </div>

            {/* Schema Inversion Verification */}
            <div className="panel-inset p-2.5 space-y-1">
              <div className="flex items-center justify-between text-11 text-tertiary">
                <span className="flex items-center gap-1 font-medium">
                  <Zap className="h-3.5 w-3.5 text-status-warning-text" />{' '}
                  {t('s57.selfexplanationhud.19')}
                </span>
                {telemetry ? (
                  telemetry.inversionMastery ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-status-success-text" />
                  ) : (
                    <XCircle className="h-3.5 w-3.5 text-danger-text" />
                  )
                ) : (
                  <HelpCircle className="h-3.5 w-3.5 text-tertiary" />
                )}
              </div>
              <div className="text-11 font-semibold text-strong">
                {telemetry?.inversionMastery
                  ? t('s57.selfexplanationhud.20')
                  : t('s57.selfexplanationhud.21')}
              </div>
              <span className="text-10 text-tertiary block">
                {telemetry?.inversionMastery
                  ? t('s57.selfexplanationhud.22')
                  : t('s57.selfexplanationhud.23')}
              </span>
            </div>
          </div>

          {/* Keyword Coverage Meter */}
          <div>
            <div className="flex items-center justify-between text-11 text-tertiary mb-1">
              <span>{t('s57.selfexplanationhud.24')}</span>
              <span className="font-mono font-semibold text-strong">
                {telemetry ? `${formatAppPercent(telemetry.mechanisticKeywordCoverage)}` : '0%'}
              </span>
            </div>
            <ProgressBar value={telemetry ? telemetry.mechanisticKeywordCoverage : 0} />
          </div>
        </div>
      </div>
    </div>
  )
}
