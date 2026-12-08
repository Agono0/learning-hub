'use client'

/**
 * @file apps/web/src/ui/SkillsHUD.tsx
 * @description Real-time Agent Skills & Autonomous Engineering Execution HUD.
 *
 * Visualizes:
 * - Skill identity & category (Engineering, Pedagogy, Metacognition, Review, Architecture).
 * - Socratic clarity index & engineering rigor gauges.
 * - Multi-phase execution progress (Discovery -> Edge Cases -> Invariants -> Resolution).
 * - Active tool requirements & suggested next workflow handoff.
 */

import React from 'react'
import type { SkillDefinition, SkillExecutionResult } from '@learning-hub/core/skills'
import {
  Activity,
  ArrowRight,
  Brain,
  CheckCircle2,
  Code2,
  Cpu,
  Layers,
  ShieldCheck,
  Sparkles,
  Terminal,
  Wrench,
} from 'lucide-react'
import { Badge } from './Feedback'
import { ProgressBar } from './Progress'
import { useAppTranslator } from '@/lib/use-app-translator'
import './lane-catalogs/subsets/src-ui--s57-hud-keys'

export interface SkillsHUDProps {
  skill: SkillDefinition
  currentPhaseIndex?: number
  lastResult?: SkillExecutionResult | null
  onSelectNextSkill?: (skillId: string) => void
  className?: string
}

/**
 * The category words as keys the surface generator can see: it resolves a literal
 * map bound to a name containing `KEY` and cannot resolve `t(cat.label)`, which is
 * why these five painted as keys. The config keeps the tone and the icon, and the
 * category name from the skill itself is still the fallback for an unknown one.
 */
const CATEGORY_LABEL_KEYS: Record<string, string> = {
  engineering: 's57.skillshud.01',
  pedagogy: 's57.skillshud.02',
  metacognition: 's57.skillshud.03',
  review: 's57.skillshud.04',
  architecture: 's57.skillshud.05',
}

const CATEGORY_CONFIG: Record<
  string,
  {
    tone: 'violet' | 'accent' | 'neutral' | 'success' | 'warning' | 'danger'
    icon: React.ReactNode
  }
> = {
  engineering: {
    tone: 'accent',
    icon: <Terminal className="h-3 w-3" />,
  },
  pedagogy: { tone: 'success', icon: <Brain className="h-3 w-3" /> },
  metacognition: {
    tone: 'violet',
    icon: <Sparkles className="h-3 w-3" />,
  },
  review: { tone: 'warning', icon: <ShieldCheck className="h-3 w-3" /> },
  architecture: { tone: 'accent', icon: <Code2 className="h-3 w-3" /> },
}

export function SkillsHUD({
  skill,
  currentPhaseIndex = 0,
  lastResult,
  onSelectNextSkill,
  className = '',
}: SkillsHUDProps) {
  const { t } = useAppTranslator()
  const cat = CATEGORY_CONFIG[skill.meta.category] ?? {
    tone: 'neutral' as const,
    icon: <Cpu className="h-3 w-3" />,
  }

  const clarity = lastResult?.clarityIndex ?? 85
  const rigor = lastResult?.rigorScore ?? 90
  const phases = skill.phases

  return (
    <div
      className={`rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-900/5 dark:bg-white/5 p-4 sm:p-5 backdrop-blur-md space-y-4 ${className}`}
    >
      {/* Header bar: Identity, Author, Version */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 dark:border-white/10 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 border border-indigo-500/30">
            <Cpu className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                {skill.meta.title}
              </h3>
              <Badge tone={cat.tone}>
                <span className="flex items-center gap-1">
                  {cat.icon}
                  {t(CATEGORY_LABEL_KEYS[skill.meta.category] ?? skill.meta.category)}
                </span>
              </Badge>
            </div>
            <p className="text-11 text-tertiary">
              {t('s57.skillshud.06', { version: skill.meta.version, author: skill.meta.author })}
            </p>
          </div>
        </div>

        {/* Tags */}
        <div className="flex flex-wrap items-center gap-1.5">
          {skill.meta.tags.slice(0, 4).map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-neutral-900/5 dark:bg-white/5 px-2 py-0.5 text-10 font-mono text-tertiary border border-neutral-200/70 dark:border-white/5"
            >
              <bdi dir="auto">#{tag}</bdi>
            </span>
          ))}
        </div>
      </div>

      {/* Real-time Telemetry Gauges */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {/* Clarity Index */}
        <div className="rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-black/20 p-3 space-y-1">
          <span className="text-10 font-semibold uppercase text-tertiary flex items-center gap-1">
            <Sparkles className="h-3 w-3 text-status-warning-text" /> {t('s57.skillshud.07')}
          </span>
          <div className="text-xl font-bold font-mono text-status-warning-text">{clarity}%</div>
          <ProgressBar value={clarity / 100} label={t('s57.skillshud.08')} />
          <p className="text-9 text-tertiary">{t('s57.skillshud.09')}</p>
        </div>

        {/* Rigor Score */}
        <div className="rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-black/20 p-3 space-y-1">
          <span className="text-10 font-semibold uppercase text-tertiary flex items-center gap-1">
            <ShieldCheck className="h-3 w-3 text-status-success-text" /> {t('s57.skillshud.10')}
          </span>
          <div className="text-xl font-bold font-mono text-status-success-text">{rigor}%</div>
          <ProgressBar value={rigor / 100} label={t('s57.skillshud.11')} />
          <p className="text-9 text-tertiary">{t('s57.skillshud.12')}</p>
        </div>

        {/* Phases Completed */}
        <div className="rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-black/20 p-3 space-y-1">
          <span className="text-10 font-semibold uppercase text-tertiary flex items-center gap-1">
            <Layers className="h-3 w-3 text-indigo-600 dark:text-indigo-400" />{' '}
            {t('s57.skillshud.13')}
          </span>
          <div className="text-xl font-bold font-mono text-neutral-900 dark:text-white">
            {phases.length > 0
              ? `${currentPhaseIndex + 1}/${phases.length}`
              : t('s57.skillshud.15')}
          </div>
          <ProgressBar
            value={phases.length > 0 ? (currentPhaseIndex + 1) / phases.length : 1}
            label={t('s57.skillshud.14')}
          />
          <p className="text-9 text-tertiary">
            {phases[currentPhaseIndex]?.name ?? t('s57.skillshud.16')}
          </p>
        </div>

        {/* Required Tools */}
        <div className="rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-black/20 p-3 space-y-1">
          <span className="text-10 font-semibold uppercase text-tertiary flex items-center gap-1">
            <Wrench className="h-3 w-3 text-status-info-text" /> {t('s57.skillshud.17')}
          </span>
          <div className="text-xl font-bold font-mono text-status-info-text">
            {skill.meta.requiredTools.length > 0
              ? skill.meta.requiredTools.length
              : t('s57.skillshud.18')}
          </div>
          <div className="flex flex-wrap gap-1 pt-0.5">
            {skill.meta.requiredTools.length > 0 ? (
              skill.meta.requiredTools.map((t) => (
                <span
                  key={t}
                  className="rounded bg-sky-500/10 px-1.5 py-0.5 text-9 font-mono text-status-info-text"
                >
                  {t}
                </span>
              ))
            ) : (
              <span className="text-10 text-tertiary">{t('s57.skillshud.19')}</span>
            )}
          </div>
        </div>
      </div>

      {/* Phase Progression Stepper */}
      {phases.length > 0 && (
        <div className="space-y-1.5 pt-1">
          <span className="text-10 font-semibold uppercase text-tertiary">
            {t('s57.skillshud.20')}
          </span>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {phases.map((p, idx) => {
              const isPast = idx < currentPhaseIndex
              const isCurrent = idx === currentPhaseIndex
              return (
                <div
                  key={p.id}
                  className={`rounded-lg border p-2 text-xs transition ${
                    isCurrent
                      ? 'border-indigo-500/50 bg-indigo-500/10 text-neutral-900 dark:text-white'
                      : isPast
                        ? 'border-emerald-500/30 bg-emerald-500/5 text-neutral-700 dark:text-neutral-300'
                        : 'border-neutral-200/70 dark:border-white/5 bg-neutral-50 dark:bg-black/10 text-tertiary'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-semibold text-11">
                    {isPast ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-status-success-text shrink-0" />
                    ) : (
                      <Activity
                        className={`h-3.5 w-3.5 ${isCurrent ? 'text-indigo-600 dark:text-indigo-400' : 'text-neutral-500 dark:text-neutral-600'} shrink-0`}
                      />
                    )}
                    <span className="break-words">{p.name}</span>
                  </div>
                  <p className="mt-1 text-9 text-tertiary line-clamp-2">{p.description}</p>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Suggested Next Skill Handoff */}
      {lastResult?.suggestedNextSkill && (
        <div className="flex items-center justify-between rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3 py-2 text-xs text-indigo-700 dark:text-indigo-300">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <span>
              {t('s57.skillshud.21')}
              <strong>
                <bdi dir="ltr">/{lastResult.suggestedNextSkill}</bdi>
              </strong>
            </span>
          </div>
          {onSelectNextSkill && (
            <button
              type="button"
              onClick={() => onSelectNextSkill(lastResult.suggestedNextSkill!)}
              className="flex min-h-11 min-w-11 items-center justify-center gap-1 text-11 font-semibold hover:text-neutral-900 dark:hover:text-white"
            >
              {t('s57.skillshud.22')} <ArrowRight className="h-3 w-3 rtl:-scale-x-100" />
            </button>
          )}
        </div>
      )}
    </div>
  )
}
