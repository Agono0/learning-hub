'use client'

/**
 * Your own calibration profile (MTC-206).
 *
 * The studio beside this panel runs fixed demo problems and never asked the server
 * anything, so a learner's real profile and their confident-miss drill list were only
 * reachable through the API. This panel reads `GET /api/cognitive/metacognition` and
 * shows the profile, or an honest no-data state when the history is too short to grade.
 */
import React from 'react'
import { useQuery } from '@tanstack/react-query'
import { apiGet } from '@/lib/transport'
import {
  drillIdsFrom,
  metacognitionView,
  type MetacognitionResponsePayload,
} from '@/lib/metacognition-profile-view'

const TONE_CLASSES: Record<string, string> = {
  neutral: 'border-neutral-200 dark:border-(--hub-border)',
  good: 'border-emerald-500/30 bg-emerald-500/10',
  warning: 'border-amber-500/30 bg-amber-500/10',
}

export function MetacognitionProfilePanel() {
  const { data, isLoading, isError } = useQuery<MetacognitionResponsePayload>({
    queryKey: ['metacognition-profile'],
    queryFn: () => apiGet('/api/cognitive/metacognition'),
  })

  const view = metacognitionView(data)
  const drillIds = drillIdsFrom(data?.crucibleDrillIds)

  return (
    <section
      className={`rounded-2xl border p-5 ${TONE_CLASSES[view.tone] ?? TONE_CLASSES.neutral}`}
      aria-label="Your calibration profile"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-strong">Your calibration profile</h3>
        <span className="text-xs text-faint">From your own review history</span>
      </div>

      {isLoading && <p className="mt-2 text-xs text-tertiary">Reading your review history…</p>}

      {isError && (
        <p className="mt-2 text-xs text-tertiary">
          Could not read your calibration profile just now. The studio below still works.
        </p>
      )}

      {!isLoading && !isError && (
        <>
          <div className="mt-3 flex flex-wrap items-baseline gap-x-6 gap-y-1">
            <span className="text-2xl font-bold text-strong">{view.indexLabel}</span>
            <span className="text-sm text-strong">{view.statusLabel}</span>
            <span className="text-xs text-tertiary">{view.sampleLabel}</span>
          </div>
          <p className="mt-2 text-xs text-tertiary">{view.recommendation}</p>
          {drillIds.length > 0 && (
            <p className="mt-2 text-xs text-tertiary">
              {drillIds.length} confident-miss {drillIds.length === 1 ? 'card' : 'cards'} to retest
              first: {drillIds.join(', ')}.
            </p>
          )}
        </>
      )}
    </section>
  )
}
