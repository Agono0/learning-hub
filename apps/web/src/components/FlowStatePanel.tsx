'use client'

/**
 * Flow-readiness panel for /focus: the `/api/cognitive/flow-state` endpoint (ultradian phase and
 * flow-zone assessment) rendered on the page that runs the block.
 *
 * It has no measured review data of its own. The two sliders are the person's own statement of the
 * block so far, the card says so in one line, and nothing it sends is invented: no latency, no card
 * count, and no accuracy the person did not set. The ratio line appears only when the answer says
 * the latency behind it was real (`latencyKnown`).
 */
import { useMutation, useQuery } from '@tanstack/react-query'
import { Activity, Battery, Waves, Zap } from 'lucide-react'
import { useState } from 'react'
import { type FlowStateEvaluation } from '@learning-hub/core/flow'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import { cx } from '@/ui/cx'
import { reportWriteFailure } from '@/lib/write-failure'
import { MotionSurface } from '@/motion'

export interface FlowStatePanelProps {
  /** Minutes elapsed in the current focus block (from the page timer) */
  elapsedMinutes?: number
  /** Accuracy of the last review stretch, when known (0–1). The slider starts here, and the card
   * says the value came from the slider, not from a measurement. Left out when nothing was graded:
   * the card then opens in its "nothing measured" state rather than on an invented percentage. */
  accuracy?: number
  className?: string
}

const ZONE_TONE: Record<string, string> = {
  flow: 'text-status-success-text dark:text-status-success-text',
  boredom: 'text-status-info-text dark:text-status-info-text',
  anxiety: 'text-danger-text dark:text-danger-text',
  fatigue: 'text-status-warning-text dark:text-status-warning-text',
}

/**
 * Self-contained flow telemetry card. The GET renders the ultradian phase for
 * the *stated* elapsed time; the POST grades actual session telemetry once the
 * user rates their last block — both flows hit the same endpoint the engine
 * documents, so the panel adds zero new server surface.
 */
export function FlowStatePanel({ elapsedMinutes = 0, accuracy, className }: FlowStatePanelProps) {
  const { t } = useAppTranslator()
  // The four sets below are closed enums and every member has a catalog key, so each label is a
  // static key: a member the catalog does not carry yet falls back to its raw value instead of
  // printing a dotted key.
  const zoneLabels: Record<FlowStateEvaluation['zone'], string> = {
    flow: t('s54.flowstate.zone.flow'),
    boredom: t('s54.flowstate.zone.boredom'),
    anxiety: t('s54.flowstate.zone.anxiety'),
    fatigue: t('s54.flowstate.zone.fatigue'),
  }
  const phaseLabels: Record<FlowStateEvaluation['ultradianPhase'], string> = {
    peak_focus: t('s54.flowstate.phase.peak_focus'),
    sustained_effort: t('s54.flowstate.phase.sustained_effort'),
    restorative_break_due: t('s54.flowstate.phase.restorative_break_due'),
  }
  const actionLabels: Record<FlowStateEvaluation['suggestedAction'], string> = {
    continue: t('s54.flowstate.action.continue'),
    increase_difficulty: t('s54.flowstate.action.increase_difficulty'),
    ease_difficulty: t('s54.flowstate.action.ease_difficulty'),
    take_rest: t('s54.flowstate.action.take_rest'),
  }
  const recommendationLabels: Record<FlowStateEvaluation['recommendationCode'], string> = {
    rest_due: t('s54.flowstate.recommend.rest-due'),
    ease_off: t('s54.flowstate.recommend.ease-off'),
    ramp_up: t('s54.flowstate.recommend.ramp-up'),
    hold_flow: t('s54.flowstate.recommend.hold-flow'),
  }
  // #2258: no default percentage and no minimum of one minute. Both used to be invented here, so a
  // freshly opened card printed "1 min / 85%" and a zone before anything had been graded. Both now
  // start unstated and the card says so.
  const [minutes, setMinutes] = useState(elapsedMinutes > 0 ? Math.round(elapsedMinutes) : 0)
  const [lastAccuracy, setLastAccuracy] = useState<number | null>(
    accuracy == null ? null : Math.round(accuracy * 100),
  )

  /** Both values are the person's own statement; the GET is not sent until both are stated. */
  const measured = minutes > 0 && lastAccuracy !== null
  /** One ratio for both requests, so the POST cannot divide a null the GET already guarded. */
  const accuracyRatio = (lastAccuracy ?? 0) / 100

  const current = useQuery({
    queryKey: ['cognitive-flow-state', minutes, lastAccuracy],
    enabled: measured,
    queryFn: () =>
      apiGet<{ ok: boolean; flow: FlowStateEvaluation }>(
        `/api/cognitive/flow-state?elapsedMinutes=${minutes}&accuracy=${accuracyRatio}`,
      ),
  })

  const gradeMutation = useMutation({
    onError: (err) => reportWriteFailure(err, 'your focus state'),
    mutationFn: (input: { strain: number }) =>
      apiSend<{ ok: boolean; flow: FlowStateEvaluation }>('/api/cognitive/flow-state', 'POST', {
        accuracy: accuracyRatio,
        elapsedFocusMinutes: minutes,
        subjectiveStrain: input.strain,
      }),
  })

  const flow = gradeMutation.data?.flow ?? current.data?.flow

  /**
   * The sentence the reader gets. Core carries the code and an English sentence; the catalog carries
   * the sentence in the reader's language, and a code no catalog has yet falls back to core's English
   * rather than printing a key (#6012).
   */
  const recommendation = flow
    ? (recommendationLabels[flow.recommendationCode] ?? flow.recommendation)
    : ''

  return (
    <div className={cx('panel space-y-3', className)} data-testid="flow-state-panel">
      <MotionSurface id="studio.flow-state" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-neutral-800 dark:text-neutral-100">
            <Waves className="h-4 w-4 text-ac-text" />
            {t('s54.flowstate.title')}
          </h3>
          {measured && flow && (
            <span
              className={cx(
                'rounded-full border px-2.5 py-0.5 text-xs font-bold capitalize',
                ZONE_TONE[flow.zone] ?? ZONE_TONE.recovery,
              )}
            >
              {zoneLabels[flow.zone] ?? flow.zone}
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <label className="text-tertiary dark:text-faint">
            {t('s54.flowstate.minutes.label')}
            <input
              type="range"
              min={0}
              max={90}
              step={1}
              value={minutes}
              onChange={(e) => setMinutes(Number(e.target.value))}
              className="mt-1 w-full accent-indigo-500"
              lang="en"
              aria-label={t('s54.flowstate.minutes.aria')}
            />
            <span className="font-mono text-11 text-neutral-600 dark:text-secondary">
              {minutes > 0
                ? t('s54.flowstate.minutes.value', { minutes })
                : t('s54.flowstate.notStated')}
            </span>
          </label>
          <label className="text-tertiary dark:text-faint">
            {t('s54.flowstate.accuracy.label')}
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={lastAccuracy ?? 0}
              onChange={(e) => setLastAccuracy(Number(e.target.value))}
              className="mt-1 w-full accent-(--ac-strong)"
              lang="en"
              aria-label={t('s54.flowstate.accuracy.aria')}
            />
            <span className="font-mono text-11 text-neutral-600 dark:text-secondary">
              {lastAccuracy === null ? t('s54.flowstate.notStated') : `${lastAccuracy}%`}
            </span>
          </label>
        </div>

        <p className="text-11 text-tertiary dark:text-faint" data-testid="flow-state-hand-set-note">
          {t('s54.flowstate.handSet')}
        </p>

        {!measured ? (
          <p
            className="text-xs leading-relaxed text-neutral-600 dark:text-secondary"
            data-testid="flow-state-nothing-measured"
          >
            {t('s54.flowstate.nothingMeasured')}
          </p>
        ) : current.isLoading || gradeMutation.isPending ? (
          <div className="h-16 animate-pulse rounded-lg bg-neutral-200 dark:bg-neutral-800" />
        ) : flow ? (
          <>
            <p className="text-xs leading-relaxed text-neutral-600 dark:text-secondary">
              {recommendation}
            </p>
            <p className="flex items-center gap-1.5 text-11 text-tertiary dark:text-faint">
              <Activity className="h-3.5 w-3.5" />
              {t('s54.flowstate.phaseLine', {
                phase: phaseLabels[flow.ultradianPhase] ?? flow.ultradianPhase,
                minutes: flow.remainingFocusMinutes,
              })}
            </p>
            <div className="flex items-center gap-2">
              <Zap className="h-3.5 w-3.5 text-status-warning-text" />
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
                <div
                  className="h-full bg-amber-400 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter]"
                  style={{ width: `${Math.round(flow.flowScore)}%` }}
                />
              </div>
              <span className="font-mono text-11 text-tertiary">{Math.round(flow.flowScore)}</span>
            </div>
            <p className="text-11 text-tertiary dark:text-faint">
              {t('s54.flowstate.suggested', {
                action: actionLabels[flow.suggestedAction] ?? flow.suggestedAction,
              })}
              {flow.latencyKnown
                ? t('s54.flowstate.ratio', { ratio: flow.challengeSkillRatio.toFixed(2) })
                : null}
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              {[1, 3, 5].map((strain) => (
                <button
                  key={strain}
                  type="button"
                  onClick={() => gradeMutation.mutate({ strain })}
                  aria-pressed={false}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-semibold text-neutral-600 transition-colors hover:border-indigo-400 dark:border-(--hub-border) dark:text-secondary [@media(pointer:coarse)]:min-h-11"
                >
                  <Battery className="h-3.5 w-3.5" />
                  {t('s54.flowstate.strain', { strain })}
                </button>
              ))}
            </div>
          </>
        ) : current.isError ? (
          <p className="text-xs text-danger-text dark:text-danger-text">
            {t('s54.flowstate.failed')}
          </p>
        ) : null}
      </MotionSurface>
    </div>
  )
}
