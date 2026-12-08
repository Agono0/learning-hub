'use client'

/**
 * Review of a closed sitting (spec 24/04, 24/31): every question, what the
 * learner answered and what the grader accepted. The answer key comes from the
 * server only after the sitting closed (a running one answers 409). Marks are
 * words as well as colour, so the state never rests on colour alone.
 */
import React from 'react'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import { MAX_MISSED_PRACTICE_CARDS } from '@learning-hub/core/exam-profiles'
import type { AttemptReview, ReviewLine } from '@learning-hub/core/exam-profiles'
import { apiGet } from '@/lib/transport'
import { ExamAttemptInsights, type ReviewInsights } from './ExamAttemptInsights'
import { ExamDisputeSection, type DisputeQuestion } from './ExamDisputeSection'
import { useStoredSetting } from '@/lib/settings-store'
import { Button } from '@/ui/Button'
import { Callout, EmptyState, Skeleton } from '@/ui/Feedback'
import { Panel } from '@/ui/Panel'
import { useAppTranslator } from '@/lib/use-app-translator'
import { MathText } from '@/ui/MathText'
import './exam-profiles-lane-catalogs'

/**
 * The practice set the server resolved from the misses: only cards the review
 * queue will still accept, plus the ones it refused and why.
 */
interface ReviewPractice {
  cardIds: number[]
  total: number
  capped: boolean
  counts: { wrong: number; blank: number; late: number }
  unavailable: Array<{ cardId: number; reason: 'missing' | 'suspended' | 'buried' }>
}

/**
 * Two answers are the same answer when they differ only by surrounding space,
 * trailing punctuation or case. Used both to fold the grader's accepted
 * spellings together and to notice that what the learner wrote is one of them.
 */
function sameAnswerKey(value: string): string {
  return value
    .trim()
    .replace(/[\s.!?؟,،:;]+$/u, '')
    .toLocaleLowerCase()
}

/** The accepted spellings, with the ones that only differ by punctuation kept once. */
function distinctAccepted(accepted: readonly string[]): string[] {
  const seen = new Set<string>()
  const kept: string[] = []
  for (const value of accepted) {
    const trimmed = value.trim()
    if (trimmed === '') continue
    const key = sameAnswerKey(trimmed)
    if (seen.has(key)) continue
    seen.add(key)
    kept.push(trimmed)
  }
  return kept
}

/** `?cardIds=` for the review queue: the missed cards, in the order they were asked. */
function practiceHref(cardIds: readonly number[]): string {
  return `/review?cardIds=${cardIds.join(',')}`
}

export function ReviewLineView({
  line,
  index,
  t,
}: {
  line: ReviewLine
  index: number
  t: (key: string, vars?: Record<string, string | number>) => string
}) {
  const state = !line.answered ? 'blank' : line.correct ? 'right' : 'wrong'
  // The accepted list is the grader's own spellings; when what the learner
  // wrote is one of them, printing it twice (once as their answer, once as
  // accepted) says nothing. The row then carries both labels, the way a correct
  // option does.
  const accepted = distinctAccepted(line.accepted)
  const givenText = line.answered ? String(line.given) : ''
  const givenIsAccepted =
    givenText !== '' && accepted.some((value) => sameAnswerKey(value) === sameAnswerKey(givenText))
  return (
    <li
      className="space-y-2 rounded-lg border border-subtle p-3"
      data-testid="exam-review-line"
      data-state={state}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium">
          <span dir="ltr" className="tabular-nums">
            {index}.
          </span>{' '}
          {/* `<bdi>`: the question keeps its own direction, so an English
              question quoting Arabic is not reordered by the Arabic page. */}
          <bdi>
            <MathText text={line.prompt} />
          </bdi>
        </p>
        <span className="shrink-0 text-xs font-semibold">{t(`exam.review.${state}`)}</span>
      </div>
      {line.options ? (
        <ol className="space-y-1 text-sm">
          {line.options.map((option, i) => {
            const picked = Number(line.given) === i && line.given !== null
            const key = i === line.correctIndex
            return (
              <li key={i} className="flex items-center gap-2">
                <span className="w-24 shrink-0 text-xs text-tertiary">
                  {[
                    picked ? t('exam.review.yourAnswer') : '',
                    key ? t('exam.review.correctAnswer') : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
                <bdi className={key ? 'font-semibold' : 'text-secondary'}>{option}</bdi>
              </li>
            )
          })}
        </ol>
      ) : (
        <dl className="space-y-1 text-sm">
          <div className="flex gap-2">
            <dt className="w-24 shrink-0 text-xs text-tertiary">
              {givenIsAccepted
                ? [t('exam.review.yourAnswer'), t('exam.review.accepted')].join(' · ')
                : t('exam.review.yourAnswer')}
            </dt>
            <dd dir="auto" className={givenIsAccepted ? 'font-semibold' : undefined}>
              {line.answered ? String(line.given) : t('exam.review.noAnswer')}
            </dd>
          </div>
          {!givenIsAccepted && (
            <div className="flex gap-2">
              <dt className="w-24 shrink-0 text-xs text-tertiary">{t('exam.review.accepted')}</dt>
              <dd dir="auto" className="font-semibold">
                {accepted.join(' / ')}
              </dd>
            </div>
          )}
        </dl>
      )}
      {line.excluded && <p className="text-xs text-tertiary">{t('exam.review.late')}</p>}
    </li>
  )
}

export function ExamReviewPanel({ attemptId }: { attemptId: number }) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const q = useQuery({
    queryKey: ['exam-attempt-review', attemptId],
    queryFn: () =>
      apiGet<{
        review: AttemptReview
        practice: ReviewPractice
        timeUse: ReviewInsights['timeUse']
        changes: ReviewInsights['changes']
        trend: ReviewInsights['trend']
        drill: ReviewInsights['drill']
      }>(`/api/exam-attempts?id=${attemptId}&review=1`),
    refetchOnWindowFocus: false,
  })

  if (q.isLoading) return <Skeleton className="h-40" />
  if (q.isError) {
    return (
      <LocalizedLoadFailure
        error={q.error}
        what={t('failure.what.examReview')}
        onRetry={() => void q.refetch()}
      />
    )
  }
  if (!q.data) {
    return <Callout tone="warning">{t('exam.review.failed')}</Callout>
  }
  const { review, practice, timeUse, changes, trend, drill } = q.data
  if (review.total === 0) return <EmptyState title={t('exam.review.empty')} />
  // The questions as the review numbers them, so a dispute names the same question the learner
  // is looking at rather than a card id (ARE-166 rule 2).
  const questions: DisputeQuestion[] = []
  let questionNumber = 0
  for (const section of review.sections) {
    for (const line of section.lines) {
      questions.push({ cardId: line.cardId, index: ++questionNumber, prompt: line.prompt })
    }
  }
  let n = 0
  // The breakdown, said in words: a wrong answer and an unanswered question are
  // different problems to fix, and a late answer is neither.
  const breakdown = [
    practice?.counts.wrong ? t('exam.review.practiceWrong', { count: practice.counts.wrong }) : '',
    practice?.counts.blank ? t('exam.review.practiceBlank', { count: practice.counts.blank }) : '',
    practice?.counts.late ? t('exam.review.practiceLate', { count: practice.counts.late }) : '',
  ]
    .filter(Boolean)
    .join(' · ')
  return (
    <Panel className="space-y-4 p-5" data-testid="exam-review">
      <h2 className="text-sm font-semibold">
        {t('exam.review.title')} ·{' '}
        {t('exam.review.summary', { correct: review.correct, total: review.total })}
      </h2>

      {practice && practice.total > 0 && (
        <div
          className="space-y-2 rounded-xl border border-subtle p-3"
          data-testid="exam-review-practice"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-secondary">{t('exam.review.practiceNote')}</p>
            {practice.cardIds.length > 0 ? (
              <Link href={practiceHref(practice.cardIds)}>
                <Button variant="secondary">
                  {t('exam.review.practice', { count: practice.cardIds.length })}
                </Button>
              </Link>
            ) : (
              <span className="text-xs text-tertiary">{t('exam.review.practiceNone')}</span>
            )}
          </div>
          {breakdown && <p className="text-xs text-tertiary">{breakdown}</p>}
          {practice.unavailable.length > 0 && (
            <p className="text-xs text-tertiary">
              {t('exam.review.practiceUnavailable', { count: practice.unavailable.length })}
            </p>
          )}
          {practice.capped && (
            <p className="text-xs text-tertiary">
              {t('exam.review.practiceCapped', {
                count: practice.cardIds.length,
                total: practice.total,
                limit: MAX_MISSED_PRACTICE_CARDS,
              })}
            </p>
          )}
        </div>
      )}

      <ExamAttemptInsights attemptId={attemptId} insights={{ timeUse, changes, trend, drill }} />

      <ExamDisputeSection attemptId={attemptId} questions={questions} />

      {review.sections.map((section) => (
        <section key={section.id} className="space-y-2">
          <ul className="space-y-2">
            {section.lines.map((line) => (
              <ReviewLineView key={line.cardId} line={line} index={++n} t={t} />
            ))}
          </ul>
        </section>
      ))}
    </Panel>
  )
}
