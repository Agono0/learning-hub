'use client'

/**
 * SessionReportPanel — unit C4 lane B: the report a long session lands in.
 *
 * The /sessions screen lists sessions; this card answers the two questions the
 * list cannot: how many minutes were actually spent (floored once, never
 * rounded up, AMB-1706), and which days those minutes belong to when a session
 * ran past midnight (AMB-1704). The same rows leave the app as a CSV a
 * spreadsheet opens and a JSON backup that merges by session id (AMB-906), both
 * generated locally.
 */
import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Download, FileJson, FileText } from 'lucide-react'
import {
  COUNTING_STATEMENT,
  longestSession,
  totalMinutes,
} from '@learning-hub/core/focus/long/honest-reporting'
import { crossedMidnight, splitAcrossDays } from '@learning-hub/core/focus/long/day-boundary'
import {
  type SessionRow,
  exportPlan,
  toCsv,
  toJson,
} from '@learning-hub/core/focus/session-journal-export'
import { en as LANE_EN } from '@learning-hub/core/i18n/catalogs/lanes/c4b-focus-long'
import { ar as LANE_AR } from '@learning-hub/core/i18n/catalogs/lanes/c4b-focus-long.ar'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppFormatters } from '@/lib/format'
import { apiGet } from '@/lib/transport'
import { Button, Callout, EmptyState, Skeleton } from '@/ui'
import { SectionHeader } from '@/components/ui/section-header'
import { createAppTranslator } from '@/lib/app-translator'
import './focus-lane-catalogs'

/** This lane's catalog, in both locales; see the note in LongSessionStudio. */
const LANE_CATALOGS = { en: LANE_EN, ar: LANE_AR }

interface FocusSessionRow {
  id: number
  startedAt: string
  endedAt: string | null
  plannedMinutes: number
  actualMinutes: number | null
  completed: boolean
  task: string | null
}

interface FocusResponse {
  sessions: FocusSessionRow[]
}

/** A local calendar day for an instant, in the reader's own zone. */
function localDay(ms: number, offsetMinutes: number): string {
  return new Date(ms + offsetMinutes * 60_000).toISOString().slice(0, 10)
}

export function SessionReportPanel() {
  const locale = useStoredSetting<string>('language.locale')
  const numerals = useStoredSetting<string>('language.numerals')
  const { t, dir } = useMemo(
    () => createAppTranslator(locale, numerals, { catalogs: LANE_CATALOGS, grouping: true }),
    [locale, numerals],
  )
  const fmt = useAppFormatters()
  const [saved, setSaved] = useState<'csv' | 'json' | null>(null)

  const query = useQuery({
    queryKey: ['focus-session-report'],
    queryFn: () => apiGet<FocusResponse>('/api/focus'),
  })

  const offsetMinutes = -new Date().getTimezoneOffset()
  const sessions = query.data?.sessions ?? []

  const rows: SessionRow[] = useMemo(
    () =>
      sessions.map((session) => ({
        sessionId: String(session.id),
        startedAtIso: session.startedAt,
        localDate: localDay(Date.parse(session.startedAt), offsetMinutes),
        minutes: Math.max(0, Math.round(session.actualMinutes ?? 0)),
        sceneName: null,
        taskTitle: session.task,
        endedEarly: !session.completed,
      })),
    [sessions, offsetMinutes],
  )

  const seconds = sessions.map((session) => Math.max(0, (session.actualMinutes ?? 0) * 60))
  const spentMinutes = totalMinutes(seconds)
  const longest = longestSession(
    sessions.map((session) => ({
      day: localDay(Date.parse(session.startedAt), offsetMinutes),
      seconds: Math.max(0, (session.actualMinutes ?? 0) * 60),
    })),
  )
  const plan = exportPlan(rows.length)

  /** Rows whose minutes land on more than one day. */
  const crossed = sessions
    .map((session) => {
      const startMs = Date.parse(session.startedAt)
      const endMs =
        session.endedAt !== null
          ? Date.parse(session.endedAt)
          : startMs + Math.max(0, session.actualMinutes ?? 0) * 60_000
      return { session, slices: splitAcrossDays(startMs, endMs, offsetMinutes) }
    })
    .filter((entry) => crossedMidnight(entry.slices))

  function download(name: string, body: string, type: string) {
    const blob = new Blob([body], { type })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = name
    anchor.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div dir={dir} className="panel space-y-3">
      <SectionHeader icon={FileText} title={t('c4b.long.report')} count={sessions.length} />

      {query.isLoading ? (
        <div className="space-y-2" aria-hidden>
          <Skeleton className="h-10" />
          <Skeleton className="h-10" />
        </div>
      ) : query.isError ? (
        <Callout tone="danger" title={t('c4b.long.report')}>
          {t('c4b.long.empty')}
        </Callout>
      ) : sessions.length === 0 ? (
        <EmptyState icon={<FileText className="h-6 w-6" aria-hidden />} title={t('c4b.long.empty')}>
          {t('c4b.long.subtitle')}
        </EmptyState>
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-xs uppercase tracking-wide text-tertiary">
                {t('c4b.long.actual')}
              </dt>
              <dd className="font-semibold text-strong">
                {t('c4b.long.minutes', { n: spentMinutes })}
              </dd>
            </div>
            {longest !== null && (
              <div>
                <dt className="text-xs uppercase tracking-wide text-tertiary">
                  {t('c4b.long.longest')}
                </dt>
                <dd className="font-semibold text-strong">
                  {t('c4b.long.dayRow', {
                    day: fmt.date(new Date(`${longest.day}T00:00:00`)),
                    minutes: longest.minutes,
                  })}
                </dd>
              </div>
            )}
          </dl>

          {crossed.length > 0 && (
            <div className="space-y-1">
              <p className="text-sm text-secondary">{t('c4b.long.crossed')}</p>
              <ul className="space-y-1 text-xs text-secondary">
                {crossed.map((entry) => (
                  <li key={entry.session.id}>
                    {entry.slices.map((slice) => (
                      <span key={slice.day} className="me-2 inline-block">
                        {t('c4b.long.dayRow', {
                          day: fmt.date(new Date(`${slice.day}T00:00:00`)),
                          minutes: slice.minutes,
                        })}
                      </span>
                    ))}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <p className="text-xs text-tertiary">{COUNTING_STATEMENT}</p>
          {plan.warnBeforeStarting && <Callout tone="warning">{t('c4b.long.exportWarn')}</Callout>}

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                download('focus-sessions.csv', toCsv(rows), 'text/csv;charset=utf-8')
                setSaved('csv')
              }}
            >
              <Download className="h-4 w-4" aria-hidden /> {t('c4b.long.exportCsv')}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                download(
                  'focus-sessions.json',
                  JSON.stringify(toJson(rows, []), null, 2),
                  'application/json',
                )
                setSaved('json')
              }}
            >
              <FileJson className="h-4 w-4" aria-hidden /> {t('c4b.long.exportJson')}
            </Button>
            {saved !== null && <span className="text-xs text-tertiary">{saved.toUpperCase()}</span>}
          </div>
        </>
      )}
    </div>
  )
}
