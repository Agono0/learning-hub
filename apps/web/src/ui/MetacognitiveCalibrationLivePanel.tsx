'use client'

/**
 * @file MetacognitiveCalibrationLivePanel.tsx
 * @description Calibration profile built from the learner's own review log.
 *
 * The numbers here come from `GET /api/cognitive/metacognition`, which maps the
 * real revlog rows into trials (spec 46.02 MTC-201/MTC-205). That is a different
 * source from the studio's practice crucible, whose in-session profile the
 * `MetacognitiveCalibrationHUD` shows.
 *
 * The profile evaluator scores whatever trials it is handed, so a learner with
 * one or two reviews would otherwise read a confident-looking index. This panel
 * owns the sample floor: below `MIN_CALIBRATION_TRIALS` it shows a
 * not-enough-data state and no score (MTC-203 acceptance, MTC-206 wiring).
 */

import { formatAppPercent } from '@/lib/format'
import React from 'react'
import {
  MetacognitiveCalibrationProfile,
  MIN_CALIBRATION_TRIALS,
  hasCalibrationEvidence,
} from '@learning-hub/core/metacognition'
import { Badge } from './Feedback'
import { Button } from './Button'
import { ProgressBar } from './Progress'
import { AlertTriangle, Brain, RefreshCw, Target } from 'lucide-react'
import { useAppTranslator } from '@/lib/use-app-translator'

export type LiveCalibrationState =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | {
      kind: 'ready'
      profile: MetacognitiveCalibrationProfile
      sampleSize: number
      drillCount: number
    }

export interface MetacognitiveCalibrationLivePanelProps {
  state: LiveCalibrationState
  onRefresh?: () => void
}

const STATUS_LABELS: Record<MetacognitiveCalibrationProfile['status'], string> = {
  no_evidence: 'No evidence yet',
  expertly_calibrated: 'Expertly calibrated',
  mild_overconfidence: 'Mild overconfidence',
  severe_fluency_illusion: 'Severe fluency illusion',
  underconfident_impostor: 'Underconfident (impostor bias)',
  uncalibrated_guessing: 'Uncalibrated guessing',
}

const STATUS_TONES: Record<
  MetacognitiveCalibrationProfile['status'],
  'neutral' | 'success' | 'warning' | 'danger'
> = {
  no_evidence: 'neutral',
  expertly_calibrated: 'success',
  mild_overconfidence: 'warning',
  severe_fluency_illusion: 'danger',
  underconfident_impostor: 'warning',
  uncalibrated_guessing: 'warning',
}

function pct(value: number): string {
  return `${formatAppPercent(value)}`
}

export function MetacognitiveCalibrationLivePanel({
  state,
  onRefresh,
}: MetacognitiveCalibrationLivePanelProps) {
  const t = useAppTranslator().t
  return (
    <section
      aria-label={t('a11.calibration.live.aria')}
      className="rounded-2xl border border-neutral-200/60 dark:border-(--hub-border)/60 bg-white/40 dark:bg-(--hub-panel)/40 p-4 backdrop-blur-md"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Brain className="h-4 w-4 text-ac-text" />
          <h3 className="text-xs font-bold text-strong">From your review log</h3>
          {state.kind === 'ready' && (
            <Badge tone={STATUS_TONES[state.profile.status]}>
              {STATUS_LABELS[state.profile.status]}
            </Badge>
          )}
        </div>
        {onRefresh && (
          <Button
            variant="ghost"
            onClick={onRefresh}
            disabled={state.kind === 'loading'}
            aria-label={t('a11.calibration.live.reload.aria')}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Reload</span>
          </Button>
        )}
      </div>

      {state.kind === 'loading' && (
        <p className="text-xs text-tertiary">Reading your review log…</p>
      )}

      {state.kind === 'error' && (
        <p role="alert" className="flex items-center gap-2 text-xs text-danger-text">
          <AlertTriangle className="h-3.5 w-3.5" />
          <span>{state.message}</span>
        </p>
      )}

      {state.kind === 'ready' && !hasCalibrationEvidence(state.sampleSize) && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-strong">
            Not enough data yet: no calibration score is shown.
          </p>
          <p className="text-xs text-tertiary">
            {state.sampleSize} of {MIN_CALIBRATION_TRIALS} reviews with a confidence rating. Rate
            your confidence on a few more reviews and the profile appears here.
          </p>
          <ProgressBar value={state.sampleSize / MIN_CALIBRATION_TRIALS} />
        </div>
      )}

      {state.kind === 'ready' && hasCalibrationEvidence(state.sampleSize) && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <div className="text-10 font-semibold uppercase tracking-wide text-tertiary">
                Calibration index
              </div>
              <div className="text-lg font-bold text-strong">
                {state.profile.metacognitiveCalibrationIndex}
                <span className="text-xs font-normal text-tertiary"> / 100</span>
              </div>
            </div>
            <div>
              <div className="text-10 font-semibold uppercase tracking-wide text-tertiary">
                Brier
              </div>
              <div className="text-lg font-bold text-strong">
                {state.profile.brierScore.toFixed(3)}
              </div>
            </div>
            <div>
              <div className="text-10 font-semibold uppercase tracking-wide text-tertiary">
                Gamma
              </div>
              <div className="text-lg font-bold text-strong">
                {state.profile.goodmanKruskalGamma.toFixed(2)}
              </div>
            </div>
            <div>
              <div className="text-10 font-semibold uppercase tracking-wide text-tertiary">
                Bias
              </div>
              <div className="text-lg font-bold text-strong">
                {pct(state.profile.absoluteOverconfidenceBias)}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-11 text-tertiary">
            <span>
              {state.sampleSize} reviews · accuracy {pct(state.profile.overallAccuracy)} ·
              confidence {pct(state.profile.meanConfidence)}
            </span>
            {state.drillCount > 0 && (
              <span className="inline-flex items-center gap-1 text-status-warning-text">
                <Target className="h-3.5 w-3.5" />
                {state.drillCount} confident {state.drillCount === 1 ? 'miss' : 'misses'} waiting
                for a correction drill
              </span>
            )}
          </div>

          {state.profile.recommendations.length > 0 && (
            <ul className="list-disc space-y-1 ps-4 text-11 leading-relaxed text-tertiary">
              {state.profile.recommendations.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  )
}
