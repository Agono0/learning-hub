'use client'

/**
 * Real calibration data for /metacognition (spec 46.02 MTC-206).
 *
 * The studio around this panel runs on fixed demo problems, so a learner could only ever see the
 * calibration of the demo. This panel reads `GET /api/cognitive/metacognition`, which derives the
 * profile from the learner's own review history, and shows the confident-miss drill list the route
 * returns. An empty history is shown as no data, never as a perfect score: the route's empty profile
 * carries `status: 'no_evidence'` for exactly that reason.
 *
 * The view is separate from the fetch so it can be rendered and tested in every state without a query
 * client.
 */
import React from 'react'
import { useQuery } from '@tanstack/react-query'
import { type MetacognitiveCalibrationProfile } from '@learning-hub/core/metacognition/hypercorrection-engine'
import { Badge, Callout, Panel, ProgressBar, Skeleton } from '@/ui'
import { apiGet } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--a11-metacognition'

export interface CruciblePreview {
  id: number
  type: string
  content: string
}

export interface MetacognitionRealData {
  /** The route answers with `ok: true` around the payload; the view only needs the payload. */
  ok?: boolean
  profile: MetacognitiveCalibrationProfile
  crucibleDrillIds: number[]
  cruciblePreviews: CruciblePreview[]
  sampleSize: number
}

export const METACOGNITION_REAL_DATA_KEY = ['cognitive-metacognition'] as const

export type RealDataState =
  { kind: 'loading' } | { kind: 'error' } | { kind: 'ready'; data: MetacognitionRealData }

/** Statuses the route can return, in the order they read from best to worst. */
const STATUS_TONE: Record<
  MetacognitiveCalibrationProfile['status'],
  'success' | 'accent' | 'warning' | 'danger' | 'neutral'
> = {
  expertly_calibrated: 'success',
  mild_overconfidence: 'warning',
  underconfident_impostor: 'accent',
  severe_fluency_illusion: 'danger',
  uncalibrated_guessing: 'danger',
  no_evidence: 'neutral',
}

/** The route's status as a sentence, never the raw snake_case token. */
export function statusLabelKey(status: MetacognitiveCalibrationProfile['status']): string {
  return `mtc.realData.status.${status}`
}

/**
 * A profile is worth showing only when it rests on reviews. The route returns `sampleSize: 0` and
 * `status: 'no_evidence'` with every number at zero, which would read as a perfect calibration.
 */
export function hasCalibrationEvidence(data: MetacognitionRealData): boolean {
  return data.sampleSize > 0 && data.profile.status !== 'no_evidence'
}

function formatIndex(value: number): string {
  return `${Math.round(value)}`
}

export function MetacognitionRealDataView({
  state,
  locale,
}: {
  state: RealDataState
  locale?: string
}) {
  const { t, dir } = useAppTranslator(locale)

  return (
    <div className="space-y-4" dir={dir} data-testid="metacognition-real-data">
      {state.kind === 'loading' ? (
        <div role="status" aria-label={t('mtc.realData.loading')}>
          <Skeleton className="h-28 w-full" />
        </div>
      ) : state.kind === 'error' ? (
        <Callout tone="danger">{t('mtc.realData.error')}</Callout>
      ) : !hasCalibrationEvidence(state.data) ? (
        <Panel className="space-y-2 p-4">
          <h4 className="text-sm font-semibold text-strong">{t('mtc.realData.empty.title')}</h4>
          <p className="text-xs text-secondary">{t('mtc.realData.empty.body')}</p>
        </Panel>
      ) : (
        <>
          <Panel className="space-y-3 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-semibold text-strong">{t('mtc.realData.heading')}</h4>
              <Badge tone={STATUS_TONE[state.data.profile.status]}>
                {t(statusLabelKey(state.data.profile.status))}
              </Badge>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-secondary">
                <span>{t('mtc.realData.mci')}</span>
                {/* One text node, not `{n} / 100`: React splits the latter into two text
                    nodes and inserts a comment between them, so the rendered HTML no longer
                    reads "84 / 100" to a screen reader, a copy-paste or a test. */}
                <span className="font-mono text-strong">
                  {`${formatIndex(state.data.profile.metacognitiveCalibrationIndex)} / 100`}
                </span>
              </div>
              <ProgressBar
                value={
                  Math.max(0, Math.min(100, state.data.profile.metacognitiveCalibrationIndex)) / 100
                }
              />
            </div>

            <dl className="grid grid-cols-2 gap-2 text-xs">
              <div className="panel-inset p-2">
                <dt className="text-tertiary">{t('mtc.realData.overconfidence')}</dt>
                <dd className="font-mono text-strong">
                  {state.data.profile.absoluteOverconfidenceBias.toFixed(2)}
                </dd>
              </div>
              <div className="panel-inset p-2">
                <dt className="text-tertiary">{t('mtc.realData.resolution')}</dt>
                <dd className="font-mono text-strong">
                  {state.data.profile.goodmanKruskalGamma.toFixed(2)}
                </dd>
              </div>
            </dl>

            <p className="text-11 text-tertiary">
              {t('mtc.realData.sample', { count: state.data.sampleSize })}
            </p>
          </Panel>

          <Panel className="space-y-2 p-4">
            <h4 className="text-sm font-semibold text-strong">{t('mtc.realData.drills.title')}</h4>
            {state.data.cruciblePreviews.length === 0 ? (
              <p className="text-xs text-secondary">{t('mtc.realData.drills.empty')}</p>
            ) : (
              <ul className="space-y-1.5">
                {state.data.cruciblePreviews.map((card) => (
                  <li key={card.id} className="panel-inset p-2 text-xs">
                    <span className="me-1.5 font-mono text-10 text-tertiary">{card.type}</span>
                    <span className="text-strong">{card.content}</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="text-11 text-tertiary">{t('mtc.realData.drills.body')}</p>
          </Panel>
        </>
      )}
    </div>
  )
}

export function MetacognitionRealDataPanel({ locale }: { locale?: string }) {
  const query = useQuery<MetacognitionRealData>({
    queryKey: METACOGNITION_REAL_DATA_KEY,
    queryFn: () => apiGet<MetacognitionRealData>('/api/cognitive/metacognition'),
  })

  const state: RealDataState = query.isLoading
    ? { kind: 'loading' }
    : query.isError || !query.data
      ? { kind: 'error' }
      : { kind: 'ready', data: query.data }

  return <MetacognitionRealDataView state={state} locale={locale} />
}
