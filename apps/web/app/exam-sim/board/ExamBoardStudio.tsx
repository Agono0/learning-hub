'use client'

/**
 * /exam-sim/board: the teacher's board over a workspace's exams (spec 24.21
 * ARE-216, 24.26 ARE-248, ARE-249).
 *
 * One tile per exam with its open sittings, its grading queue depth and its
 * class average once enough sittings were scored; ungraded work first. Opening
 * a tile shows the per-question results: percent correct with the counts it
 * comes from, skips, average time, and the option split of choice questions.
 * Figures under the sample floor are stated as suppressed, never as numbers.
 *
 * A learner who reaches the page is refused by the route with a named code
 * (`capability_missing`); the page says so in words rather than showing an
 * empty board.
 */
import React, { useState } from 'react'
import { ChevronRight } from 'lucide-react'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import type { ItemAnalysis, ItemAnalysisQuestion } from '@learning-hub/core/exam-profiles'
import { CLASS_SAMPLE_MIN } from '@learning-hub/core/exam-profiles'
import { apiGet, HubApiError } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import { formatAppNumber } from '@/lib/format'
import { isolate } from '@learning-hub/core/i18n/isolate'
import { Button, Callout, EmptyState, PageHeader, Panel, ProgressBar, Skeleton } from '@/ui'
import '../exam-sim-lane-catalogs'

type T = (key: string, vars?: Record<string, string | number>) => string

export interface BoardExam {
  profile: {
    id: number
    nameEn: string
    nameAr: string
    language: string
    archivedAt: string | null
  }
  sittings: { total: number; open: number; closed: number; ungraded: number }
  meanScore: number | null
  scoredSittings: number
  latestClosedAt: string | null
}

export interface BoardResponse {
  workspaceId: string
  exams: BoardExam[]
}

export interface ItemsResponse {
  profile: { id: number; nameEn: string; nameAr: string; language: string }
  analysis: ItemAnalysis
}

const pct = (fraction: number | null): string =>
  fraction === null || !Number.isFinite(fraction) ? '—' : isolate(formatAppNumber(fraction, { style: 'percent', maximumFractionDigits: 0 }))

const examName = (p: { nameEn: string; nameAr: string }, arabic: boolean): string =>
  (arabic ? p.nameAr : p.nameEn) || p.nameEn || p.nameAr

const seconds = (ms: number | null): string => (ms === null ? '—' : `${Math.round(ms / 1000)}s`)

/** The tiles. Pure: everything arrives in `data`; `onOpen` is the only action. */
export function ExamBoardView({
  data,
  t,
  arabic = false,
  onOpen,
}: {
  data: BoardResponse
  t: T
  arabic?: boolean
  onOpen: (profileId: number) => void
}) {
  if (data.exams.length === 0) {
    return (
      <EmptyState title={t('exam.board.empty.title')} description={t('exam.board.empty.body')}>
        <Link href="/exam-sim/profiles" className="text-sm font-medium text-ac-text underline">
          {t('exam.board.empty.action')}
        </Link>
      </EmptyState>
    )
  }
  return (
    <ul className="space-y-3" data-testid="exam-board">
      {data.exams.map((exam) => (
        <li key={exam.profile.id}>
          <Panel className="space-y-2 p-4" data-testid={`exam-board-tile-${exam.profile.id}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                className="flex min-h-11 items-center gap-1 text-start font-medium text-strong underline"
                onClick={() => onOpen(exam.profile.id)}
              >
                {examName(exam.profile, arabic)}
                <ChevronRight
                  className="size-4 shrink-0 rtl:-scale-x-100"
                  aria-hidden
                  data-testid="exam-board-open-arrow"
                />
              </button>
              {exam.profile.archivedAt && (
                <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs text-faint dark:bg-neutral-800">
                  {t('exam.board.tile.archived')}
                </span>
              )}
            </div>
            {exam.sittings.total === 0 ? (
              <p className="text-sm text-tertiary">{t('exam.board.tile.none')}</p>
            ) : (
              <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-secondary">
                <li data-testid={`exam-board-open-${exam.profile.id}`}>
                  {t('exam.board.tile.open', { count: exam.sittings.open })}
                </li>
                <li data-testid={`exam-board-ungraded-${exam.profile.id}`}>
                  {t('exam.board.tile.ungraded', { count: exam.sittings.ungraded })}
                </li>
                <li>
                  {exam.meanScore === null
                    ? t('exam.board.tile.meanSuppressed', { min: CLASS_SAMPLE_MIN })
                    : t('exam.board.tile.mean', { score: pct(exam.meanScore) })}
                </li>
              </ul>
            )}
          </Panel>
        </li>
      ))}
    </ul>
  )
}

function QuestionRow({ q, t }: { q: ItemAnalysisQuestion; t: T }) {
  return (
    <>
      <tr data-testid={`exam-items-q-${q.cardId}`}>
        <th scope="row" className="py-2 pe-3 text-start font-medium">
          {q.prompt || '—'}
        </th>
        <td className="py-2 pe-3 text-end tabular-nums">{q.asked}</td>
        <td className="py-2 pe-3 text-end tabular-nums">{q.answered}</td>
        <td className="py-2 pe-3 text-end tabular-nums">{q.skipped}</td>
        <td className="py-2 pe-3">
          {q.suppressed || q.percentCorrect === null ? (
            <span className="text-xs text-tertiary">{t('exam.items.lowSample')}</span>
          ) : (
            <span className="flex items-center gap-2">
              <ProgressBar value={q.percentCorrect} className="w-12" label={q.prompt} />
              <span className="tabular-nums" dir="ltr">
                {pct(q.percentCorrect)} ({q.correct}/{q.answered})
              </span>
            </span>
          )}
        </td>
        <td className="py-2 text-end tabular-nums">{seconds(q.averageMs)}</td>
      </tr>
      {q.options && !q.suppressed && (
        <tr data-testid={`exam-items-options-${q.cardId}`}>
          <td colSpan={6} className="pb-2 ps-4 text-xs text-secondary">
            <ul className="space-y-0.5">
              {q.options.map((o) => (
                <li key={o.optionIndex} dir="auto">
                  {o.text}: {o.picks} ({pct(o.rate)}){o.isKey ? ` · ${t('exam.items.key')}` : ''}
                  {o.dead ? ` · ${t('exam.items.dead')}` : ''}
                </li>
              ))}
            </ul>
          </td>
        </tr>
      )}
    </>
  )
}

/** One exam's per-question results. Pure. */
export function ItemAnalysisView({ data, t }: { data: ItemAnalysis; t: T }) {
  return (
    <div className="space-y-3" data-testid="exam-items">
      <p className="text-sm text-tertiary">{t('exam.items.hint')}</p>
      {data.suppressed && (
        <Callout tone="accent">
          <p>{t('exam.items.suppressed', { count: data.sittings, min: CLASS_SAMPLE_MIN })}</p>
        </Callout>
      )}
      {data.drillsExcluded > 0 && (
        <p className="text-xs text-tertiary">
          {t('exam.items.drills', { count: data.drillsExcluded })}
        </p>
      )}
      {data.questions.length === 0 ? (
        <p className="text-sm text-tertiary">{t('exam.items.none')}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-tertiary">
                <th scope="col" className="pe-3 text-start">
                  {t('exam.items.question')}
                </th>
                <th scope="col" className="pe-3 text-end">
                  {t('exam.items.asked')}
                </th>
                <th scope="col" className="pe-3 text-end">
                  {t('exam.items.answered')}
                </th>
                <th scope="col" className="pe-3 text-end">
                  {t('exam.items.skipped')}
                </th>
                <th scope="col" className="pe-3 text-start">
                  {t('exam.items.accuracy')}
                </th>
                <th scope="col" className="text-end">
                  {t('exam.items.avgTime')}
                </th>
              </tr>
            </thead>
            <tbody>
              {data.questions.map((q) => (
                <QuestionRow key={`${q.sectionId}:${q.cardId}`} q={q} t={t} />
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-xs text-tertiary">{t('exam.items.sittings', { count: data.sittings })}</p>
    </div>
  )
}

export function ExamBoardStudio() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const arabic = locale.startsWith('ar')
  const [openId, setOpenId] = useState<number | null>(null)
  const boardQ = useQuery({
    queryKey: ['exam-board'],
    queryFn: () => apiGet<BoardResponse>('/api/exams/board'),
    refetchOnWindowFocus: false,
    retry: false,
  })
  const itemsQ = useQuery({
    queryKey: ['exam-board-items', openId],
    queryFn: () => apiGet<ItemsResponse>(`/api/exams/board?profileId=${openId}`),
    enabled: openId !== null,
    refetchOnWindowFocus: false,
  })
  const frame = (child: React.ReactNode) => (
    <div className="container max-w-3xl space-y-4 py-6">
      <PageHeader title={t('exam.board.title')} subtitle={t('exam.board.subtitle')} />
      {child}
    </div>
  )
  if (boardQ.isLoading) return frame(<Skeleton className="h-40" />)
  if (boardQ.error instanceof HubApiError && boardQ.error.code === 'capability_missing') {
    return frame(
      <EmptyState
        title={t('exam.board.refused.title')}
        description={t('exam.board.refused.body')}
      />,
    )
  }
  if (boardQ.isError || !boardQ.data) {
    return frame(
      <div className="space-y-3">
        <Callout tone="warning">{t('exam.board.failed')}</Callout>
        <Button variant="ghost" onClick={() => void boardQ.refetch()}>
          {t('exam.common.retry')}
        </Button>
      </div>,
    )
  }
  if (openId !== null) {
    const exam = boardQ.data.exams.find((e) => e.profile.id === openId)
    return frame(
      <div className="space-y-4">
        <button
          type="button"
          className="min-h-11 text-sm font-medium text-ac-text underline"
          onClick={() => setOpenId(null)}
        >
          {t('exam.board.back')}
        </button>
        <h2 className="text-base font-semibold">
          {exam ? examName(exam.profile, arabic) : ''} · {t('exam.items.title')}
        </h2>
        {itemsQ.isLoading && <Skeleton className="h-40" />}
        {itemsQ.isError && (
          <div className="space-y-3">
            <Callout tone="warning">{t('exam.items.failed')}</Callout>
            <Button variant="ghost" onClick={() => void itemsQ.refetch()}>
              {t('exam.common.retry')}
            </Button>
          </div>
        )}
        {itemsQ.data && <ItemAnalysisView data={itemsQ.data.analysis} t={t} />}
      </div>,
    )
  }
  return frame(<ExamBoardView data={boardQ.data} t={t} arabic={arabic} onOpen={setOpenId} />)
}
