'use client'

/**
 * The tip controls (spec 13.1328 replay, 13.1339 reset): every tip this build ships, whether it is
 * showing, and the two actions a person has over it — show it again, or hide it for good — plus one
 * reset that brings every hidden tip back and changes nothing else.
 *
 * The screen never decides which tips exist; it reads them from the route, which reads the core
 * registry, so a tip with no copy cannot appear here.
 */
import React from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { reportWriteFailure } from '@/lib/write-failure'
import { apiGet, apiSend } from '@/lib/transport'
import { Button, Callout, Panel } from '@/ui'
import type { TipState, TipSummary } from '@learning-hub/core/onboarding-tips/tips'
import { useAppTranslator } from '@/lib/use-app-translator'

interface TipsResponse {
  tips: TipState[]
  summary: TipSummary
}

export function OnboardingTipsPanel({ locale }: { locale?: string | null }) {
  const { t, dir } = useAppTranslator(locale ?? undefined)
  const qc = useQueryClient()
  const { data, isError } = useQuery<TipsResponse>({
    queryKey: ['onboarding-tips'],
    queryFn: () => apiGet<TipsResponse>('/api/onboarding/tips'),
    retry: false,
  })

  const act = useMutation({
    mutationFn: (input: { action: 'seen' | 'silence' | 'replay' | 'reset'; tipId?: string }) =>
      apiSend<TipsResponse>('/api/onboarding/tips', 'POST', input),
    onSuccess: (next) => {
      qc.setQueryData(['onboarding-tips'], next)
    },
    onError: (err) => reportWriteFailure(err, 'failure.what.tipUpdate'),
  })

  if (isError) {
    return (
      <Panel title={t('onboardingTips.reset')}>
        <Callout tone="danger">{t('onboardingTips.loadFailed')}</Callout>
      </Panel>
    )
  }
  if (!data) return null

  return (
    <div dir={dir} className="space-y-2">
      <ul className="space-y-1 text-sm">
        {data.tips.map((tip) => (
          <li key={tip.tipId} className="flex flex-wrap items-center gap-2">
            <span dir="auto">{tip.tipId}</span>
            {tip.silencedAt !== null ? (
              <>
                <span className="text-xs text-tertiary">{t('onboardingTips.silenced')}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => act.mutate({ action: 'replay', tipId: tip.tipId })}
                >
                  {t('onboardingTips.replay')}
                </Button>
              </>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => act.mutate({ action: 'silence', tipId: tip.tipId })}
              >
                {t('onboardingTips.silence')}
              </Button>
            )}
          </li>
        ))}
      </ul>
      <p className="text-xs text-tertiary">
        {data.summary.silenced > 0
          ? `${data.summary.silenced} / ${data.summary.total}`
          : t('onboardingTips.resetBody')}
      </p>
      <Button variant="secondary" size="sm" onClick={() => act.mutate({ action: 'reset' })}>
        {t('onboardingTips.reset')}
      </Button>
    </div>
  )
}
