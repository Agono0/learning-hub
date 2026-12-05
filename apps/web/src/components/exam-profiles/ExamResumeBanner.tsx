'use client'

/**
 * The resume offer for sittings left open (spec 24/24 ARE-237). Each offer
 * shows the time left on the server clock and two choices: resume, or discard.
 * Discard asks once, in words, before anything is removed. A sitting whose end
 * has passed says so and opens to submit what was saved. Renders nothing when
 * no sitting is open. A read that failed is not "no sitting is open": it says so and offers a retry,
 * because the sitting's clock keeps running on the server.
 */
import React, { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Link from 'next/link'
import type { ResumeOffer } from '@learning-hub/core/exam-profiles'
import { apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { Button, Callout, Panel } from '@/ui'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { useAppTranslator } from '@/lib/use-app-translator'
import { reportWriteFailure } from '@/lib/write-failure'
import './exam-profiles-lane-catalogs'
import { en as en_failure_what } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'

export type ResumeSitting = ResumeOffer & { profileNameEn: string; profileNameAr: string }
type T = (key: string, vars?: Record<string, string | number>) => string

function minutesLeft(ms: number): number {
  return Math.max(1, Math.ceil(ms / 60_000))
}

export function ExamResumeView({
  sittings,
  t,
  arabic,
  onDiscard,
  failed = false,
  busyId = null,
}: {
  sittings: readonly ResumeSitting[]
  t: T
  arabic: boolean
  onDiscard: (attemptId: number) => void
  failed?: boolean
  busyId?: number | null
}) {
  const [confirmId, setConfirmId] = useState<number | null>(null)
  if ((sittings ?? []).length === 0) return null
  return (
    <Panel className="space-y-3 p-5" data-testid="exam-resume">
      <h2 className="text-sm font-semibold">{t('exam.resume.title')}</h2>
      <p className="text-xs text-tertiary">{t('exam.content.resume.rule')}</p>
      {failed && <Callout tone="warning">{t('exam.resume.discardFailed')}</Callout>}
      <ul className="space-y-3">
        {sittings.map((s) => {
          const name =
            (arabic ? s.profileNameAr : s.profileNameEn) || s.profileNameEn || s.profileNameAr
          return (
            <li key={s.attemptId} className="space-y-2" data-testid="exam-resume-item">
              <p className="text-sm" dir="auto">
                {name} · #{s.attemptId} ·{' '}
                {s.overdue
                  ? t('exam.resume.overdue')
                  : t('exam.resume.timeLeft', { minutes: minutesLeft(s.remainingMs) })}
              </p>
              {confirmId === s.attemptId ? (
                <div className="space-y-2">
                  <p className="text-sm">{t('exam.resume.discardConfirm')}</p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      onClick={() => {
                        onDiscard(s.attemptId)
                        setConfirmId(null)
                      }}
                      disabled={busyId === s.attemptId}
                    >
                      {t('exam.resume.discardYes')}
                    </Button>
                    <Button variant="ghost" onClick={() => setConfirmId(null)}>
                      {t('exam.resume.keep')}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  <Link href={`/exam-sim/sitting?attempt=${s.attemptId}`}>
                    <Button>{s.overdue ? t('exam.resume.open') : t('exam.resume.resume')}</Button>
                  </Link>
                  <Button variant="ghost" onClick={() => setConfirmId(s.attemptId)}>
                    {t('exam.resume.discard')}
                  </Button>
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </Panel>
  )
}

export function ExamResumeBanner() {
  const qc = useQueryClient()
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const q = useQuery({
    queryKey: ['exam-resume'],
    queryFn: () => apiGet<{ sittings: ResumeSitting[] }>('/api/exam-attempts?running=1'),
    refetchOnWindowFocus: false,
  })
  const discard = useMutation({
    onError: (err) => reportWriteFailure(err, 'that resume'),
    mutationFn: (id: number) => apiSend(`/api/exam-attempts?id=${id}`, 'DELETE'),
    onSettled: () => void qc.invalidateQueries({ queryKey: ['exam-resume'] }),
  })
  if (q.isError) {
    return (
      <LocalizedLoadFailure
        error={q.error}
        what={t(en_failure_what['failure.what.exam'])}
        onRetry={() => void q.refetch()}
      />
    )
  }
  if (!q.data) return null
  return (
    <ExamResumeView
      sittings={q.data.sittings}
      t={t}
      arabic={locale.startsWith('ar')}
      onDiscard={(id) => discard.mutate(id)}
      failed={discard.isError}
      busyId={discard.isPending ? (discard.variables ?? null) : null}
    />
  )
}
