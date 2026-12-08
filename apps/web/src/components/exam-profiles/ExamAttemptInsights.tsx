'use client'

/**
 * What a closed sitting's own record says about it (spec 24/31 ARE-145,
 * ARE-407, ARE-409, ARE-146, ARE-408, ARE-316).
 *
 * Three things a learner can act on, in the order they ask them: where the
 * clock went, how the answers they changed ended, and whether this paper is
 * getting better. Then the action: a timed drill of the section that is costing
 * the most marks.
 *
 * Every number here comes from the sitting's stored record. Where the record
 * has nothing (a sitting saved before question times existed) the panel says so
 * instead of showing a zero, and the one claim the data cannot support - that a
 * change made an answer better - is never made.
 */
import { formatAppElapsed, formatAppPercent } from '@/lib/format'
import React, { useMemo, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import type {
  AnswerChangeSummary,
  AttemptTimeUse,
  AttemptTrend,
  QuestionTimeLine,
  SectionTimeLine,
  SectionTrend,
} from '@learning-hub/core/exam-profiles'
import { HubApiError, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { Button } from '@/ui/Button'
import { Callout } from '@/ui/Feedback'
import { Panel } from '@/ui/Panel'
import { MathText } from '@/ui/MathText'
import { plainMathText } from '@learning-hub/core/notation'
import { useAppTranslator } from '@/lib/use-app-translator'
import './exam-profiles-lane-catalogs'

type T = (key: string, vars?: Record<string, string | number>) => string

/** The pool a drill should draw on, and whether the sitting recorded one. */
export interface DrillInfo {
  poolDeckIds: number[] | null
}

export interface ReviewInsights {
  timeUse: AttemptTimeUse
  changes: AnswerChangeSummary
  trend: AttemptTrend
  drill: DrillInfo
}

interface DeckChoice {
  id: number
  name: string
}

interface DrillResponse {
  ok: true
  attempt: { id: number }
  plan: { sectionId: string; questionCount: number; minutes: number }
}

/** `m:ss` in the reader's digits: the shape is this surface's, the digits are the reader's. */
export function formatClock(ms: number): string {
  return formatAppElapsed(Math.max(0, Math.round(ms / 1000)), { padMinutes: false })
}

const percent = (fraction: number) => `${formatAppPercent(fraction)}`

/**
 * A change between two sittings, in percentage points. Never `%`: beside a
 * level such as `75%` a second `%` reads as a relative change, and this number
 * is not one.
 */
function signedPoints(delta: number): string {
  const points = Math.round(delta * 100)
  return points > 0 ? `+${points}` : `${points}`
}

/**
 * A number that has to keep its own order inside Arabic text. In an RTL line
 * the `+` of `+13` is a neutral character and is laid out on the far side of
 * the digits, so the run is wrapped in a bidi isolate (U+2066 … U+2069) and
 * read left-to-right wherever it sits.
 */
function isolateNumber(value: string): string {
  return `\u2066${value}\u2069`
}

/** What the pace flag says happened, never why it happened (ARE-145 rule 2). */
function paceLabel(section: SectionTimeLine, t: T): string {
  if (section.pace === 'rushed') return t('exam.insights.paceRushed')
  if (section.pace === 'stalled') return t('exam.insights.paceStalled')
  return '-'
}

/** One section's share of the clock, with the clock it had. */
function SectionTimeRow({ section, name, t }: { section: SectionTimeLine; name: string; t: T }) {
  return (
    <tr data-testid="exam-time-section" data-section={section.id}>
      <td className="py-1 pe-3" dir="auto">
        {name}
      </td>
      <td className="py-1 pe-3 tabular-nums">{formatClock(section.recordedMs)}</td>
      <td className="py-1 pe-3 tabular-nums">
        {section.averageMs === null ? '-' : formatClock(section.averageMs)}
      </td>
      <td className="py-1 pe-3 tabular-nums">
        <bdi dir="ltr">
          {section.timed}/{section.questions}
        </bdi>
      </td>
      <td className="py-1 pe-3 tabular-nums">
        {section.clockMs === null
          ? '-'
          : section.overrun
            ? t('exam.insights.sectionOverrun')
            : t('exam.insights.sectionWithin')}
      </td>
      <td className="py-1" data-testid="exam-time-pace">
        {paceLabel(section, t)}
      </td>
    </tr>
  )
}

function SlowestList({ slowest, t }: { slowest: QuestionTimeLine[]; t: T }) {
  if (slowest.length === 0) return null
  return (
    <div className="space-y-1">
      <p className="text-xs font-semibold text-secondary">{t('exam.insights.slowest')}</p>
      <ul className="space-y-1 text-sm">
        {slowest.slice(0, 3).map((line) => (
          <li key={line.cardId} className="flex items-start justify-between gap-3">
            {/* `<bdi>` isolates the question and takes its direction from the
                question itself, so an English question that quotes Arabic keeps
                its word order inside an Arabic page, and an Arabic one keeps
                its own inside an English page. */}
            <bdi className="min-w-0 truncate" title={plainMathText(line.prompt)}>
              <MathText text={line.prompt} />
            </bdi>
            <span className="shrink-0 tabular-nums text-secondary">
              {line.ms === null ? '-' : formatClock(line.ms)}
              {' · '}
              {line.excluded
                ? t('exam.review.late')
                : line.correct
                  ? t('exam.review.right')
                  : t('exam.review.wrong')}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Where the clock went: per section, then the slowest questions. */
export function TimeUsePanel({
  timeUse,
  t,
  arabicUi,
}: {
  timeUse: AttemptTimeUse
  t: T
  arabicUi: boolean
}) {
  if (!timeUse.recorded) {
    return (
      <Panel className="space-y-2 p-4" data-testid="exam-time-use">
        <h2 className="text-sm font-semibold">{t('exam.insights.timeTitle')}</h2>
        <p className="text-sm text-secondary">{t('exam.insights.timeMissing')}</p>
      </Panel>
    )
  }
  return (
    <Panel className="space-y-3 p-4" data-testid="exam-time-use">
      <h2 className="text-sm font-semibold">{t('exam.insights.timeTitle')}</h2>
      <p className="text-xs text-tertiary">
        {t('exam.insights.timeCovered', {
          timed: timeUse.timedQuestions,
          total: timeUse.totalQuestions,
          recorded: formatClock(timeUse.recordedMs),
          elapsed: timeUse.elapsedMs === null ? '-' : formatClock(timeUse.elapsedMs),
        })}
      </p>
      <ul className="space-y-3 sm:hidden" data-testid="exam-time-stacked">
        {timeUse.sections.map((section) => (
          <li key={section.id} className="space-y-1 border-t border-subtle pt-2 text-sm">
            <p className="font-medium" dir="auto">
              {arabicUi ? section.nameAr : section.nameEn}
            </p>
            <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-0.5 text-secondary">
              <dt>{t('exam.insights.time')}</dt>
              <dd className="text-end tabular-nums">{formatClock(section.recordedMs)}</dd>
              <dt>{t('exam.insights.perQuestion')}</dt>
              <dd className="text-end tabular-nums">
                {section.averageMs === null ? '-' : formatClock(section.averageMs)}
              </dd>
              <dt>{t('exam.insights.timed')}</dt>
              <dd className="text-end tabular-nums">
                <bdi dir="ltr">
                  {section.timed}/{section.questions}
                </bdi>
              </dd>
              <dt>{t('exam.insights.clock')}</dt>
              <dd className="text-end">
                {section.clockMs === null
                  ? '-'
                  : section.overrun
                    ? t('exam.insights.sectionOverrun')
                    : t('exam.insights.sectionWithin')}
              </dd>
              <dt>{t('exam.insights.pace')}</dt>
              <dd className="text-end">{paceLabel(section, t)}</dd>
            </dl>
          </li>
        ))}
      </ul>
      <div className="hidden overflow-x-auto sm:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-start text-xs text-tertiary">
              <th className="py-1 pe-3 text-start font-medium">{t('exam.insights.section')}</th>
              <th className="py-1 pe-3 text-start font-medium">{t('exam.insights.time')}</th>
              <th className="py-1 pe-3 text-start font-medium">{t('exam.insights.perQuestion')}</th>
              <th className="py-1 pe-3 text-start font-medium">{t('exam.insights.timed')}</th>
              <th className="py-1 pe-3 text-start font-medium">{t('exam.insights.clock')}</th>
              <th className="py-1 text-start font-medium">{t('exam.insights.pace')}</th>
            </tr>
          </thead>
          <tbody>
            {timeUse.sections.map((section) => (
              <SectionTimeRow
                key={section.id}
                section={section}
                name={arabicUi ? section.nameAr : section.nameEn}
                t={t}
              />
            ))}
          </tbody>
        </table>
      </div>
      <SlowestList slowest={timeUse.slowest} t={t} />
      <p className="text-xs text-tertiary">{t('exam.insights.timeCaveat')}</p>
    </Panel>
  )
}

/** How the answers the learner changed ended. */
export function ChangesPanel({ changes, t }: { changes: AnswerChangeSummary; t: T }) {
  return (
    <Panel className="space-y-2 p-4" data-testid="exam-answer-changes">
      <h2 className="text-sm font-semibold">{t('exam.insights.changesTitle')}</h2>
      {!changes.recorded ? (
        <p className="text-sm text-secondary">{t('exam.insights.changesMissing')}</p>
      ) : changes.changedAnswers === 0 ? (
        <p className="text-sm text-secondary">{t('exam.insights.changesNone')}</p>
      ) : (
        <>
          <p className="text-sm">
            {t('exam.insights.changesSummary', {
              count: changes.changedAnswers,
              right: changes.endedRight,
              wrong: changes.endedWrong,
            })}
          </p>
          <p className="text-xs text-tertiary">{t('exam.insights.changesLimit')}</p>
        </>
      )}
    </Panel>
  )
}

/** One section's latest result and how it moved. */
function TrendSectionRow({ section, name, t }: { section: SectionTrend; name: string; t: T }) {
  return (
    <tr data-testid="exam-trend-section" data-section={section.id}>
      <td className="py-1 pe-3">
        <bdi>{name}</bdi>
        {section.weakest && (
          <span className="ms-2 rounded-full border border-subtle px-1.5 py-0.5 text-11 font-normal text-tertiary">
            {t('exam.insights.weakest')}
          </span>
        )}
      </td>
      <td className="py-1 pe-3 tabular-nums">
        {section.latest === null ? '-' : isolateNumber(percent(section.latest))}
      </td>
      <td className="py-1 tabular-nums">
        {section.delta === null ? (
          t('exam.insights.trendNoDelta')
        ) : (
          <>
            {isolateNumber(signedPoints(section.delta))} {t('exam.insights.deltaUnit')}
          </>
        )}
      </td>
    </tr>
  )
}

/** This paper's sittings, oldest first, with the change since the one before. */
export function TrendPanel({
  trend,
  t,
  arabicUi,
}: {
  trend: AttemptTrend
  t: T
  arabicUi: boolean
}) {
  return (
    <Panel className="space-y-3 p-4" data-testid="exam-trend">
      <h2 className="text-sm font-semibold">{t('exam.insights.trendTitle')}</h2>
      {!trend.comparable ? (
        <p className="text-sm text-secondary">{t('exam.insights.trendFirst')}</p>
      ) : (
        <>
          <p className="text-sm" data-testid="exam-trend-overall">
            {trend.overallDelta === null
              ? // Two sittings can be compared before either has a score: the newer one may still be
                // ungraded, so `comparable` and a delta are not the same question. The section rows
                // answer a missing change with the same mark.
                t('exam.insights.trendNoDelta')
              : t('exam.insights.trendDelta', {
                  // The plural block needs the number itself: it picks the Arabic category and formats
                  // the digits, which a pre-formatted string cannot do. The sign `signedPoints` adds is
                  // the section rows' form, and a positive change reads the same without it here.
                  value: Math.round(trend.overallDelta * 100),
                  sittings: trend.points.length ?? 0,
                })}
          </p>
          <p className="text-xs text-tertiary">{t('exam.insights.trendBasis')}</p>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-start text-xs text-tertiary">
                <th className="py-1 pe-3 text-start font-medium">{t('exam.insights.section')}</th>
                <th className="py-1 pe-3 text-start font-medium">{t('exam.insights.now')}</th>
                <th className="py-1 text-start font-medium">{t('exam.insights.sinceLast')}</th>
              </tr>
            </thead>
            <tbody>
              {trend.sections.map((section) => (
                <TrendSectionRow
                  key={section.id}
                  section={section}
                  name={arabicUi ? section.nameAr : section.nameEn}
                  t={t}
                />
              ))}
            </tbody>
          </table>
        </>
      )}
      {trend.drillsExcluded > 0 && (
        <p className="text-xs text-tertiary">
          {t('exam.insights.trendDrills', { count: trend.drillsExcluded })}
        </p>
      )}
      {trend.timedPoints > 0 && trend.comparable && (
        <p className="text-xs text-tertiary">
          {t('exam.insights.trendTimed', { count: trend.timedPoints })}
        </p>
      )}
    </Panel>
  )
}

/**
 * The drill: one section again, on its own clock. The pool is the sitting's own
 * decks when it recorded them; otherwise the server refuses with the deck list
 * and the learner picks, because a deck is never chosen for them.
 */
/**
 * What the drill button sends, pulled out of the component so the payload is
 * testable without a browser. `deckIds` is omitted rather than sent empty: the
 * server reads a missing list as "choose for me" and an empty one as "no deck",
 * which are different requests.
 */
export function drillRequest(
  attemptId: number,
  input: { sectionId: string; deckIds?: number[] },
): {
  url: string
  method: 'POST'
  body: { fromAttemptId: number; sectionId: string; deckIds?: number[] }
} {
  return {
    url: '/api/exam-attempts/drill',
    method: 'POST',
    body: {
      fromAttemptId: attemptId,
      sectionId: input.sectionId,
      ...(input.deckIds && input.deckIds.length > 0 ? { deckIds: input.deckIds } : {}),
    },
  }
}

export function DrillPanel({
  attemptId,
  sections,
  t,
}: {
  attemptId: number
  sections: Array<{ id: string; name: string; questions: number }>
  t: T
}) {
  const router = useRouter()
  const [pending, setPending] = useState<string | null>(null)
  const [deckChoices, setDeckChoices] = useState<DeckChoice[] | null>(null)
  const [deckIds, setDeckIds] = useState<number[]>([])
  const [failed, setFailed] = useState(false)

  const drill = useMutation({
    mutationFn: (input: { sectionId: string; deckIds?: number[] }) => {
      const request = drillRequest(attemptId, input)
      return apiSend<DrillResponse>(request.url, request.method, request.body)
    },
    onSuccess: (res) => {
      router.push(`/exam-sim/sitting?attempt=${res.attempt.id}`)
    },
    onError: (err) => {
      if (err instanceof HubApiError && err.code === 'decks_required') {
        const detail = err.detail as { decks?: DeckChoice[] } | undefined
        setDeckChoices(detail?.decks ?? [])
        return
      }
      setFailed(true)
      setPending(null)
    },
  })

  const start = (sectionId: string, decks?: number[]) => {
    setFailed(false)
    setPending(sectionId)
    drill.mutate({ sectionId, ...(decks ? { deckIds: decks } : {}) })
  }

  const drillable = sections.filter((s) => s.questions > 0)
  if (drillable.length === 0) return null

  return (
    <Panel className="space-y-3 p-4" data-testid="exam-drill">
      <h2 className="text-sm font-semibold">{t('exam.insights.drillTitle')}</h2>
      <p className="text-sm text-secondary">{t('exam.insights.drillIntro')}</p>
      <div className="flex flex-wrap gap-2">
        {drillable.map((section) => (
          <Button
            key={section.id}
            variant="secondary"
            disabled={drill.isPending}
            onClick={() => start(section.id)}
          >
            {t('exam.insights.drillStart', { name: section.name })}
          </Button>
        ))}
      </div>
      {deckChoices !== null && (
        <div className="space-y-2 rounded-lg border border-subtle p-3">
          <p className="text-sm">{t('exam.insights.drillDeckPrompt')}</p>
          <ul className="space-y-1">
            {deckChoices.map((deck) => (
              <li key={deck.id}>
                <label className="flex items-center gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11">
                  <input
                    type="checkbox"
                    checked={deckIds.includes(deck.id)}
                    onChange={(e) =>
                      setDeckIds((prev) =>
                        e.target.checked ? [...prev, deck.id] : prev.filter((id) => id !== deck.id),
                      )
                    }
                  />
                  <span dir="auto">{deck.name}</span>
                </label>
              </li>
            ))}
          </ul>
          <Button
            disabled={deckIds.length === 0 || drill.isPending || pending === null}
            onClick={() => {
              if (pending !== null) start(pending, deckIds)
            }}
          >
            {t('exam.insights.drillGo')}
          </Button>
        </div>
      )}
      {failed && <Callout tone="warning">{t('exam.insights.drillFailed')}</Callout>}
    </Panel>
  )
}

/** The whole block, in the order a learner asks the questions. */
export function ExamAttemptInsights({
  attemptId,
  insights,
}: {
  attemptId: number
  insights: ReviewInsights
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const arabicUi = locale.startsWith('ar')
  const sections = useMemo(
    () =>
      insights.trend.sections.map((section) => ({
        id: section.id,
        name: arabicUi ? section.nameAr : section.nameEn,
        questions: insights.timeUse.sections.find((s) => s.id === section.id)?.questions ?? 0,
      })),
    [insights, arabicUi],
  )
  return (
    <div className="space-y-4">
      <TimeUsePanel timeUse={insights.timeUse} t={t} arabicUi={arabicUi} />
      <ChangesPanel changes={insights.changes} t={t} />
      <TrendPanel trend={insights.trend} t={t} arabicUi={arabicUi} />
      <DrillPanel attemptId={attemptId} sections={sections} t={t} />
    </div>
  )
}
