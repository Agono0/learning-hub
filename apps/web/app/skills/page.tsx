'use client'

/**
 * @file apps/web/app/skills/page.tsx
 * @description Matt Pocock Agent Skills & Autonomous Engineering Studio.
 *
 * Implements:
 * - Structured Idea-to-Ship Autonomous Agent Flow:
 *   1. /grill-me — Relentless Socratic interview resolving design trees.
 *   2. /to-spec — Formal specifications with architectural invariants.
 *   3. /to-tickets — Atomic ticket decomposition with TDD recipes.
 *   4. /code-review — Real-time AGENTS.md rule auditor.
 *   5. /handoff — Multi-agent state compaction and seamless handoff.
 * - Deliberate Practice (Ericsson 1993) micro-drill generation into FSRS decks.
 * - Meaningful Learning (Ausubel 1968) propositional concept refactoring.
 */

import React from 'react'
import { Flame, ShieldCheck, Sparkles, Terminal } from 'lucide-react'
import { PageHeader } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useGsapReveal } from '@/lib/useGsapReveal'
import { SkillsStudio } from '@/components/SkillsStudio'
import { MotionSurface } from '@/motion'

export default function SkillsStudioPage() {
  const { t } = useAppTranslator()
  // GSAP reveal (per-page motion mandate): the foundations columns rise in on
  // scroll — motionOK-gated; SSR/tests keep the static content.
  const foundationsRef = useGsapReveal<HTMLDivElement>({ y: 12 })
  return (
    <MotionSurface id="skills.page" as="div" className="space-y-5">
      {/* Page Header */}
      <PageHeader
        title={t('s4.page.skills.title')}
        subtitle={t('s4.page.skills.subtitle')}
        actions={
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-bold text-indigo-300">
              <Terminal className="h-3.5 w-3.5 text-indigo-400" />
              <span>{t('s4.el.skills.badge.pocock')}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-bold text-status-success-text">
              <ShieldCheck className="h-3.5 w-3.5 text-status-success-text" />
              <span>{t('s4.el.skills.badge.linter')}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-bold text-status-warning-text">
              <Flame className="h-3.5 w-3.5 text-status-warning-text" />
              <span>{t('s4.el.skills.badge.ericsson')}</span>
            </span>
          </div>
        }
      />

      {/* Main Interactive Studio Workbench */}
      <SkillsStudio />

      {/* Autonomous Engineering Foundations Card */}
      <div className="rounded-2xl border border-(--glass-border) bg-neutral-50 dark:bg-(--hub-panel-2) p-6">
        <div className="flex items-center gap-2.5 mb-3">
          <Sparkles className="h-5 w-5 text-indigo-400" />
          <h3 className="text-sm font-bold text-strong">
            {t('s4.el.skills.foundations.title')}
          </h3>
        </div>
        <div
          ref={foundationsRef}
          className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-tertiary leading-relaxed"
        >
          <div className="space-y-1">
            <span className="font-semibold text-strong">
              {t('s4.el.skills.foundations.spine.title')}
            </span>
            <p>{t('s4.el.skills.foundations.spine.body')}</p>
          </div>
          <div className="space-y-1">
            <span className="font-semibold text-strong">
              {t('s4.el.skills.foundations.practice.title')}
            </span>
            <p>{t('s4.el.skills.foundations.practice.body')}</p>
          </div>
          <div className="space-y-1">
            <span className="font-semibold text-strong">
              {t('s4.el.skills.foundations.gates.title')}
            </span>
            <p>{t('s4.el.skills.foundations.gates.body')}</p>
          </div>
        </div>
      </div>
    </MotionSurface>
  )
}
