'use client'

/**
 * The learner's own calibration on /metacognition (spec 46.02 MTC-206): the profile and confident
 * misses from GET /api/cognitive/metacognition, beside the fixed-problem studio. With too little
 * history it says so and shows no score.
 */
import React, { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { MetacognitiveCalibrationHUD } from '@/ui/MetacognitiveCalibrationHUD'
import { useStoredSetting } from '@/lib/settings-store'
import { apiGet } from '@/lib/transport'
import {
  calibrationViewState,
  type CalibrationViewState,
  type MetacognitionResponse,
} from '@/lib/metacognition-view'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--a11-calibration-panel'

type T = (key: string, params?: Record<string, string | number>) => string

/** Presentation only, so a test can render each state without a network. */
export function CalibrationView({ state, t }: { state: CalibrationViewState; t: T }) {
  if (state.kind === 'empty') {
    return (
      <div role="status" className="text-sm text-tertiary">
        <p className="font-semibold text-strong">{t('mtc.real.empty.title')}</p>
        <p>{t('mtc.real.empty.body', { min: state.min, count: state.sampleSize })}</p>
      </div>
    )
  }
  return (
    <div className="flex flex-col gap-4">
      <MetacognitiveCalibrationHUD profile={state.profile} />
      <p className="text-xs text-tertiary">{t('mtc.real.sample', { count: state.sampleSize })}</p>
      <div>
        <h3 className="text-sm font-bold text-strong">{t('mtc.real.drill.title')}</h3>
        {state.drill.length === 0 ? (
          <p className="text-xs text-tertiary">{t('mtc.real.drill.none')}</p>
        ) : (
          <>
            <p className="text-xs text-tertiary">{t('mtc.real.drill.body')}</p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {state.drill.map((d) => (
                <li
                  key={d.id}
                  className="rounded-lg border border-neutral-200/60 px-2 py-1 text-xs text-strong"
                >
                  {t('mtc.real.drill.card', { id: d.id })}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  )
}

export function MetacognitionCalibrationPanel() {
  const locale = useStoredSetting<string>('language.locale')
  const t = useAppTranslator(locale).t as T
  const q = useQuery({
    queryKey: ['metacognition-profile'],
    queryFn: () => apiGet<MetacognitionResponse>('/api/cognitive/metacognition'),
    staleTime: 60_000,
  })
  const state = useMemo(() => (q.data ? calibrationViewState(q.data) : null), [q.data])

  return (
    <section
      aria-labelledby="mtc-real-title"
      className="rounded-2xl border border-neutral-200/60 p-6 dark:border-(--hub-border)/60"
    >
      <h2 id="mtc-real-title" className="mb-3 text-base font-bold text-strong">
        {t('mtc.real.title')}
      </h2>
      {q.isLoading ? (
        <p role="status" className="text-sm text-tertiary">
          {t('mtc.real.loading')}
        </p>
      ) : q.isError || !state ? (
        <div role="alert" className="text-sm text-tertiary">
          <p>{t('mtc.real.error')}</p>
          <button type="button" className="mt-2 underline" onClick={() => void q.refetch()}>
            {t('mtc.real.retry')}
          </button>
        </div>
      ) : (
        <CalibrationView state={state} t={t} />
      )}
    </section>
  )
}
