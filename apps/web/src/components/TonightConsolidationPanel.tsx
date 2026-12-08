'use client'

/**
 * Tonight's Consolidation Plan panel for /sleep-tmr.
 *
 * Renders the sleep-architecture model (packages/core/src/tmr/sleep-architecture.ts)
 * against the learner's REAL FSRS card state via POST /api/cognitive/tmr:
 * a cycle-accurate hypnogram, delta-weighted SWS blocks, a fragility-ranked
 * cue playlist, per-card consolidation audits, an acoustic-safety audit, and
 * the modelling assumptions — all honest, all labelled as advisory.
 */
import { formatAppNumber, formatAppPercent } from '@/lib/format'
import { useMutation } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  BedDouble,
  Brain,
  Clock,
  Info,
  Moon,
  ShieldCheck,
  Waves,
} from 'lucide-react'
import { Button, Callout, EmptyState, LoadingStatus, Panel, Skeleton } from '@/ui'
import { apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import { reportWriteFailure } from '@/lib/write-failure'
import { useAppTranslator } from '@/lib/use-app-translator'

interface HypnogramSegment {
  stage: 'n1' | 'n2' | 'n3' | 'rem'
  startMinute: number
  endMinute: number
  cycleIndex: number
}

interface TonightPlanPayload {
  ok: boolean
  plan: {
    profile: { bedtime: string; wakeTime: string; chronotype: number; sleepDebtHours: number }
    hypnogram: {
      totalOpportunityMinutes: number
      onsetLatencyMinutes: number
      cycleCount: number
      segments: HypnogramSegment[]
      swsShare: number
      remShare: number
      bedtimeIso: string
      wakeIso: string
    }
    swsBlocks: { cycleIndex: number; startMinute: number; endMinute: number; deltaWeight: number }[]
    cues: {
      cardId: number
      offsetMinutes: number
      cycleIndex: number
      blockDeltaWeight: number
      baseFrequency: number
      harmonicType: string
      predictedBoostPct: number
      stabilizationTier: 'optimal' | 'moderate' | 'marginal'
    }[]
    meanPredictedBoostPct: number
    unscheduledCardIds: number[]
    safety: {
      maxAcousticDba: number
      withinArousalCeiling: boolean
      ceilingDba: number
      note: string
    }
    advisory: string
    assumptions: string[]
  }
  candidateCount: number
}

const STAGE_COLORS: Record<HypnogramSegment['stage'], string> = {
  n1: '#64748b',
  n2: '#6366f1',
  n3: '#4f46e5',
  rem: '#10b981',
}

const STAGE_LABELS: Record<HypnogramSegment['stage'], string> = {
  n1: 'N1',
  n2: 'N2',
  n3: 'N3 · SWS',
  rem: 'REM',
}

const TIER_TONE: Record<'optimal' | 'moderate' | 'marginal', string> = {
  optimal: 'text-status-success-text dark:text-status-success-text',
  moderate: 'text-ac-text dark:text-indigo-400',
  marginal: 'text-tertiary',
}

export interface TonightConsolidationPanelProps {
  className?: string
  /** Reports the ceiling the user set, so the night player's audition can follow it. */
  onCeilingChange?: (dba: number) => void
}

/**
 * Interactive "tonight" planner. Time inputs feed a debounced plan mutation;
 * the hypnogram is drawn from the model segments (never invented client-side).
 */
export function TonightConsolidationPanel({
  className,
  onCeilingChange,
}: TonightConsolidationPanelProps) {
  const t = useAppTranslator().t
  const [bedtime, setBedtime] = useState('23:00')
  const [wakeTime, setWakeTime] = useState('07:00')
  const [chronotype, setChronotype] = useState(0)
  const [sleepDebtHours, setSleepDebtHours] = useState(0)
  const [maxAcousticDba, setMaxAcousticDba] = useState(35)

  useEffect(() => {
    onCeilingChange?.(maxAcousticDba)
  }, [maxAcousticDba, onCeilingChange])

  const planMutation = useMutation({
    onError: (err) => reportWriteFailure(err, 'your consolidation'),
    mutationFn: () =>
      apiSend<TonightPlanPayload>('/api/cognitive/tmr', 'POST', {
        bedtime,
        wakeTime,
        chronotype,
        sleepDebtHours,
        maxAcousticDba,
      }),
  })

  const plan = planMutation.data?.plan

  return (
    <Panel
      title={t('l12.sleep.title')}
      className={className}
      actions={
        <Button
          variant="ghost"
          icon={<Waves className="h-4 w-4" />}
          loading={planMutation.isPending}
          onClick={() => planMutation.mutate()}
        >
          {t('l12.sleep.build')}
        </Button>
      }
    >
      {/* The panel's own copy is translated. The clock times, card ids and formulas the model
          reports keep their Latin form, so those spans alone are pinned LTR. */}
      <div className="space-y-4 text-start">
        {/* ── Sleep profile inputs ── */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <label className="text-xs text-tertiary dark:text-faint">
            <span className="mb-1 flex items-center gap-1">
              <BedDouble className="h-3.5 w-3.5" /> {t('l12.sleep.field.bedtime')}
            </span>
            <input
              type="time"
              value={bedtime}
              onChange={(e) => setBedtime(e.target.value)}
              className="w-full rounded-lg border border-neutral-300 bg-transparent px-2 py-2 text-sm font-mono dark:border-(--hub-border)"
            />
          </label>
          <label className="text-xs text-tertiary dark:text-faint">
            <span className="mb-1 flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" /> {t('l12.sleep.field.wake')}
            </span>
            <input
              type="time"
              value={wakeTime}
              onChange={(e) => setWakeTime(e.target.value)}
              className="w-full rounded-lg border border-neutral-300 bg-transparent px-2 py-2 text-sm font-mono dark:border-(--hub-border)"
            />
          </label>
          <label className="text-xs text-tertiary dark:text-faint">
            <span className="mb-1">{t('l12.sleep.field.chronotype')}</span>
            <input
              type="range"
              min={-1}
              max={1}
              step={0.1}
              value={chronotype}
              onChange={(e) => setChronotype(Number(e.target.value))}
              className="mt-2 w-full accent-indigo-500"
              aria-label={t('l11b.consolidation.chronotype.aria')}
            />
            <span className="font-mono text-11 text-tertiary">
              {formatAppNumber(chronotype, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
            </span>
          </label>
          <label className="text-xs text-tertiary dark:text-faint">
            <span className="mb-1">{t('l12.sleep.field.debt')}</span>
            <input
              type="range"
              min={0}
              max={12}
              step={0.5}
              value={sleepDebtHours}
              onChange={(e) => setSleepDebtHours(Number(e.target.value))}
              className="mt-2 w-full accent-amber-500"
              aria-label={t('l11b.consolidation.sleepDebt.aria')}
            />
            <span className="font-mono text-11 text-tertiary">
              {formatAppNumber(sleepDebtHours)}h
            </span>
          </label>
          <label className="col-span-2 text-xs text-tertiary dark:text-faint sm:col-span-4">
            <span className="mb-1 flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5" /> {t('l12.sleep.field.acoustic')} (
              {formatAppNumber(maxAcousticDba)} dBA · {t('l12.sleep.field.acoustic.limit')}{' '}
              {formatAppNumber(42)})
            </span>
            <input
              type="range"
              min={25}
              max={42}
              step={1}
              value={maxAcousticDba}
              onChange={(e) => setMaxAcousticDba(Number(e.target.value))}
              className="w-full accent-(--ac-strong)"
              aria-label={t('l11b.consolidation.maxDb.aria')}
            />
          </label>
        </div>

        {planMutation.isError ? (
          <Callout tone="danger" title={t('l12.sleep.error.title')}>
            <Button variant="ghost" onClick={() => planMutation.mutate()}>
              {t('l12.sleep.build.again')}
            </Button>
          </Callout>
        ) : null}

        {planMutation.isPending ? (
          <div>
            <LoadingStatus label={t('l12.sleep.loading')} />
            <Skeleton className="h-40" />
          </div>
        ) : !plan ? (
          <EmptyState icon={<Moon className="h-6 w-6" />} title={t('l12.sleep.empty.title')}>
            {t('l12.sleep.empty.body')}
          </EmptyState>
        ) : (
          <>
            {/* ── Hypnogram ── */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-tertiary dark:text-faint">
                <span>
                  {formatAppNumber(plan.hypnogram.cycleCount)} {t('l12.sleep.stats.cycles')} ·{' '}
                  {formatAppNumber(Math.floor(plan.hypnogram.totalOpportunityMinutes / 60))}h{' '}
                  {formatAppNumber(plan.hypnogram.totalOpportunityMinutes % 60)}m{' '}
                  {t('l12.sleep.stats.window')} · SWS{' '}
                  {formatAppPercent(plan.hypnogram.swsShare)} · REM{' '}
                  {formatAppPercent(plan.hypnogram.remShare)}
                </span>
                <span className="flex flex-wrap gap-2">
                  {(Object.keys(STAGE_COLORS) as HypnogramSegment['stage'][]).map((s) => (
                    <span key={s} className="inline-flex items-center gap-1">
                      <span
                        className="inline-block h-2 w-2 rounded-full"
                        style={{ background: STAGE_COLORS[s] }}
                      />
                      {STAGE_LABELS[s]}
                    </span>
                  ))}
                </span>
              </div>
              <div
                className="flex h-12 w-full overflow-hidden rounded-lg border border-neutral-200 dark:border-(--hub-border)"
                role="img"
                aria-label={`${t('l12.sleep.hypnogram.aria')} ${formatAppNumber(plan.hypnogram.segments.length)} ${t('l12.sleep.hypnogram.segments')}`}
              >
                {plan.hypnogram.segments.map((seg, i) => {
                  const width =
                    ((seg.endMinute - seg.startMinute) /
                      Math.max(1, plan.hypnogram.totalOpportunityMinutes)) *
                    100
                  return (
                    <div
                      key={i}
                      title={`${t('l12.sleep.hypnogram.cycle')} ${formatAppNumber(seg.cycleIndex)}: ${STAGE_LABELS[seg.stage]} ${formatAppNumber(seg.startMinute)}–${formatAppNumber(seg.endMinute)} min`}
                      style={{
                        width: `${width}%`,
                        background: STAGE_COLORS[seg.stage],
                        opacity: seg.stage === 'n3' ? 0.95 : 0.55,
                      }}
                      className="h-full min-w-px"
                    />
                  )
                })}
              </div>
            </div>

            {/* ── Safety audit ── */}
            {!plan.safety.withinArousalCeiling ? (
              <Callout tone="danger" title={t('l12.sleep.ceiling.title')}>
                <span className="inline-flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  {plan.safety.note}
                </span>
              </Callout>
            ) : (
              <p className="flex items-start gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/5 p-2.5 text-xs text-neutral-600 dark:text-secondary">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-status-success-text" />
                {plan.safety.note}
              </p>
            )}

            {/* ── Cue playlist ── */}
            {plan.cues.length === 0 ? (
              <EmptyState icon={<Brain className="h-6 w-6" />} title={t('l12.sleep.cues.empty.title')}>
                {t('l12.sleep.cues.empty.body')}
              </EmptyState>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-tertiary dark:text-faint">
                  <span>
                    {formatAppNumber(plan.cues.length)} {t('l12.sleep.stats.cues')} ·{' '}
                    {t('l12.sleep.stats.meanBoost')} ≈{' '}
                    <strong className="text-neutral-800 dark:text-neutral-100">
                      {plan.meanPredictedBoostPct}%
                    </strong>
                  </span>
                  {plan.unscheduledCardIds.length > 0 && (
                    <span className="text-status-warning-text dark:text-status-warning-text">
                      {formatAppNumber(plan.unscheduledCardIds.length)}{' '}
                      {t('l12.sleep.stats.didntFit')}
                    </span>
                  )}
                </div>
                <ul className="scroll-x max-h-72 space-y-1.5 overflow-y-auto">
                  {plan.cues.map((cue, i) => (
                    <li
                      key={`${cue.cardId}-${i}`}
                      className="flex items-center justify-between gap-3 rounded-xl border border-neutral-200 p-2.5 text-xs dark:border-(--hub-border)"
                    >
                      <div className="min-w-0">
                        <span className="font-mono font-semibold text-neutral-800 dark:text-neutral-100">
                          <span dir="ltr" className="inline-block">
                            {formatAppNumber(Math.floor(cue.offsetMinutes / 60), { minimumIntegerDigits: 2, useGrouping: false })}:
                            {formatAppNumber(Math.round(cue.offsetMinutes % 60), { minimumIntegerDigits: 2, useGrouping: false })}{' '}
                            · {t('l12.sleep.cue.card')} #{cue.cardId}
                          </span>
                        </span>
                        <span className="block text-tertiary dark:text-faint">
                          {t('l12.sleep.cue.cycle')} {formatAppNumber(cue.cycleIndex)} ·{' '}
                          {t('l12.sleep.cue.weight')} {formatAppNumber(cue.blockDeltaWeight)} ·{' '}
                          {formatAppNumber(cue.baseFrequency)} {t('l12.sleep.cue.hz')}{' '}
                          {cue.harmonicType.replace('_', ' ')}
                        </span>
                      </div>
                      <span
                        className={`shrink-0 font-mono font-bold ${TIER_TONE[cue.stabilizationTier]}`}
                      >
                        +{cue.predictedBoostPct}%
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* ── Assumptions ── */}
            <details className="rounded-lg border border-neutral-200 p-3 text-xs dark:border-(--hub-border)">
              <summary className="cursor-pointer font-semibold text-neutral-600 dark:text-secondary">
                <Info className="me-1 inline h-3.5 w-3.5" /> {t('l12.sleep.assumptions')} (
                {formatAppNumber(plan.assumptions.length)})
              </summary>
              <ul className="mt-2 list-disc space-y-1 ps-4 text-tertiary dark:text-faint">
                {plan.assumptions.map((a, i) => (
                  <li key={i}>{a}</li>
                ))}
                <li>{plan.advisory}</li>
              </ul>
            </details>
          </>
        )}
      </div>
    </Panel>
  )
}
