/**
 * Learning HUB — Claim-Evidence-Reasoning (CER) & Epistemic Argumentation HUD
 *
 * Real-time cognitive telemetry tracking:
 * - Katherine L. McNeill & Joseph Krajcik (2012) CER Framework
 * - Jonathan Osborne, Sibel Erduran, & Shirley Simon (2004) TAP 5-Level Rubric
 * - Deanna Kuhn (1991, 2010) Epistemic Argumentation & Rebuttal Skills
 * - Evidence Quality Index (EQI) & Reasoning Depth Index (RDI)
 * - Composite Epistemic Rigor Score (ERS ∈ [0, 100])
 */

import React from 'react'
import type { CEREvaluation } from '@learning-hub/core/argumentation'
import { useAppTranslator } from '@/lib/use-app-translator'
import { Badge } from './Feedback'
import { Panel } from './Panel'
import { ProgressBar } from './Progress'
import { CheckCircle2, FileCheck, Flame, Scale, ShieldAlert, Sparkles, Target } from 'lucide-react'
import { MotionSurface } from '@/motion'
import './lane-catalogs/subsets/src-ui--s54-hud-keys'

export interface ArgumentationHUDProps {
  evaluation: CEREvaluation
  activeDebateTitle?: string
  className?: string
}

export function ArgumentationHUD({
  evaluation,
  activeDebateTitle,
  className = '',
}: ArgumentationHUDProps) {
  const { t } = useAppTranslator()
  const bandMeta: Record<
    CEREvaluation['masteryBand'],
    {
      label: string
      tone: 'neutral' | 'warning' | 'accent' | 'success'
      desc: string
    }
  > = {
    dialectic_mastery: {
      label: t('s54.argumentation.band-dialectic-label', { level: evaluation.tapLevel }),
      tone: 'success',
      desc: 'Extended argument with triangulated genuine evidence, mechanistic warrants, and proactive rebuttal of counter-theories (Osborne et al. 2004).',
    },
    mechanistically_reasoned: {
      label: t('s54.argumentation.band-mechanistic-label', { level: evaluation.tapLevel }),
      tone: 'accent',
      desc: 'Coordinates empirical data with explicit scientific domain axioms and causal chains.',
    },
    empirically_grounded: {
      label: t('s54.argumentation.band-empirical-label', { level: evaluation.tapLevel }),
      tone: 'warning',
      desc: 'Claims supported by data but lacking explicit warrants or dialectic rebuttals.',
    },
    naive_assertion: {
      label: t('s54.argumentation.band-naive-label', { level: evaluation.tapLevel }),
      tone: 'neutral',
      desc: 'Unsubstantiated claims or reliance on pseudo-evidence; elevate through empirical grounding.',
    },
  }

  const currentBand = bandMeta[evaluation.masteryBand]

  return (
    <Panel className={`space-y-4 ${className}`}>
      <MotionSurface id="hud.argumentation" className="space-y-4">
        {/* Header Banner */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-neutral-200 dark:border-(--hub-border) pb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-(--hub-primary-soft,rgba(59,130,246,0.1)) text-(--hub-primary,#2563eb)">
              <Scale className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-strong">{t('s54.argumentation.title')}</h3>
              {activeDebateTitle && (
                <p className="text-xs text-secondary truncate max-w-md">
                  {t('s54.argumentation.debate', { title: activeDebateTitle })}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Badge tone={currentBand.tone}>{currentBand.label}</Badge>
            <Badge tone="accent">
              {t('s54.argumentation.tap-level', { level: evaluation.tapLevel })}
            </Badge>
          </div>
        </div>

        {/* Primary Metrics Grid */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {/* 1. Epistemic Rigor Score (ERS) */}
          <div className="rounded-lg border border-neutral-200 dark:border-(--hub-border) bg-white dark:bg-(--hub-panel) p-3 space-y-2">
            <div className="flex items-center justify-between text-xs text-secondary">
              <span className="font-medium flex items-center gap-1">
                <Sparkles className="h-3.5 w-3.5 text-(--hub-primary,#2563eb)" />
                {t('s54.argumentation.ers')}
              </span>
              <span className="font-semibold text-strong">{evaluation.ers}/100</span>
            </div>
            <ProgressBar percent={evaluation.ers} className="h-2" />
            <p className="text-11 text-secondary leading-tight">
              {t('s54.argumentation.ers-desc')}
            </p>
          </div>

          {/* 2. CER Completeness Score (CCS) */}
          <div className="rounded-lg border border-neutral-200 dark:border-(--hub-border) bg-white dark:bg-(--hub-panel) p-3 space-y-2">
            <div className="flex items-center justify-between text-xs text-secondary">
              <span className="font-medium flex items-center gap-1">
                <FileCheck className="h-3.5 w-3.5 text-(--hub-accent,#8b5cf6)" />
                {t('s54.argumentation.ccs')}
              </span>
              <span className="font-semibold text-strong">{evaluation.ccs}/100</span>
            </div>
            <ProgressBar percent={evaluation.ccs} className="h-2" />
            <p className="text-11 text-secondary leading-tight">
              {t('s54.argumentation.ccs-desc')}
            </p>
          </div>

          {/* 3. Evidence Quality Index (EQI) */}
          <div className="rounded-lg border border-neutral-200 dark:border-(--hub-border) bg-white dark:bg-(--hub-panel) p-3 space-y-2">
            <div className="flex items-center justify-between text-xs text-secondary">
              <span className="font-medium flex items-center gap-1">
                <Target className="h-3.5 w-3.5 text-(--hub-success,#10b981)" />
                {t('s54.argumentation.eqi')}
              </span>
              <span className="font-semibold text-strong">{evaluation.eqi}/100</span>
            </div>
            <ProgressBar
              percent={evaluation.eqi}
              className={`h-2 ${evaluation.eqi < 50 ? 'accent-rose-500' : ''}`}
            />
            <p className="text-11 text-secondary leading-tight">
              {t('s54.argumentation.eqi-desc')}
            </p>
          </div>

          {/* 4. Reasoning Depth Index (RDI) */}
          <div className="rounded-lg border border-neutral-200 dark:border-(--hub-border) bg-white dark:bg-(--hub-panel) p-3 space-y-2">
            <div className="flex items-center justify-between text-xs text-secondary">
              <span className="font-medium flex items-center gap-1">
                <Flame className="h-3.5 w-3.5 text-(--hub-warning,#f59e0b)" />
                {t('s54.argumentation.rdi')}
              </span>
              <span className="font-semibold text-strong">{evaluation.rdi}/100</span>
            </div>
            <ProgressBar percent={evaluation.rdi} className="h-2" />
            <p className="text-11 text-secondary leading-tight">
              {t('s54.argumentation.rdi-desc')}
            </p>
          </div>

          {/* 5. Evidence Side Fit (DIA-903) */}
          <div className="rounded-lg border border-neutral-200 dark:border-(--hub-border) bg-white dark:bg-(--hub-panel) p-3 space-y-2">
            <div className="flex items-center justify-between text-xs text-secondary">
              <span className="font-medium flex items-center gap-1">
                <Scale className="h-3.5 w-3.5 text-(--hub-primary,#2563eb)" />
                {t('s54.argumentation.side-fit')}
              </span>
              <span className="font-semibold text-strong">{evaluation.evidenceSideFit}%</span>
            </div>
            <ProgressBar
              percent={evaluation.evidenceSideFit}
              className={`h-2 ${evaluation.evidenceSideFit < 50 ? 'accent-rose-500' : ''}`}
            />
            <p className="text-11 text-secondary leading-tight">
              {t('s54.argumentation.side-fit-desc')}
            </p>
          </div>
        </div>

        {/* Toulmin Argument Pattern (TAP) Level Stepper */}
        <div className="rounded-lg border border-neutral-200 dark:border-(--hub-border) bg-white dark:bg-(--hub-panel) p-3">
          <div className="text-11 font-medium text-secondary mb-2 flex items-center justify-between">
            <span>{t('s54.argumentation.tap-hierarchy')}</span>
            <span className="text-strong font-semibold">
              {t('s54.argumentation.level-achieved', { level: evaluation.tapLevel })}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 text-center">
            {[1, 2, 3, 4, 5].map((lvl) => {
              const isPassed = evaluation.tapLevel >= lvl
              return (
                <div
                  key={`tap-${lvl}`}
                  className={`rounded px-1.5 py-1 text-11 ${lvl === 5 ? 'col-span-2 sm:col-span-1' : ''} transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${
                    isPassed
                      ? 'bg-(--ac-strong) text-white font-medium shadow-xs'
                      : 'bg-neutral-100 dark:bg-neutral-800 text-secondary'
                  }`}
                >
                  L{lvl}:{' '}
                  {lvl === 1
                    ? t('s54.argumentation.step-claim')
                    : lvl === 2
                      ? t('s54.argumentation.step-data')
                      : lvl === 3
                        ? t('s54.argumentation.step-weak-rebut')
                        : lvl === 4
                          ? t('s54.argumentation.step-firm-rebut')
                          : t('s54.argumentation.step-dialectic')}
                </div>
              )
            })}
          </div>
        </div>

        {/* Epistemic Strengths & Vulnerabilities */}
        {(evaluation.epistemicStrengths.length > 0 || evaluation.vulnerabilities.length > 0) && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
            {evaluation.epistemicStrengths.length > 0 && (
              <div className="rounded-lg border border-emerald-200 dark:border-emerald-800/40 bg-emerald-50/40 dark:bg-emerald-950/20 p-3 space-y-1">
                <div className="font-medium text-status-success-text dark:text-status-success-text flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {t('s54.argumentation.strengths')}
                </div>
                <ul className="list-disc ps-4 space-y-0.5 text-secondary">
                  {evaluation.epistemicStrengths.map((str, idx) => (
                    <li key={`str-${idx}`}>{str}</li>
                  ))}
                </ul>
              </div>
            )}

            {evaluation.vulnerabilities.length > 0 && (
              <div className="rounded-lg border border-amber-200 dark:border-amber-800/40 bg-amber-50/40 dark:bg-amber-950/20 p-3 space-y-1">
                <div className="font-medium text-status-warning-text dark:text-status-warning-text flex items-center gap-1.5">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  {t('s54.argumentation.vulnerabilities')}
                </div>
                <ul className="list-disc ps-4 space-y-0.5 text-secondary">
                  {evaluation.vulnerabilities.map((vuln, idx) => (
                    <li key={`vuln-${idx}`}>{vuln}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </MotionSurface>
    </Panel>
  )
}
