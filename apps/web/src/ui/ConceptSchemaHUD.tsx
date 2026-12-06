'use client'

import { formatAppPercent } from '@/lib/format'
import React from 'react'
import { AlertTriangle, Brain, CheckCircle2, GitBranch, Network, Sparkles } from 'lucide-react'
import { type SchemaRigorMetrics, type SubsumptionRole } from '@learning-hub/core/knowledge-graph'
import { cx } from './cx'
import { useAppTranslator } from '@/lib/use-app-translator'
import { MotionSurface } from '@/motion'
import './lane-catalogs/subsets/src-ui--s54-hud-keys'

export interface ConceptSchemaHUDProps {
  metrics: SchemaRigorMetrics
  schemaTitle: string
  domain: string
  activeConceptLabel?: string | null
  className?: string
}

export function ConceptSchemaHUD({
  metrics,
  schemaTitle,
  domain,
  activeConceptLabel,
  className,
}: ConceptSchemaHUDProps) {
  const { t } = useAppTranslator()
  const {
    totalNodes,
    totalPropositions,
    hierarchicalDepth,
    propositionalValidityScore,
    crossLinkSynthesisRatio,
    meaningfulLearningIndex,
    dominantAssimilationMode,
    detectedAnomalies,
    isSchemaSound,
  } = metrics

  const formatRoleLabel = (role: SubsumptionRole): string => {
    switch (role) {
      case 'root_anchor':
        return t('s54.concept-schema.role-root')
      case 'derivative_subsumption':
        return t('s54.concept-schema.role-derivative')
      case 'correlative_subsumption':
        return t('s54.concept-schema.role-correlative')
      case 'superordinate_synthesis':
        return t('s54.concept-schema.role-superordinate')
      case 'combinatorial_link':
        return t('s54.concept-schema.role-combinatorial')
    }
  }

  const highSeverityAnomalies = detectedAnomalies.filter((a) => a.severity === 'high').length

  return (
    <MotionSurface
      id="hud.concept-schema"
      className={cx(
        'relative flex flex-col overflow-hidden rounded-2xl border bg-white/90 dark:bg-slate-900/90 shadow-2xl backdrop-blur-xl transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter]',
        isSchemaSound
          ? 'border-emerald-500/30 shadow-emerald-950/20'
          : 'border-amber-500/40 shadow-amber-950/20',
        className,
      )}
    >
      {/* Top Banner: Schema Context & Meaningful Learning Index */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 dark:border-white/10 px-5 py-3.5 bg-neutral-50 dark:bg-slate-950/50">
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 border border-indigo-500/30">
            <Network className="h-4 w-4" />
          </span>
          <div>
            <span className="text-10 font-bold uppercase tracking-wider text-faint block">
              {t('s54.concept-schema.engine')}
            </span>
            <span className="text-xs font-bold text-neutral-900 dark:text-white">
              {domain.replace('_', ' ').toUpperCase()} • {schemaTitle}
            </span>
          </div>
        </div>

        {/* Cognitive Health & Active Concept Badge */}
        <div className="flex items-center gap-3">
          {highSeverityAnomalies > 0 ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-11 font-extrabold text-status-warning-text animate-pulse">
              <AlertTriangle className="h-3.5 w-3.5 text-status-warning-text" />
              {t(
                highSeverityAnomalies === 1
                  ? 's54.concept-schema.anomaly-one'
                  : 's54.concept-schema.anomaly-many',
                { n: highSeverityAnomalies },
              )}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-11 font-extrabold text-status-success-text">
              <CheckCircle2 className="h-3.5 w-3.5 text-status-success-text" />
              {t('s54.concept-schema.sound')}
            </span>
          )}

          {activeConceptLabel && (
            <div className="panel-inset flex items-center gap-1.5 px-3 py-1 text-xs font-mono font-bold text-indigo-700 dark:text-indigo-300">
              <Brain className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
              <span className="whitespace-nowrap">{activeConceptLabel}</span>
            </div>
          )}
        </div>
      </div>

      {/* Telemetry Metric Grid */}
      <div className="grid grid-cols-2 divide-x divide-white/5 border-b border-neutral-200/70 dark:border-white/5 sm:grid-cols-4 bg-neutral-50 dark:bg-slate-900/50 text-center text-xs">
        {/* Metric 1: Propositional Validity Score */}
        <div className="p-3">
          <span className="text-10 uppercase font-semibold text-faint block mb-0.5">
            {t('s54.concept-schema.pvs')}
          </span>
          <div className="flex items-center justify-center gap-1.5">
            <span
              className={cx(
                'font-mono text-base font-black',
                propositionalValidityScore >= 0.8
                  ? 'text-status-success-text'
                  : propositionalValidityScore >= 0.6
                    ? 'text-status-warning-text'
                    : 'text-danger-text',
              )}
            >
              {formatAppPercent(propositionalValidityScore)}
            </span>
            <span className="text-10 text-faint font-mono">
              {t('s54.concept-schema.props', { n: totalPropositions })}
            </span>
          </div>
          <span className="text-10 text-tertiary">Novak (1984) Precision</span>
        </div>

        {/* Metric 2: Cross-Link Synthesis Ratio */}
        <div className="p-3">
          <span className="text-10 uppercase font-semibold text-faint block mb-0.5">
            {t('s54.concept-schema.csd')}
          </span>
          <div className="flex items-center justify-center gap-1.5">
            <span className="font-mono text-base font-black text-status-info-text">
              {formatAppPercent(crossLinkSynthesisRatio)}
            </span>
            <span className="text-10 text-faint font-mono">{t('s54.concept-schema.lateral')}</span>
          </div>
          <span className="text-10 text-tertiary">{t('s54.concept-schema.leap')}</span>
        </div>

        {/* Metric 3: Meaningful Learning Index */}
        <div className="p-3">
          <span className="text-10 uppercase font-semibold text-faint block mb-0.5">
            {t('s54.concept-schema.mli')}
          </span>
          <div className="flex items-center justify-center gap-1.5">
            <span className="font-mono text-base font-black text-indigo-700 dark:text-indigo-300">
              {meaningfulLearningIndex}
            </span>
            <span className="text-10 text-faint font-mono">/ 100</span>
          </div>
          <div className="mt-1 flex h-1.5 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-slate-800">
            <div
              className="bg-indigo-500 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] duration-300"
              style={{ width: `${meaningfulLearningIndex}%` }}
            />
          </div>
        </div>

        {/* Metric 4: Dominant Assimilation Mode */}
        <div className="p-3">
          <span className="text-10 uppercase font-semibold text-faint block mb-0.5">
            {t('s54.concept-schema.dominant')}
          </span>
          <div className="flex items-center justify-center gap-1">
            <span className="font-mono text-xs font-bold text-neutral-900 dark:text-white">
              {formatRoleLabel(dominantAssimilationMode)}
            </span>
          </div>
          <span className="text-10 text-tertiary">
            {t('s54.concept-schema.depth', {
              depth: hierarchicalDepth,
              nodes: totalNodes,
            })}
          </span>
        </div>
      </div>

      {/* Integrative Reconciliation Footer Banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-2 bg-neutral-50/70 dark:bg-slate-950/70 text-xs">
        <div className="flex items-center gap-2 text-secondary">
          <Sparkles className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
          <span>
            {t('s54.concept-schema.assimilation')}{' '}
            <strong className="text-neutral-900 dark:text-white">
              {t('s54.concept-schema.assimilation-body')}
            </strong>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <GitBranch className="h-3.5 w-3.5 text-faint" />
          <span className="text-faint font-mono text-11">
            {t('s54.concept-schema.counts', {
              nodes: totalNodes,
              props: totalPropositions,
            })}
          </span>
        </div>
      </div>
    </MotionSurface>
  )
}
