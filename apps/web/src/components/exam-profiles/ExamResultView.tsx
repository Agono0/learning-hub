'use client'

/**
 * The result of a closed sitting as a page of its own (spec 24.38 ARE-327, ARE-330, 24.14 ARE-167).
 *
 * What makes this a result page and not a score line: it has a stable URL (`/exam-sim/result?id=N`),
 * every number states its denominator, the section breakdown and the time used come from the stored
 * attempt rather than being recomputed here, the decided disputes are named on the score they changed,
 * and the whole thing prints as one clean page.
 *
 * Nothing on this page writes a score. The certificate is issued from the stored score, and a dispute
 * decision is the only thing that can move it, through its own route.
 */
import React, { useMemo, useState } from 'react'
import Link from 'next/link'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { AttemptReview, PaperScore } from '@learning-hub/core/exam-profiles'
import { formatVerificationCode, type ExamCertificate } from '@learning-hub/core/exam-profiles'
import { apiGet, apiSend } from '@/lib/transport'
import { formatNumber } from '@learning-hub/core/i18n/format-options'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useStoredSetting } from '@/lib/settings-store'
import { Button, Callout, EmptyState, Panel, PageHeader, Skeleton } from '@/ui'
import { ExamReviewPanel } from './ExamReviewPanel'
import { ExamDisputeSection, type DisputeQuestion } from './ExamDisputeSection'

interface AttemptView {
  attempt: {
    id: number
    profileId: number
    status: 'running' | 'submitted' | 'expired'
    startedAt: string
    endsAt: string
    submittedAt: string | null
    score: PaperScore | null
    passed: boolean | null
    bandNameEn: string | null
    bandNameAr: string | null
  }
  profile: { nameEn: string; nameAr: string; language: 'en' | 'ar' } | null
  sections: Array<{ id: string; nameEn: string; nameAr: string }>
}

interface CertificateView {
  certificates: ExamCertificate[]
}

export function ExamResultView({ attemptId }: { attemptId: number | null }) {
  const locale = useStoredSetting<string>('language.locale')
  const numerals = useStoredSetting<string>('language.numerals')
  const { t } = useAppTranslator(locale)
  const queryClient = useQueryClient()
  const [certificateError, setCertificateError] = useState('')

  const attemptQuery = useQuery({
    queryKey: ['exam-attempt', attemptId],
    queryFn: () => apiGet<AttemptView>('/api/exam-attempts', { id: attemptId ?? 0 }),
    enabled: attemptId !== null,
    refetchOnWindowFocus: false,
  })
  const reviewQuery = useQuery({
    queryKey: ['exam-attempt-review', attemptId],
    queryFn: () =>
      apiGet<{ review: AttemptReview }>('/api/exam-attempts', {
        id: attemptId ?? 0,
        review: 1,
      }),
    enabled: attemptId !== null,
    refetchOnWindowFocus: false,
  })
  const certificatesQuery = useQuery({
    queryKey: ['exam-certificates', attemptId],
    queryFn: () =>
      apiGet<CertificateView>('/api/exam-attempts/certificates', {
        attemptId: attemptId ?? 0,
      }),
    enabled: attemptId !== null,
    refetchOnWindowFocus: false,
  })

  const issue = useMutation({
    mutationFn: () =>
      apiSend<{ certificate: ExamCertificate }>('/api/exam-attempts/certificates', 'POST', {
        attemptId,
        rule: 'single_sitting',
        requirePassed: true,
      }),
    onSuccess: () => {
      setCertificateError('')
      void queryClient.invalidateQueries({ queryKey: ['exam-certificates', attemptId] })
    },
    onError: (err: unknown) => setCertificateError(certificateRefusal(err)),
  })

  const dateFormat = useMemo(
    () => new Intl.DateTimeFormat(locale === 'ar' ? 'ar' : 'en', { dateStyle: 'medium' }),
    [locale],
  )
  const formatPoints = (value: number): string =>
    formatNumber(value, locale, { maximumFractionDigits: 1 }, numerals)

  if (attemptId === null) {
    return (
      <EmptyState title={t('exam.result.notFound')} description={t('exam.result.notFoundBody')} />
    )
  }
  if (attemptQuery.isLoading) return <Skeleton className="m-4 h-64" />
  if (attemptQuery.isError || !attemptQuery.data) {
    return <Callout tone="warning">{t('exam.result.failed')}</Callout>
  }

  const { attempt, profile, sections } = attemptQuery.data
  const review = reviewQuery.data?.review ?? null
  const name = locale === 'ar' ? (profile?.nameAr ?? '') : (profile?.nameEn ?? '')
  const score = attempt.score
  const questions: DisputeQuestion[] =
    review?.sections.flatMap((section) =>
      section.lines.map((line, i) => ({
        cardId: line.cardId,
        index: questionsIndexOf(review, section.id, i),
        prompt: line.prompt,
      })),
    ) ?? []
  const sectionName = (id: string) => {
    const section = sections.find((s) => s.id === id)
    return locale === 'ar' ? (section?.nameAr ?? id) : (section?.nameEn ?? id)
  }
  const closedAt = attempt.submittedAt ?? attempt.endsAt
  const minutesUsed = Math.max(
    0,
    Math.round((new Date(closedAt).getTime() - new Date(attempt.startedAt).getTime()) / 60_000),
  )
  const certificates = certificatesQuery.data?.certificates ?? []
  const live = certificates.find((c) => c.state === 'issued')

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 p-4 sm:p-6" data-testid="exam-result">
      <PageHeader
        title={name || t('exam.result.title')}
        subtitle={t('exam.result.subtitle', {
          date: dateFormat.format(new Date(closedAt)),
        })}
        actions={
          <Button variant="secondary" data-print-hide onClick={() => window.print()}>
            {t('exam.result.print')}
          </Button>
        }
      />

      {attempt.status === 'expired' && <Callout tone="info">{t('exam.result.expired')}</Callout>}

      <Panel className="space-y-3 p-5" data-testid="exam-result-score" data-print-page>
        {score ? (
          <>
            <p className="text-3xl font-bold tabular-nums" data-testid="exam-result-points">
              {t('exam.result.scoreLine', {
                points: formatPoints(score.points),
                max: formatPoints(score.maxPoints),
              })}
            </p>
            <p className="text-sm text-secondary" data-testid="exam-result-percent">
              {t('exam.result.percent', { percent: Math.round(score.fraction * 100) })}
              {score.band ? ` · ${locale === 'ar' ? score.band.nameAr : score.band.nameEn}` : ''}
              {score.passed === null
                ? ` · ${t('exam.result.noPassRule')}`
                : ` · ${score.passed ? t('exam.result.passed') : t('exam.result.notPassed')}`}
            </p>
          </>
        ) : (
          <p className="text-sm text-secondary">{t('exam.result.noScore')}</p>
        )}
        <p className="text-xs text-tertiary" data-testid="exam-result-time">
          {t('exam.result.timeUsed', { minutes: formatPoints(minutesUsed) })}
        </p>
        {score && (
          <table className="w-full text-sm" data-testid="exam-result-sections">
            <caption className="sr-only">{t('exam.result.sections')}</caption>
            <tbody>
              {score.perSection.map((line) => (
                <tr key={line.id} className="border-t border-subtle">
                  <th scope="row" className="py-1.5 text-start font-normal text-secondary">
                    {sectionName(line.id)}
                  </th>
                  <td className="py-1.5 text-end tabular-nums">
                    {t('exam.result.scoreLine', {
                      points: formatPoints(line.score),
                      max: formatPoints(line.max),
                    })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>

      <ExamDisputeSection attemptId={attemptId} questions={questions} />

      <Panel className="space-y-3 p-5" data-testid="exam-certificate-panel" data-print-page>
        <h2 className="text-sm font-semibold">{t('exam.certificate.title')}</h2>
        {live ? (
          <div className="space-y-2" data-testid="exam-certificate-issued">
            <p className="text-sm text-secondary">{t('exam.certificate.issued')}</p>
            <p className="font-mono text-base" dir="ltr" data-testid="exam-certificate-code">
              {formatVerificationCode(live.code)}
            </p>
            <p className="text-xs text-tertiary">{t('exam.certificate.notAccredited')}</p>
            <p className="text-xs text-tertiary">{t('exam.certificate.checkRequired')}</p>
            <Link href={`/verify/exam-certificate?code=${live.code}`} data-print-hide>
              <Button variant="secondary">{t('exam.certificate.verify')}</Button>
            </Link>
          </div>
        ) : (
          <>
            <p className="text-xs text-tertiary">{t('exam.certificate.notAccredited')}</p>
            {certificateError && <Callout tone="warning">{t(certificateError)}</Callout>}
            <Button
              data-print-hide
              onClick={() => issue.mutate()}
              disabled={issue.isPending || attempt.status === 'running' || !score}
            >
              {t('exam.certificate.issue')}
            </Button>
          </>
        )}
      </Panel>

      <div data-print-hide>
        <ExamReviewPanel attemptId={attemptId} />
      </div>
    </div>
  )
}

/** The question's number as the review prints it, counted across sections. */
function questionsIndexOf(
  review: AttemptReview,
  sectionId: string,
  indexInSection: number,
): number {
  let before = 0
  for (const section of review.sections) {
    if (section.id === sectionId) break
    before += section.lines.length
  }
  return before + indexInSection + 1
}

/** The certificate refusal said as a message key. */
function certificateRefusal(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code ?? '')
      : ''
  const known = ['sitting_open', 'not_passed', 'no_score', 'already_issued', 'no_issuer']
  return known.includes(code) ? `exam.certificate.code.${code}` : 'exam.certificate.failed'
}
