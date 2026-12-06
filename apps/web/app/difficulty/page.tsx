'use client'

import React from 'react'

/**
 * /difficulty — Desirable-Difficulty Audit Studio (Dunlosky et al. 2013).
 *
 * Left column: what the system can MEASURE (retrieval minutes, spacing,
 * interleaving — derived from your real review log). Right column: what only
 * you can report (rereading/highlighting minutes) → the technique mix audit
 * and substitution plan. The two streams never blur: the HUD banner labels
 * the data sources, and the server recomputes telemetry on every audit.
 */
import { useQuery } from '@tanstack/react-query'
import { ClipboardList, Sparkles } from 'lucide-react'
import { DifficultyAuditStudio, type MeasuredPayload } from '@/components/DifficultyAuditStudio'
import { PageHeader, Panel, Skeleton } from '@/ui'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { useGsapReveal } from '@/lib/useGsapReveal'
import { apiGet, apiSend } from '@/lib/transport'
import { cachedPlaceholder } from '@/lib/query-cache-persist'
import { type DifficultyAuditReport } from '@learning-hub/core/difficulty-audit'
import { MotionSurface } from '@/motion'
import { useAppTranslator } from '@/lib/use-app-translator'

interface MeasuredAuditPayload {
  ok: boolean
  measured: MeasuredPayload
  spacing: { verdict: string; guidance: string; totalMinutes: number }
  interleaving: { verdict: string; guidance: string; totalReviews: number }
  techniqueMix: {
    measurable: false
    note: string
    prompts: { techniqueId: string; question: string; helper: string }[]
  }
  windowDays: number
}

interface AuditPostPayload {
  ok: boolean
  report: DifficultyAuditReport
}

export default function DifficultyPage() {
  const { t } = useAppTranslator()
  const q = useQuery({
    queryKey: ['cognitive-difficulty-audit'],
    queryFn: () =>
      apiGet<MeasuredAuditPayload>(
        `/api/cognitive/difficulty-audit?tzOffset=${new Date().getTimezoneOffset()}`,
      ),
    // Show the last audit from this device instead of a skeleton, and say so below when
    // that is what is on screen.
    placeholderData: () =>
      cachedPlaceholder<MeasuredAuditPayload>(['cognitive-difficulty-audit'])?.data,
  })

  const submitReport = async (
    minutesByTechnique: Record<string, number>,
  ): Promise<DifficultyAuditReport | null> => {
    const res = await apiSend<AuditPostPayload>('/api/cognitive/difficulty-audit', 'POST', {
      windowDays: 7,
      minutesByTechnique,
      tzOffset: new Date().getTimezoneOffset(),
    })
    return res.ok ? res.report : null
  }

  // GSAP moment: the evidence section rises in on scroll (framer owns the page
  // container; reduced-motion skips GSAP entirely).
  const revealRef = useGsapReveal()

  return (
    <MotionSurface id="difficulty.page" as="div" className="space-y-4 pb-8">
      <PageHeader title={t('s4l.difficulty.title')} subtitle={t('s4l.difficulty.subtitle')} />

      {q.isPlaceholderData ? (
        <p className="text-sm text-tertiary" role="status">
          {t('s4l.difficulty.stale')}
        </p>
      ) : null}

      {q.isError || (q.data && (!q.data.measured || !q.data.spacing || !q.data.interleaving)) ? (
        <div className="space-y-2">
          <LocalizedLoadFailure
            error={q.error ?? new Error('The audit answer had no measured block.')}
            what={t('s4.failure.what.telemetry')}
            remedy={t('s4.failure.remedy.difficulty')}
            onRetry={() => void q.refetch()}
          />
          <p className="text-xs text-tertiary">{t('s4l.difficulty.errBody')}</p>
        </div>
      ) : !q.data && q.fetchStatus === 'paused' ? (
        <Panel title={t('s4.difficulty.offlineTitle')}>
          <p className="text-sm text-secondary" role="status">
            {t('s4.difficulty.offlineBody')}
          </p>
        </Panel>
      ) : !q.data ? (
        <Panel title={t('s4l.difficulty.reading')}>
          <div className="space-y-2" aria-hidden="true">
            <Skeleton className="h-6 w-full" />
            <Skeleton className="h-6 w-4/5" />
            <Skeleton className="h-6 w-3/5" />
          </div>
        </Panel>
      ) : (
        <DifficultyAuditStudio
          measured={q.data.measured}
          spacingVerdict={q.data.spacing.verdict}
          spacingGuidance={q.data.spacing.guidance}
          interleavingVerdict={q.data.interleaving.verdict}
          interleavingGuidance={q.data.interleaving.guidance}
          onSubmitReport={submitReport}
        />
      )}

      {/* Evidence reference */}
      <section ref={revealRef} className="space-y-3" aria-label={t('s4l.difficulty.evidence')}>
        <h2 className="flex items-center gap-2 px-1 text-sm font-bold text-neutral-700 dark:text-neutral-200">
          <ClipboardList className="h-4 w-4 text-tertiary" />
          {t('s4l.difficulty.evidenceTitle')}
        </h2>
        <div className="panel space-y-2 text-xs leading-relaxed text-neutral-600 dark:text-secondary">
          <p>
            <strong>{t('s4l.difficulty.hi')}</strong> {t('s4l.difficulty.hiBody')}
          </p>
          <p>
            <strong>{t('s4l.difficulty.mid')}</strong> {t('s4l.difficulty.midBody')}
          </p>
          <p>
            <strong>{t('s4l.difficulty.lo')}</strong> {t('s4l.difficulty.loBody')}
          </p>
          <p className="text-tertiary dark:text-faint">{t('s4l.difficulty.source')}</p>
        </div>
      </section>

      {/* Honest data-source banner */}
      <div className="panel flex flex-wrap items-center gap-2 text-xs text-tertiary dark:text-faint">
        <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
        <span>{t('s4l.difficulty.measured')}</span>
      </div>
    </MotionSurface>
  )
}
