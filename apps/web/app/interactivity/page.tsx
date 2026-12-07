'use client'

/**
 * @file app/interactivity/page.tsx
 * @description Cognitive Load & Element Interactivity Studio.
 *
 * Implements:
 * - John Sweller's Cognitive Load Theory (CLT, Sweller 1988, 2011)
 * - Pollock, Chandler & Sweller (2002) Isolated-Elements Effect 3-phase scaffold
 * - Fred Paas's (1992) 2D Instructional Efficiency Diagnostic Crucible
 */

import React from 'react'
import { Activity, Cpu, Layers, Network, ShieldCheck } from 'lucide-react'
import { Badge, PageHeader } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useGsapReveal } from '@/lib/useGsapReveal'
import { ElementInteractivityStudio } from '@/components/ElementInteractivityStudio'
import { MotionSurface } from '@/motion'

export default function InteractivityPage() {
  const { t } = useAppTranslator()
  // GSAP moment: the evidence section rises in on scroll (framer owns the
  // page container; reduced-motion skips GSAP entirely).
  const revealRef = useGsapReveal()

  return (
    <MotionSurface
      id="interactivity.page"
      as="div"
      className="mx-auto flex w-full max-w-6xl flex-col gap-6"
    >
      {/* Page Header */}
      <PageHeader
        title={t('s4.page.interactivity.title')}
        subtitle={t('s4.page.interactivity.subtitle')}
        actions={
          <div className="flex items-center gap-2">
            <Badge tone="cyan" icon={<Cpu className="h-3.5 w-3.5" />}>
              {t('s4.el.interactivity.badge.sweller')}
            </Badge>
            <Badge tone="accent" icon={<Layers className="h-3.5 w-3.5" />}>
              {t('s4.el.interactivity.badge.pollock')}
            </Badge>
            <Badge tone="success" icon={<Activity className="h-3.5 w-3.5" />}>
              {t('s4.el.interactivity.badge.paas')}
            </Badge>
          </div>
        }
      />

      {/* Scientific Foundation Overview Cards */}
      <div ref={revealRef} className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-(--glass-border) bg-neutral-50 dark:bg-(--hub-panel-2) p-4">
          <div className="flex items-center gap-2 font-bold text-xs text-status-info-text uppercase tracking-wider">
            <Network className="h-4 w-4" />
            <span>{t('s4.el.interactivity.card.interactivity.title')}</span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-secondary">
            {t('s4.el.interactivity.card.interactivity.body')}
          </p>
        </div>

        <div className="rounded-xl border border-(--glass-border) bg-neutral-50 dark:bg-(--hub-panel-2) p-4">
          <div className="flex items-center gap-2 font-bold text-xs text-ac-text uppercase tracking-wider">
            <Layers className="h-4 w-4" />
            <span>{t('s4.el.interactivity.card.isolated.title')}</span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-secondary">
            {t('s4.el.interactivity.card.isolated.body')}
          </p>
        </div>

        <div className="rounded-xl border border-(--glass-border) bg-neutral-50 dark:bg-(--hub-panel-2) p-4">
          <div className="flex items-center gap-2 font-bold text-xs text-status-success-text uppercase tracking-wider">
            <ShieldCheck className="h-4 w-4" />
            <span>{t('s4.el.interactivity.card.paas.title')}</span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-secondary">
            {t('s4.el.interactivity.card.paas.body')}
          </p>
        </div>
      </div>

      {/* Main Studio Interactive Crucible */}
      <ElementInteractivityStudio />
    </MotionSurface>
  )
}
