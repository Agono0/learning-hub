'use client'

/**
 * @file apps/web/src/ui/CognitiveFlexibilityHUD.tsx
 * @description Telemetry HUD for Cognitive Flexibility & Multi-Perspective Shifting.
 *
 * Visualizes:
 * - Rand J. Spiro (1988) Landscape Criss-Crossing Coverage Density
 * - Shannon Entropy Perspective Dispersion Index (PDI)
 * - Edward de Bono (1985) Six Thinking Hats Coverage
 * - Feltovich, Spiro & Coulson (1989) Reductive Trap Immunity
 */

import React from 'react'
import {
  AlertTriangle,
  Brain,
  Compass,
  Cpu,
  Eye,
  Flame,
  Globe,
  HelpCircle,
  Layers,
  Lightbulb,
  Scale,
  ShieldAlert,
  Sparkles,
} from 'lucide-react'
import {
  CognitiveFlexibilityEvaluation,
  PerspectiveLens,
  ThinkingHatType,
} from '@learning-hub/core/flexibility/cognitive-flexibility-engine'
import { useAppTranslator } from '@/lib/use-app-translator'
import { Badge } from './Feedback'
import { ProgressBar } from './Progress'
import { MotionSurface } from '@/motion'
import './lane-catalogs/subsets/src-ui--s4-ar-studios'
import './lane-catalogs/subsets/src-ui--s54-hud-keys'

export interface CognitiveFlexibilityHUDProps {
  evaluation: CognitiveFlexibilityEvaluation
  activeHat: ThinkingHatType
  activeLens: PerspectiveLens
  onSelectHat?: (hat: ThinkingHatType) => void
  onSelectLens?: (lens: PerspectiveLens) => void
}

/**
 * The hat and lens words as keys the surface generator can see: it resolves a
 * literal map bound to a name containing `KEY`, and it cannot resolve
 * `t(config.label)`. The config objects keep the icon and the colours.
 */
const HAT_LABEL_KEYS: Record<ThinkingHatType, string> = {
  white_hat: 's54.flexibility.hat-white',
  red_hat: 's54.flexibility.hat-red',
  black_hat: 's54.flexibility.hat-black',
  yellow_hat: 's54.flexibility.hat-yellow',
  green_hat: 's54.flexibility.hat-green',
  blue_hat: 's54.flexibility.hat-blue',
}

const LENS_LABEL_KEYS: Record<PerspectiveLens, string> = {
  mechanistic_technical: 's54.flexibility.lens-mechanistic',
  socio_economic: 's54.flexibility.lens-socio-economic',
  ecological_systemic: 's54.flexibility.lens-ecological',
  teleological_ethical: 's54.flexibility.lens-ethical',
}

const LENS_DESC_KEYS: Record<PerspectiveLens, string> = {
  mechanistic_technical: 's54.flexibility.lens-mechanistic-desc',
  socio_economic: 's54.flexibility.lens-socio-economic-desc',
  ecological_systemic: 's54.flexibility.lens-ecological-desc',
  teleological_ethical: 's54.flexibility.lens-ethical-desc',
}

const HAT_CONFIG: Record<
  ThinkingHatType,
  { icon: React.ElementType; color: string; bg: string; border: string }
> = {
  white_hat: {
    icon: HelpCircle,
    color: 'text-neutral-900 dark:text-slate-100',
    bg: 'bg-neutral-200/50 dark:bg-slate-700/50',
    border: 'border-slate-500/40',
  },
  red_hat: {
    icon: Flame,
    color: 'text-danger-text',
    bg: 'bg-rose-50 dark:bg-rose-950/40',
    border: 'border-rose-500/40',
  },
  black_hat: {
    icon: ShieldAlert,
    color: 'text-status-warning-text',
    bg: 'bg-amber-50 dark:bg-amber-950/40',
    border: 'border-amber-500/40',
  },
  yellow_hat: {
    icon: Sparkles,
    color: 'text-yellow-700 dark:text-yellow-400',
    bg: 'bg-yellow-50 dark:bg-yellow-950/40',
    border: 'border-yellow-500/40',
  },
  green_hat: {
    icon: Lightbulb,
    color: 'text-status-success-text',
    bg: 'bg-emerald-50 dark:bg-emerald-950/40',
    border: 'border-emerald-500/40',
  },
  blue_hat: {
    icon: Compass,
    color: 'text-status-info-text',
    bg: 'bg-sky-50 dark:bg-sky-950/40',
    border: 'border-sky-500/40',
  },
}

const LENS_CONFIG: Record<PerspectiveLens, { icon: React.ElementType }> = {
  mechanistic_technical: {
    icon: Cpu,
  },
  socio_economic: {
    icon: Scale,
  },
  ecological_systemic: {
    icon: Globe,
  },
  teleological_ethical: {
    icon: Eye,
  },
}

export function CognitiveFlexibilityHUD({
  evaluation,
  activeHat,
  activeLens,
  onSelectHat,
  onSelectLens,
}: CognitiveFlexibilityHUDProps) {
  const { t } = useAppTranslator()
  const pdiPercentage = Math.round(evaluation.perspectiveDispersionIndex * 100)
  const crissCrossPercentage = Math.round(evaluation.crissCrossDensity * 100)

  return (
    <MotionSurface
      id="hud.cognitive-flexibility"
      className="flex flex-col gap-4 rounded-xl border border-neutral-200 dark:border-slate-800 bg-neutral-50 dark:bg-slate-900/80 p-5 shadow-lg backdrop-blur-md"
    >
      {/* Top Telemetry Metric Ribbons */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {/* Metric 1: Perspective Dispersion Index (Shannon Entropy) */}
        <div className="flex flex-col gap-1.5 rounded-lg border border-neutral-200 dark:border-slate-800/80 bg-(--glass-bg) dark:bg-slate-950/50 p-3">
          <div className="flex items-center justify-between text-xs font-semibold text-faint">
            <span className="flex items-center gap-1.5">
              <Brain className="h-3.5 w-3.5 text-status-info-text" />
              {t('s4h.cognitiveflexibilityhud.01')}
            </span>
            <span className="font-mono text-status-info-text">{pdiPercentage}%</span>
          </div>
          <ProgressBar value={evaluation.perspectiveDispersionIndex} />
          <span className="text-10 text-tertiary">
            H(P) = {evaluation.perspectiveDispersionIndex.toFixed(2)} / 1.00
          </span>
        </div>

        {/* Metric 2: Landscape Criss-Cross Density */}
        <div className="flex flex-col gap-1.5 rounded-lg border border-neutral-200 dark:border-slate-800/80 bg-(--glass-bg) dark:bg-slate-950/50 p-3">
          <div className="flex items-center justify-between text-xs font-semibold text-faint">
            <span className="flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-indigo-700 dark:text-indigo-400" />
              {t('s4h.cognitiveflexibilityhud.02')}
            </span>
            <span className="font-mono text-indigo-800 dark:text-indigo-300">
              {crissCrossPercentage}%
            </span>
          </div>
          <ProgressBar value={evaluation.crissCrossDensity} />
          <span className="text-10 text-tertiary">{t('s4h.cognitiveflexibilityhud.03')}</span>
        </div>

        {/* Metric 3: Reductive Bias Immunity */}
        <div className="flex flex-col gap-1.5 rounded-lg border border-neutral-200 dark:border-slate-800/80 bg-(--glass-bg) dark:bg-slate-950/50 p-3">
          <div className="flex items-center justify-between text-xs font-semibold text-faint">
            <span className="flex items-center gap-1.5">
              <ShieldAlert className="h-3.5 w-3.5 text-status-warning-text" />
              {t('s4h.cognitiveflexibilityhud.04')}
            </span>
            <span className="font-mono text-status-warning-text">
              {evaluation.reductiveBiasMastery}%
            </span>
          </div>
          <ProgressBar value={evaluation.reductiveBiasMastery / 100} />
          <span className="text-10 text-tertiary">{t('s4h.cognitiveflexibilityhud.05')}</span>
        </div>

        {/* Metric 4: Composite Flexibility Score */}
        <div className="flex flex-col gap-1.5 rounded-lg border border-neutral-200 dark:border-slate-800/80 bg-(--glass-bg) dark:bg-slate-950/50 p-3">
          <div className="flex items-center justify-between text-xs font-semibold text-faint">
            <span className="flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-status-success-text" />
              {t('s4h.cognitiveflexibilityhud.06')}
            </span>
            <span className="font-mono text-status-success-text">
              {evaluation.cognitiveFlexibilityScore}/100
            </span>
          </div>
          <ProgressBar value={evaluation.cognitiveFlexibilityScore / 100} />
          <span className="text-10 text-tertiary">
            {t('s54.flexibility.coverage', {
              hats: evaluation.hatCoverageCount,
              lenses: evaluation.lensCoverageCount,
            })}
          </span>
        </div>
      </div>

      {/* Cognitive Rigidity Alert Banner */}
      {evaluation.cognitiveRigidityWarning && (
        <div className="flex items-start gap-3 rounded-lg border border-rose-500/30 bg-rose-50 dark:bg-rose-950/30 p-3 text-xs leading-relaxed text-rose-800 dark:text-rose-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger-text" />
          <div>
            <span className="font-bold uppercase tracking-wider text-danger-text">
              {t('s4h.cognitiveflexibilityhud.07')}
            </span>{' '}
            {t('s54.flexibility.rigidity-body')}
          </div>
        </div>
      )}

      {/* Six Thinking Hats Parallel Selector */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-secondary">
            {t('s4h.cognitiveflexibilityhud.08')}
          </span>
          <Badge tone="neutral" className="text-10">
            {t('s4h.cognitiveflexibilityhud.09')}
          </Badge>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-6">
          {(Object.keys(HAT_CONFIG) as ThinkingHatType[]).map((hat) => {
            const config = HAT_CONFIG[hat]
            const isSelected = activeHat === hat
            const Icon = config.icon

            return (
              <button
                key={hat}
                type="button"
                onClick={() => onSelectHat?.(hat)}
                className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-start transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${
                  isSelected
                    ? `${config.bg} ${config.border} ring-2 ring-sky-400/50 shadow-md`
                    : 'border-neutral-200 dark:border-slate-800 bg-white dark:bg-slate-950/40 hover:border-neutral-300 dark:hover:border-slate-700'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${config.color}`} />
                <span
                  className={`text-xs font-medium truncate ${isSelected ? config.color : 'text-secondary'}`}
                >
                  {t(HAT_LABEL_KEYS[hat]).split(':')[0]}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Four Systemic Perspective Lenses Selector */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-secondary">
            {t('s4h.cognitiveflexibilityhud.10')}
          </span>
          <Badge tone="neutral" className="text-10">
            {t('s4h.cognitiveflexibilityhud.11')}
          </Badge>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {(Object.keys(LENS_CONFIG) as PerspectiveLens[]).map((lens) => {
            const config = LENS_CONFIG[lens]
            const isSelected = activeLens === lens
            const Icon = config.icon

            return (
              <button
                key={lens}
                type="button"
                onClick={() => onSelectLens?.(lens)}
                className={`flex flex-col gap-1 rounded-lg border p-2.5 text-start transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] ${
                  isSelected
                    ? 'border-sky-500/50 bg-sky-50 dark:bg-sky-950/30 ring-1 ring-sky-400/40 shadow'
                    : 'border-neutral-200 dark:border-slate-800 bg-white dark:bg-slate-950/30 hover:border-neutral-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <Icon
                    className={`h-3.5 w-3.5 ${isSelected ? 'text-status-info-text' : 'text-faint'}`}
                  />
                  <span
                    className={`text-xs font-bold ${isSelected ? 'text-status-info-text' : 'text-neutral-900 dark:text-slate-200'}`}
                  >
                    {t(LENS_LABEL_KEYS[lens])}
                  </span>
                </div>
                <span className="text-10 leading-tight text-faint truncate">
                  {t(LENS_DESC_KEYS[lens])}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </MotionSurface>
  )
}
