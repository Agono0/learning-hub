'use client'

import { formatAppPercent } from '@/lib/format'
import React, { useState } from 'react'
import type { Issue } from '@learning-hub/core/curriculum'
import {
  ruleInfo,
  type AlignmentMatrix,
  type CourseReport,
  type Finding,
  type FindingSeverity,
} from '@learning-hub/core/curriculum/authoring'
import { Badge, Button, Callout, EmptyState } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'

export const FINDINGS_SHOWN = 25

const SEVERITY_TONE: Record<FindingSeverity, 'warning' | 'accent' | 'neutral'> = {
  warning: 'warning',
  notice: 'accent',
  info: 'neutral',
}

export function ParseIssues({ errors }: { errors: Issue[] }) {
  const { t } = useAppTranslator()
  return (
    <Callout tone="danger" title={t('a14.hand.error.title')}>
      <ul className="list-disc ps-5" data-testid="course-issues">
        {errors.slice(0, 8).map((e, i) => (
          <li key={i}>
            {e.path ? `${e.path}: ` : ''}
            {e.message}
            {e.hint ? ` ${e.hint}` : ''}
          </li>
        ))}
      </ul>
      {errors.length > 8 && <p>{t('a14.hand.error.more', { count: errors.length - 8 })}</p>}
    </Callout>
  )
}

export function Disclaimer({ text }: { text: string }) {
  return (
    <p className="text-xs opacity-80" data-testid="disclaimer">
      {text}
    </p>
  )
}

export function FindingCard({
  finding,
  onIgnore,
}: {
  finding: Finding
  onIgnore?: (ruleId: string) => void
}) {
  const { t } = useAppTranslator()
  const title = ruleInfo(finding.ruleId)?.title ?? finding.ruleId
  return (
    <li className="rounded-[16px] border border-border-subtle p-3" data-testid="finding">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={SEVERITY_TONE[finding.severity]}>{finding.severity}</Badge>
        <code className="text-xs">{finding.ruleId}</code>
      </div>
      <p className="mt-1 text-sm font-medium">{finding.message}</p>
      <p className="mt-1 text-xs opacity-80">
        <span className="font-medium">{t('a14.report.where')}</span>{' '}
        <code className="break-all">{finding.path}</code>
      </p>
      <p className="text-xs opacity-80">
        <span className="font-medium">{t('a14.report.whatItSaw')}</span> {finding.evidence}
      </p>
      <p className="text-xs opacity-80">
        <span className="font-medium">{t('a14.report.falsePositive')}</span> {finding.falsePositive}
      </p>
      {finding.suggestion && (
        <p className="text-xs opacity-80">
          <span className="font-medium">{t('a14.report.try')}</span> {finding.suggestion}
        </p>
      )}
      {onIgnore && (
        <div className="mt-2">
          <Button
            variant="ghost"
            onClick={() => onIgnore(finding.ruleId)}
            aria-label={t('a14.report.hideRuleAria', { title })}
          >
            {t('a14.report.hideRule')}
          </Button>
        </div>
      )}
    </li>
  )
}

export function FindingList({
  findings,
  onIgnore,
  limit = FINDINGS_SHOWN,
}: {
  findings: Finding[]
  onIgnore?: (ruleId: string) => void
  limit?: number
}) {
  const { t } = useAppTranslator()
  const [all, setAll] = useState(false)
  if (findings.length === 0)
    return (
      <EmptyState title={t('a14.report.nothingFlagged')}>
        {t('a14.report.nothingFlaggedBody')}
      </EmptyState>
    )
  const shown = all ? findings : findings.slice(0, limit)
  return (
    <div>
      <ul className="space-y-2" data-testid="findings">
        {shown.map((f, i) => (
          <FindingCard key={`${f.ruleId}-${f.path}-${i}`} finding={f} onIgnore={onIgnore} />
        ))}
      </ul>
      {!all && findings.length > limit && (
        <div className="mt-2">
          <Button variant="secondary" onClick={() => setAll(true)}>
            {t('a14.report.showAll', { count: findings.length })}
          </Button>
        </div>
      )}
    </div>
  )
}

export function SummaryBadges({ report }: { report: CourseReport }) {
  const { t } = useAppTranslator()
  const s = report.summary
  return (
    <div className="flex flex-wrap items-center gap-2" data-testid="summary">
      <Badge tone="warning">
        {t('a14.report.severity.warning', { count: s.bySeverity.warning })}
      </Badge>
      <Badge tone="accent">
        {t('a14.report.severity.notice', { count: s.bySeverity.notice })}
      </Badge>
      <Badge>{t('a14.report.severity.info', { count: s.bySeverity.info })}</Badge>
      {report.ignoredCount > 0 && (
        <span className="text-xs opacity-80">
          {t('a14.report.ignoredHidden', { count: report.ignoredCount })}
        </span>
      )}
    </div>
  )
}

export function IgnoredRules({
  ignored,
  onRestore,
}: {
  ignored: readonly string[]
  onRestore: (ruleId: string) => void
}) {
  const { t } = useAppTranslator()
  if (ignored.length === 0) return null
  return (
    <div className="flex flex-wrap items-center gap-2" data-testid="ignored-rules">
      <span className="text-xs opacity-80">{t('a14.report.hiddenRules')}</span>
      {ignored.map((id) => (
        <Button
          key={id}
          variant="ghost"
          onClick={() => onRestore(id)}
          aria-label={t('a14.report.showRuleAria', { id })}
        >
          {t('a14.report.showRule', { id })}
        </Button>
      ))}
    </div>
  )
}

export function StatsLine({ report }: { report: CourseReport }) {
  const { t } = useAppTranslator()
  const s = report.stats
  return (
    <p className="text-sm" data-testid="stats">
      {t('a14.report.stats', {
        modules: s.modules,
        lessons: s.lessons,
        exercises: s.exercises,
        skills: s.skills,
        projects: s.projects,
      })}
    </p>
  )
}

const cellTone = (score: number, matched: boolean) =>
  matched ? (score >= 0.6 ? 'bg-emerald-500/30' : 'bg-violet-500/40') : 'bg-amber-500/30'

export function AlignmentTable({ matrix }: { matrix: AlignmentMatrix }) {
  const { t } = useAppTranslator()
  if (matrix.rows.length === 0) return <EmptyState title={t('a14.report.noLessons')} />
  return (
    <div className="overflow-x-auto" data-testid="alignment-table">
      <table className="w-full min-w-[480px] text-start text-xs">
        <caption className="sr-only">{t('a14.report.alignment.caption')}</caption>
        <thead>
          <tr>
            <th scope="col" className="p-1">
              {t('a14.report.col.objective')}
            </th>
            <th scope="col" className="p-1">
              {t('a14.report.col.level')}
            </th>
            <th scope="col" className="p-1">
              {t('a14.report.col.exercises')}
            </th>
            <th scope="col" className="p-1">
              {t('a14.report.col.exam')}
            </th>
          </tr>
        </thead>
        <tbody>
          {matrix.rows.map((r) => (
            <tr key={r.lessonSlug} className="border-t border-border-subtle align-top">
              <th scope="row" className="p-1 font-normal">
                <span className="block font-medium">{r.lessonSlug}</span>
                <span className="opacity-80">{r.objective}</span>
              </th>
              <td className="p-1">{r.level ?? t('a14.report.noVerb')}</td>
              <td className="p-1">
                {r.cells.length === 0 ? (
                  <span className="opacity-80">{t('a14.report.none')}</span>
                ) : (
                  <span className="flex flex-wrap gap-1">
                    {r.cells.map((c, i) => {
                      const score = formatAppPercent(c.score)
                      const cellTitle = c.matched
                        ? t('a14.report.matchedBy', { basis: c.basis })
                        : t('a14.report.noMatch')
                      const cellText = c.matched
                        ? t('a14.report.cell', { index: i + 1, score })
                        : t('a14.report.cellNoMatch', { index: i + 1, score })
                      return (
                        <span
                          key={c.exercisePath}
                          className={`rounded px-1 ${cellTone(c.score, c.matched)}`}
                          title={cellTitle}
                          data-testid={c.matched ? 'cell-matched' : 'cell-unmatched'}
                        >
                          {cellText}
                        </span>
                      )
                    })}
                  </span>
                )}
              </td>
              <td className="p-1">{r.examMatches.length}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function OutcomeTable({ matrix }: { matrix: AlignmentMatrix }) {
  const { t } = useAppTranslator()
  if (matrix.outcomes.length === 0)
    return <p className="text-sm opacity-80">{t('a14.report.noOutcomes')}</p>
  return (
    <ul className="space-y-2 text-sm" data-testid="outcomes">
      {matrix.outcomes.map((o) => {
        const lessons = o.lessons.map((l) => l.slug).join(', ')
        return (
          <li key={o.path} className="rounded-[16px] border border-border-subtle p-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={o.covered ? 'success' : 'warning'}>
                {o.covered ? t('a14.report.matched') : t('a14.report.noLesson')}
              </Badge>
              <span>{o.outcome}</span>
            </div>
            <p className="text-xs opacity-80">
              {o.lessons.length > 0 ? `${t('a14.report.lessonsList', { list: lessons })} ` : ''}
              {t('a14.report.examItems', { count: o.examMatches.length })}
            </p>
          </li>
        )
      })}
    </ul>
  )
}

export function LevelBars({ matrix }: { matrix: AlignmentMatrix }) {
  const entries = Object.entries(matrix.levelCounts)
  const max = Math.max(1, ...entries.map(([, n]) => n))
  return (
    <ul className="space-y-1 text-xs" data-testid="level-bars">
      {entries.map(([level, n]) => (
        <li key={level} className="flex items-center gap-2">
          <span className="w-24 shrink-0">{level}</span>
          <span
            className="h-2 rounded bg-violet-500/40"
            style={{ width: `${(n / max) * 100}%`, minWidth: n > 0 ? 6 : 0 }}
            aria-hidden="true"
          />
          <span>{n}</span>
        </li>
      ))}
    </ul>
  )
}

export function TimeTable({ report }: { report: CourseReport }) {
  const { t } = useAppTranslator()
  const { lessons, summary } = report.time
  return (
    <div data-testid="time-table">
      <p className="text-xs opacity-80">{t('a14.report.time.note')}</p>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full min-w-[360px] text-start text-xs">
          <thead>
            <tr>
              <th scope="col" className="p-1">
                {t('a14.report.col.lesson')}
              </th>
              <th scope="col" className="p-1">
                {t('a14.report.col.author')}
              </th>
              <th scope="col" className="p-1">
                {t('a14.report.col.reference')}
              </th>
              <th scope="col" className="p-1">
                {t('a14.report.col.ratio')}
              </th>
            </tr>
          </thead>
          <tbody>
            {lessons.map((l) => (
              <tr key={l.lessonSlug} className="border-t border-border-subtle">
                <th scope="row" className="p-1 font-normal">
                  {l.lessonSlug}
                </th>
                <td className="p-1">
                  {l.authorMinutes === undefined
                    ? t('a14.report.notSet')
                    : t('a14.report.minutes', { count: l.authorMinutes })}
                </td>
                <td className="p-1">{t('a14.report.minutes', { count: Math.round(l.referenceMinutes) })}</td>
                <td className="p-1">{l.ratio === undefined ? '' : t('a14.report.ratioValue', { ratio: l.ratio })}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs">
        {t('a14.report.time.total', {
          author: summary.authorMinutesTotal,
          withAuthor: summary.lessonsWithAuthorMinutes,
          lessons: summary.lessonCount,
          reference: summary.referenceMinutesTotal,
        })}
      </p>
    </div>
  )
}
