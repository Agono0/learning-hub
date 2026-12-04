'use client'

/**
 * @file app/dual-coding/page.tsx
 * @description Paivio (1971) Dual-Coding Theory & Mayer (2001, 2014) Cognitive Theory of Multimedia Learning Studio.
 *
 * Implements:
 * - Orthogonal verbal (Logogens) and non-verbal (Imagens) cognitive subsystems
 * - Additive dual-channel recall potentiation
 * - 12 CTML Principles (Spatial Contiguity, Coherence, Signaling, Segmenting)
 * - FSRS Spaced Repetition Multimodal Stability Scaling
 */

import React from 'react'
import { Eye, Sparkles, Type, Zap } from 'lucide-react'
import { Badge, PageHeader } from '@/ui'
import { useGsapReveal } from '@/lib/useGsapReveal'
import { DualCodingStudio } from '@/components/DualCodingStudio'
import { apiSend } from '@/lib/transport'
import { MotionSurface } from '@/motion'
import { useAppTranslator } from '@/lib/use-app-translator'

export default function DualCodingPage() {
  const { t } = useAppTranslator()
  // GSAP moment: the evidence section rises in on scroll (framer owns the
  // page container; reduced-motion skips GSAP entirely).
  const revealRef = useGsapReveal()

  return (
    <MotionSurface
      id="dual-coding.page"
      as="div"
      className="mx-auto flex w-full max-w-6xl flex-col gap-6"
    >
      {/* Page Header */}
      <PageHeader
        title={t('s4l.dual-coding.01')}
        subtitle={t('s4l.dual-coding.02')}
        actions={
          <div className="flex items-center gap-2">
            <Badge tone="cyan" icon={<Type className="h-3.5 w-3.5" />}>
              {t('s4l.dual-coding.03')}
            </Badge>
            <Badge tone="warning" icon={<Zap className="h-3.5 w-3.5" />}>
              {t('s4l.dual-coding.04')}
            </Badge>
            <Badge tone="success" icon={<Eye className="h-3.5 w-3.5" />}>
              {t('s4l.dual-coding.05')}
            </Badge>
          </div>
        }
      />

      {/* Main Interactive Studio Workbench */}
      <DualCodingStudio
        onExportCards={async (cards) => {
          await apiSend('/api/dual-coding/cards', 'POST', {
            cards: cards.map((c) => ({ id: c.id, front: c.front, back: c.back, tags: c.tags })),
          })
        }}
      />

      {/* Learning Science Foundations Card */}
      <div
        ref={revealRef}
        className="rounded-2xl border border-neutral-200/60 dark:border-(--hub-border)/60 bg-white/40 dark:bg-(--hub-panel)/40 p-6 backdrop-blur-md"
      >
        <div className="flex items-center gap-2.5 mb-3">
          <Sparkles className="h-5 w-5 text-ac-text" />
          <h3 className="text-sm font-bold text-strong">{t('s4l.dual-coding.06')}</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-tertiary leading-relaxed">
          <div className="space-y-1">
            <span className="font-semibold text-strong">{t('s4l.dual-coding.07')}</span>
            <p>{t('s4l.dual-coding.08')}</p>
          </div>
          <div className="space-y-1">
            <span className="font-semibold text-strong">{t('s4l.dual-coding.09')}</span>
            <p>{t('s4l.dual-coding.10')}</p>
          </div>
          <div className="space-y-1">
            <span className="font-semibold text-strong">{t('s4l.dual-coding.11')}</span>
            <p>{t('s4l.dual-coding.12')}</p>
          </div>
        </div>
      </div>
    </MotionSurface>
  )
}
