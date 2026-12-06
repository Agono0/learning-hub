'use client'

/**
 * Learning HUB — Peer Instruction & ConcepTest HUD
 *
 * Real-time cognitive telemetry tracking:
 * - Eric Mazur (1997, 2001) Peer Instruction & Mazur Decision Window
 * - Richard Hake (1998) Normalized Learning Gain (<g>)
 * - Michelle Smith et al. (Science 2009) Isomorphic Transfer Verification
 * - Mazur Polarization Index (PI) & Distractor Entropy
 * - Peer Discussion Convergence Ratio (DCR)
 */

import { formatAppPercent } from '@/lib/format'
import React from 'react'
import type { PIMetrics } from '@learning-hub/core/peer-instruction'
import { useAppTranslator } from '@/lib/use-app-translator'
import { Badge } from './Feedback'
import { Panel } from './Panel'
import { ProgressBar } from './Progress'
import {
  Award,
  GraduationCap,
  HelpCircle,
  MessageSquare,
  Sparkles,
  Target,
  TrendingUp,
  Users,
} from 'lucide-react'
import './lane-catalogs/subsets/src-ui--s57-hud-keys'

export interface PeerInstructionHUDProps {
  metrics: PIMetrics
  activeSuiteTitle?: string
  className?: string
}

export function PeerInstructionHUD({
  metrics,
  activeSuiteTitle,
  className = '',
}: PeerInstructionHUDProps) {
  const { t } = useAppTranslator()
  const engagementMeta: Record<
    PIMetrics['engagementBand'],
    {
      label: string
      tone: 'neutral' | 'warning' | 'accent' | 'success'
      desc: string
    }
  > = {
    'Exceptional Interactive Engagement': {
      label: 's57.peerinstructionhud.01',
      tone: 'success',
      desc: 's57.peerinstructionhud.02',
    },
    'Robust Conceptual Gain': {
      label: 's57.peerinstructionhud.03',
      tone: 'accent',
      desc: 's57.peerinstructionhud.04',
    },
    'Moderate Discussion Convergence': {
      label: 's57.peerinstructionhud.05',
      tone: 'neutral',
      desc: 's57.peerinstructionhud.06',
    },
    'Transmissionist Baseline': {
      label: 's57.peerinstructionhud.07',
      tone: 'warning',
      desc: 's57.peerinstructionhud.08',
    },
  }

  const windowMeta: Record<
    PIMetrics['mazurWindowRecommendedAction'],
    { label: string; tone: 'warning' | 'accent' | 'success' }
  > = {
    re_explain: {
      label: 's57.peerinstructionhud.09',
      tone: 'warning',
    },
    peer_discussion: {
      label: 's57.peerinstructionhud.10',
      tone: 'accent',
    },
    proceed: {
      label: 's57.peerinstructionhud.11',
      tone: 'success',
    },
  }

  const currentEngagement = engagementMeta[metrics.engagementBand]
  const currentWindow = windowMeta[metrics.mazurWindowRecommendedAction]

  return (
    <Panel
      className={`p-4 rounded-xl border border-neutral-200 dark:border-(--hub-border) bg-white dark:bg-(--hub-panel) space-y-4 ${className}`}
    >
      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 dark:border-(--hub-border) pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-sky-500/10 text-status-info-text dark:text-status-info-text">
            <Users className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-semibold uppercase tracking-wider text-secondary">
                {t('s57.peerinstructionhud.12')}
              </span>
              <span className="text-10 px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-(--hub-panel-2) text-secondary font-mono">
                {t('s57.peerinstructionhud.13')}
              </span>
            </div>
            <h3 className="text-sm font-bold text-strong">
              {activeSuiteTitle || t('s57.peerinstructionhud.14')}
            </h3>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={currentWindow.tone} className="text-xs font-medium">
            <MessageSquare className="w-3.5 h-3.5 me-1" />
            {t(currentWindow.label)}
          </Badge>
          <Badge tone={currentEngagement.tone} className="text-xs font-medium">
            <Award className="w-3.5 h-3.5 me-1" />
            {t(currentEngagement.label)}
          </Badge>
        </div>
      </div>

      {/* 4-Metric Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {/* Hake Normalized Learning Gain <g> */}
        <div className="panel-inset p-3 space-y-1">
          <div className="flex items-center justify-between text-xs text-secondary">
            <span>{t('s57.peerinstructionhud.15')}</span>
            <TrendingUp className="w-3.5 h-3.5 text-status-success-text" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-bold font-mono text-strong">
              {metrics.hakeNormalizedGain.toFixed(2)}
            </span>
            <span className="text-11 text-secondary">{t('s57.peerinstructionhud.16')}</span>
          </div>
          <p dir="ltr" className="text-start text-10 text-tertiary line-clamp-2">
            (post - pre) / (100 - pre)
          </p>
        </div>

        {/* Mazur Polarization Index (PI) */}
        <div className="panel-inset p-3 space-y-1">
          <div className="flex items-center justify-between text-xs text-secondary">
            <span>{t('s57.peerinstructionhud.17')}</span>
            <HelpCircle className="w-3.5 h-3.5 text-ac-text" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-bold font-mono text-ac-text dark:text-indigo-400">
              {`${formatAppPercent(metrics.mazurPolarizationIndex)}`}
            </span>
            <span className="text-11 text-secondary">{t('s57.peerinstructionhud.18')}</span>
          </div>
          <p className="text-10 text-tertiary line-clamp-2">{t('s57.peerinstructionhud.19')}</p>
        </div>

        {/* Peer Discussion Convergence (DCR) */}
        <div className="panel-inset p-3 space-y-1">
          <div className="flex items-center justify-between text-xs text-secondary">
            <span>{t('s57.peerinstructionhud.20')}</span>
            <Users className="w-3.5 h-3.5 text-status-warning-text" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-bold font-mono text-strong">
              {`${formatAppPercent(metrics.peerDiscussionConvergence)}`}
            </span>
            <span className="text-11 text-secondary">{t('s57.peerinstructionhud.21')}</span>
          </div>
          <p className="text-10 text-tertiary line-clamp-2">{t('s57.peerinstructionhud.22')}</p>
        </div>

        {/* Isomorphic Transfer Score (Q2) */}
        <div className="panel-inset p-3 space-y-1">
          <div className="flex items-center justify-between text-xs text-secondary">
            <span>{t('s57.peerinstructionhud.23')}</span>
            <Target className="w-3.5 h-3.5 text-status-info-text" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-bold font-mono text-status-info-text dark:text-status-info-text">
              {`${metrics.isomorphicTransferScore}%`}
            </span>
            <span className="text-11 text-secondary">{t('s57.peerinstructionhud.24')}</span>
          </div>
          <p className="text-10 text-tertiary line-clamp-2">{t('s57.peerinstructionhud.25')}</p>
        </div>
      </div>

      {/* Progress & Hake Gain Bar */}
      <div className="space-y-2 pt-1 border-t border-neutral-200 dark:border-(--hub-border)">
        <div className="flex items-center justify-between text-xs">
          <span className="text-secondary font-medium flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-status-warning-text" />
            {t('s57.peerinstructionhud.26')}
          </span>
          <div className="flex items-center gap-2">
            <span className="font-mono font-semibold text-strong">
              ⟨g⟩ = {metrics.hakeNormalizedGain.toFixed(2)}
            </span>
            <span className="text-11 text-tertiary">
              {metrics.smithLearningVerification
                ? t('s57.peerinstructionhud.27')
                : t('s57.peerinstructionhud.28')}
            </span>
          </div>
        </div>
        <ProgressBar value={Math.max(0, Math.min(1.0, metrics.hakeNormalizedGain))} />
      </div>

      {/* Diagnostic & Pedagogical Advice banner */}
      <div className="panel-inset p-3 text-xs space-y-1">
        <div className="flex items-center gap-1.5 font-semibold text-strong">
          <GraduationCap className="w-3.5 h-3.5 text-status-info-text" />
          <span>{t('s57.peerinstructionhud.29')}</span>
        </div>
        <p className="text-secondary leading-relaxed">{metrics.qualitativeSummary}</p>
        <p className="text-tertiary text-11">
          <strong className="text-secondary">{t('s57.peerinstructionhud.30')}</strong>
          {metrics.pedagogicalAdvice}
        </p>
      </div>
    </Panel>
  )
}
