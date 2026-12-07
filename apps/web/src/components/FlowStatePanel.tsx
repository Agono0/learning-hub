'use client'

/**
 * Flow-readiness panel for /focus: the `/api/cognitive/flow-state` endpoint (ultradian phase and
 * flow-zone assessment) rendered on the page that runs the block.
 *
 * It has no measured review data of its own. The two sliders are the person's own statement of the
 * block so far, the card says so in one line, and nothing it sends is invented: no latency, no card
 * count, and no accuracy the person did not set. The ratio line appears only when the answer says
 * the latency behind it was real (`latencyKnown`).
 *
 * Every sentence is in the `foc-flow-readiness` lane (#5812). Three of them print a value the
 * engine returns as an identifier - the zone, the ultradian phase and the suggested action - so each
 * is a literal switch of `t()` calls rather than a key built from the identifier: the surface
 * generator only sees literal keys, and a built key is a key the subset drops, which paints the
 * dotted name in English as well as Arabic. The zone's recommendation is core's English sentence
 * translated by zone; `apps/web/tests/flow-readiness-drift.test.ts` fails when core rewords one, so
 * the copy cannot quietly drift from the API's.
 */
import { useMutation, useQuery } from '@tanstack/react-query'
import { Activity, Battery, Waves, Zap } from 'lucide-react'
import { useState } from 'react'
import { type FlowStateEvaluation } from '@learning-hub/core/flow'
import { apiGet, apiSend } from '@/lib/transport'
import { cx } from '@/ui/cx'
import { formatAppNumber } from '@/lib/format'
import { reportWriteFailure } from '@/lib/write-failure'
import { useAppTranslator } from '@/lib/use-app-translator'
import { MotionSurface } from '@/motion'
import './shared-lane-catalogs'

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

type Translate = ReturnType<typeof useAppTranslator>['t']

/** The zone's own word. One `t()` per member, so the surface subset carries all four. */
function zoneWord(zone: FlowStateEvaluation['zone'], t: Translate): string {
  switch (zone) {
    case 'flow':
      return t('flow.zone.flow')
    case 'boredom':
      return t('flow.zone.boredom')
    case 'anxiety':
      return t('flow.zone.anxiety')
    case 'fatigue':
      return t('flow.zone.fatigue')
  }
}

/** Core's English recommendation for the zone, in the reader's language. */
function zoneRecommendation(zone: FlowStateEvaluation['zone'], t: Translate): string {
  switch (zone) {
    case 'flow':
      return t('flow.zone.flow.recommendation')
    case 'boredom':
      return t('flow.zone.boredom.recommendation')
    case 'anxiety':
      return t('flow.zone.anxiety.recommendation')
    case 'fatigue':
      return t('flow.zone.fatigue.recommendation')
  }
}

function phaseWord(phase: FlowStateEvaluation['ultradianPhase'], t: Translate): string {
  switch (phase) {
    case 'peak_focus':
      return t('flow.phase.peak_focus')
    case 'sustained_effort':
      return t('flow.phase.sustained_effort')
    case 'restorative_break_due':
      return t('flow.phase.restorative_break_due')
  }
}

function actionWord(action: FlowStateEvaluation['suggestedAction'], t: Translate): string {
  switch (action) {
    case 'continue':
      return t('flow.action.continue')
    case 'increase_difficulty':
      return t('flow.action.increase_difficulty')
    case 'ease_difficulty':
      return t('flow.action.ease_difficulty')
    case 'take_rest':
      return t('flow.action.take_rest')
  }
}

/**
 * Self-contained flow telemetry card. The GET renders the ultradian phase for
 * the *stated* elapsed time; the POST grades actual session telemetry once the
 * user rates their last block — both flows hit the same endpoint the engine
 * documents, so the panel adds zero new server surface.
 */
export function FlowStatePanel({ elapsedMinutes = 0, accuracy, className }: FlowStatePanelProps) {
  const { t } = useAppTranslator()
  // #2258: no default percentage and no minimum of one minute. Both used to be invented here, so a
  // freshly opened card printed "1 min / 85%" and a zone before anything had been graded. Both now
  // start unstated and the card says so.
  const [minutes, setMinutes] = useState(elapsedMinutes > 0 ? Math.round(elapsedMinutes) : 0)
  const [lastAccuracy, setLastAccuracy] = useState<number | null>(
    accuracy == null ? null : Math.round(accuracy * 100),
  )

  /** Both values are the person's own statement; the GET is not sent until both are stated. */
  const measured = minutes > 0 && lastAccuracy !== null

  const current = useQuery({
    queryKey: ['cognitive-flow-state', minutes, lastAccuracy],
    enabled: measured,
    queryFn: () =>
      apiGet<{ ok: boolean; flow: FlowStateEvaluation }>(
        `/api/cognitive/flow-state?elapsedMinutes=${minutes}&accuracy=${(lastAccuracy ?? 0) / 100}`,
      ),
  })

  const gradeMutation = useMutation({
    onError: (err) => reportWriteFailure(err, 'your focus state'),
    mutationFn: (input: { strain: number }) =>
      apiSend<{ ok: boolean; flow: FlowStateEvaluation }>('/api/cognitive/flow-state', 'POST', {
        accuracy: lastAccuracy / 100,
        elapsedFocusMinutes: minutes,
        subjectiveStrain: input.strain,
      }),
  })

  const flow = gradeMutation.data?.flow ?? current.data?.flow

  return (
    <div className={cx('panel space-y-3', className)} data-testid="flow-state-panel">
      <MotionSurface id="studio.flow-state" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-neutral-800 dark:text-neutral-100">
            <Waves className="h-4 w-4 text-ac-text" />
            {t('flow.title')}
          </h3>
          {measured && flow && (
            <span
              className={cx(
                'rounded-full border px-2.5 py-0.5 text-xs font-bold capitalize',
                ZONE_TONE[flow.zone] ?? ZONE_TONE.recovery,
              )}
            >
              {zoneWord(flow.zone, t)}
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <label className="text-tertiary dark:text-faint">
            {t('flow.focusMinutes.label')}
            <input
              type="range"
              min={0}
              max={90}
              step={1}
              value={minutes}
              onChange={(e) => setMinutes(Number(e.target.value))}
              className="mt-1 w-full accent-indigo-500"
              lang="en"
              aria-label={t('flow.focusMinutes.aria')}
            />
            <span className="font-mono text-11 text-neutral-600 dark:text-secondary">
              {minutes > 0 ? t('flow.minutesValue', { minutes }) : t('flow.notStated')}
            </span>
          </label>
          <label className="text-tertiary dark:text-faint">
            {t('flow.accuracy.label')}
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={lastAccuracy ?? 0}
              onChange={(e) => setLastAccuracy(Number(e.target.value))}
              className="mt-1 w-full accent-(--ac-strong)"
              lang="en"
              aria-label={t('flow.accuracy.aria')}
            />
            <span className="font-mono text-11 text-neutral-600 dark:text-secondary">
              {lastAccuracy === null
                ? t('flow.notStated')
                : t('flow.percentValue', { percent: lastAccuracy })}
            </span>
          </label>
        </div>

        <p className="text-11 text-tertiary dark:text-faint" data-testid="flow-state-hand-set-note">
          {t('flow.handSet')}
        </p>

        {!measured ? (
          <p
            className="text-xs leading-relaxed text-neutral-600 dark:text-secondary"
            data-testid="flow-state-nothing-measured"
          >
            {t('flow.nothingMeasured')}
          </p>
        ) : current.isLoading || gradeMutation.isPending ? (
          <div className="h-16 animate-pulse rounded-lg bg-neutral-200 dark:bg-neutral-800" />
        ) : flow ? (
          <>
            <p className="text-xs leading-relaxed text-neutral-600 dark:text-secondary">
              {zoneRecommendation(flow.zone, t)}
            </p>
            <p className="flex items-center gap-1.5 text-11 text-tertiary dark:text-faint">
              <Activity className="h-3.5 w-3.5" />
              {t('flow.phase')}{' '}
              <strong className="capitalize">{phaseWord(flow.ultradianPhase, t)}</strong> ·{' '}
              {t('flow.remaining', { minutes: flow.remainingFocusMinutes })}
            </p>
            <div className="flex items-center gap-2">
              <Zap className="h-3.5 w-3.5 text-status-warning-text" />
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
                <div
                  className="h-full bg-amber-400 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter]"
                  style={{ width: `${Math.round(flow.flowScore)}%` }}
                />
              </div>
              <span className="font-mono text-11 text-tertiary">
                {formatAppNumber(Math.round(flow.flowScore))}
              </span>
            </div>
            <p className="text-11 text-tertiary dark:text-faint">
              {t('flow.suggested')} <strong>{actionWord(flow.suggestedAction, t)}</strong>
              {flow.latencyKnown
                ? ` ${t('flow.ratio', {
                    ratio: formatAppNumber(flow.challengeSkillRatio, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    }),
                  })}`
                : null}
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              {[1, 3, 5].map((strain) => (
                <button
                  key={strain}
                  type="button"
                  onClick={() => gradeMutation.mutate({ strain })}
                  aria-pressed={false}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-semibold text-neutral-600 transition-colors hover:border-indigo-400 dark:border-(--hub-border) dark:text-secondary"
                >
                  <Battery className="h-3.5 w-3.5" />
                  {t('flow.gradeStrain', { strain, max: 5 })}
                </button>
              ))}
            </div>
          </>
        ) : current.isError ? (
          <p className="text-xs text-danger-text dark:text-danger-text">{t('flow.loadFailed')}</p>
        ) : null}
      </MotionSurface>
    </div>
  )
}
