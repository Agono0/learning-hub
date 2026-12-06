'use client'

/**
 * Learning HUB — Ontological Category Shift & Conceptual Change HUD
 *
 * Real-time cognitive telemetry display tracking:
 * - Michelene Chi (2013) Ontological Discrepancy Gap (Direct vs Emergent attributes)
 * - Posner, Strike, Hewson & Gertzog (1982) Accommodation Index (D, I, P, F)
 * - Stella Vosniadou (1994) Synthetic Compromise Model risk radar
 * - Andrea diSessa (1993) Dominant Phenomenological Primitive (p-prim) interference
 */

import { formatAppPercent } from '@/lib/format'
import React from 'react'
import type {
  OntologicalDiagnosisResult,
  PosnerConditions,
} from '@learning-hub/core/conceptual-change'
import {
  CANONICAL_PPRIM_CATALOG,
  evaluateOntologicalMaturityTier,
} from '@learning-hub/core/conceptual-change'
import { Badge } from './Feedback'
import { Panel } from './Panel'
import { ProgressBar } from './Progress'
import {
  Activity,
  AlertTriangle,
  Brain,
  CheckCircle2,
  GitBranch,
  Layers,
  Sparkles,
} from 'lucide-react'
import { useAppTranslator } from '@/lib/use-app-translator'
import './lane-catalogs/subsets/src-ui--s57-hud-keys'

export interface OntologicalShiftHUDProps {
  diagnosis: OntologicalDiagnosisResult
  posnerConditions: PosnerConditions
  scenarioTitle: string
  className?: string
}

export function OntologicalShiftHUD({
  diagnosis,
  posnerConditions,
  scenarioTitle,
  className = '',
}: OntologicalShiftHUDProps) {
  const { t } = useAppTranslator()
  const tier = evaluateOntologicalMaturityTier(diagnosis.conceptualShiftReadiness)
  const pprim = CANONICAL_PPRIM_CATALOG[diagnosis.detectedPPrim]

  const tierMeta: Record<
    typeof tier,
    { label: string; tone: 'danger' | 'warning' | 'accent' | 'success'; desc: string }
  > = {
    naive_direct_realist: {
      label: 's57.ontologicalshifthud.01',
      tone: 'danger',
      desc: 's57.ontologicalshifthud.02',
    },
    synthetic_hybridizer: {
      label: 's57.ontologicalshifthud.03',
      tone: 'warning',
      desc: 's57.ontologicalshifthud.04',
    },
    transitional_accommodator: {
      label: 's57.ontologicalshifthud.05',
      tone: 'accent',
      desc: 's57.ontologicalshifthud.06',
    },
    emergent_ontologist: {
      label: 's57.ontologicalshifthud.07',
      tone: 'success',
      desc: 's57.ontologicalshifthud.08',
    },
  }

  const currentTier = tierMeta[tier]

  return (
    <Panel
      className={`p-4 sm:p-5 border border-neutral-200 dark:border-(--hub-border) bg-white dark:bg-(--hub-panel) space-y-4 ${className}`}
    >
      {/* Header telemetry summary */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-200 dark:border-(--hub-border) pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-violet-500/10 dark:bg-violet-500/20 text-ac-text dark:text-ac-text flex items-center justify-center shrink-0">
            <GitBranch className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-bold text-strong tracking-tight">
                {t('s57.ontologicalshifthud.09')}
              </h3>
              <Badge tone="accent">Chi 2013 · Vosniadou · diSessa</Badge>
            </div>
            <p className="text-xs text-secondary">
              {t('s57.ontologicalshifthud.10', { title: scenarioTitle })}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Badge tone={currentTier.tone} dot>
            {t(currentTier.label)}
          </Badge>
        </div>
      </div>

      {/* 4 Core Quantitative Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Metric 1: Conceptual Shift Readiness */}
        <div className="panel-inset p-3 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-11 font-semibold text-secondary flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-ac-text" />
              {t('s57.ontologicalshifthud.11')}
            </span>
            <span className="text-xs font-bold text-strong">
              {formatAppPercent(diagnosis.conceptualShiftReadiness)}
            </span>
          </div>
          <ProgressBar value={diagnosis.conceptualShiftReadiness} />
          <p className="text-10 text-tertiary">{t('s57.ontologicalshifthud.12')}</p>
        </div>

        {/* Metric 2: Posner Accommodation Index */}
        <div className="panel-inset p-3 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-11 font-semibold text-secondary flex items-center gap-1">
              <Activity className="w-3.5 h-3.5 text-ac-text" />
              {t('s57.ontologicalshifthud.13')}
            </span>
            <span className="text-xs font-bold text-strong">
              {formatAppPercent(diagnosis.posnerAccommodationIndex)}
            </span>
          </div>
          <ProgressBar value={diagnosis.posnerAccommodationIndex} />
          <p className="text-10 text-tertiary">{t('s57.ontologicalshifthud.14')}</p>
        </div>

        {/* Metric 3: Ontological Discrepancy Gap */}
        <div className="panel-inset p-3 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-11 font-semibold text-secondary flex items-center gap-1">
              <Layers className="w-3.5 h-3.5 text-status-warning-text" />
              {t('s57.ontologicalshifthud.15')}
            </span>
            <span className="text-xs font-bold text-strong">
              {formatAppPercent(diagnosis.discrepancyGap)}
            </span>
          </div>
          <ProgressBar value={diagnosis.discrepancyGap} />
          <p className="text-10 text-tertiary">{t('s57.ontologicalshifthud.16')}</p>
        </div>

        {/* Metric 4: Synthetic Model Compromise Risk */}
        <div className="panel-inset p-3 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-11 font-semibold text-secondary flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5 text-danger-text" />
              {t('s57.ontologicalshifthud.17')}
            </span>
            <span className="text-xs font-bold text-strong">
              {formatAppPercent(diagnosis.syntheticCompromiseRisk)}
            </span>
          </div>
          <ProgressBar value={diagnosis.syntheticCompromiseRisk} />
          <p className="text-10 text-tertiary">{t('s57.ontologicalshifthud.18')}</p>
        </div>
      </div>

      {/* Cognitive Heuristics Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
        {/* Dominant P-Prim */}
        <div className="panel-inset p-3 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-strong flex items-center gap-1.5">
              <Brain className="w-3.5 h-3.5 text-status-warning-text" />
              {t('s57.ontologicalshifthud.19')}
            </span>
            <Badge tone="warning">{t('s57.ontologicalshifthud.20')}</Badge>
          </div>
          <p className="text-xs font-semibold text-strong">{pprim.name}</p>
          <p className="text-11 text-secondary">{pprim.heuristicRule}</p>
        </div>

        {/* 4 Posner Conditions Breakdown */}
        <div className="panel-inset p-3 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-strong flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-status-success-text" />
              {t('s57.ontologicalshifthud.21')}
            </span>
            <span className="text-10 text-tertiary">D · I · P · F</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
            <div className="panel-inset p-1.5">
              <span className="block text-10 text-tertiary">{t('s57.ontologicalshifthud.22')}</span>
              <span className="text-xs font-bold text-strong">
                {formatAppPercent(posnerConditions.dissatisfaction)}
              </span>
            </div>
            <div className="panel-inset p-1.5">
              <span className="block text-10 text-tertiary">{t('s57.ontologicalshifthud.23')}</span>
              <span className="text-xs font-bold text-strong">
                {formatAppPercent(posnerConditions.intelligibility)}
              </span>
            </div>
            <div className="panel-inset p-1.5">
              <span className="block text-10 text-tertiary">{t('s57.ontologicalshifthud.24')}</span>
              <span className="text-xs font-bold text-strong">
                {formatAppPercent(posnerConditions.plausibility)}
              </span>
            </div>
            <div className="panel-inset p-1.5">
              <span className="block text-10 text-tertiary">{t('s57.ontologicalshifthud.25')}</span>
              <span className="text-xs font-bold text-strong">
                {formatAppPercent(posnerConditions.fruitfulness)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </Panel>
  )
}
