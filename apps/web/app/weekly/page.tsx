'use client'

/**
 * Weekly Review — the AI-optional weekly report.
 * Tiles, 7-day retention/volume trend, weakest cards, due forecast and the
 * coach suggestions: AI when a provider is configured, a deterministic manual
 * summary otherwise, plus the prompt-transport envelope (copy into any
 * chatbot → paste the reply → validated via /api/ai/transport).
 */
import { formatAppPercent } from '@/lib/format'
import { useState } from 'react'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import { useMutation, useQuery } from '@tanstack/react-query'
import { apiGet, apiSend } from '@/lib/transport'
import {
  BarChart3,
  Bot,
  Check,
  ClipboardCopy,
  ClipboardPaste,
  Flame,
  Sparkles,
  Timer,
  TrendingDown,
  Zap,
} from 'lucide-react'
import { PageHeader, StatCard, Skeleton } from '@/ui'
import { LoadFailure } from '@/ui/LoadFailure'
import { SectionHeader } from '@/components/ui/section-header'
import { useGsapCountUp } from '@/lib/useGsapCountUp'
import { reportWriteFailure } from '@/lib/write-failure'
import { MotionSurface } from '@/motion'
import { useAppTranslator } from '@/lib/use-app-translator'

interface WeeklyResponse {
  metrics: {
    weekStart: string
    weekEnd: string
    days: { date: string; reviews: number; correct: number; xp: number; focusMinutes: number }[]
    totals: { reviews: number; correct: number; xp: number; focusMinutes: number }
    trueRetention: { total: number; retained: number; rate: number | null; pct: number | null }
    streak: {
      current: number
      best: number
      freezes: number
      weekendAmulet: boolean
      lastActiveDate: string | null
      daysActive: number
      daysMissed: number
      atRisk: boolean
    }
    weakestCards: {
      id: number
      label: string
      retrievability: number | null
      lapses: number
      difficulty: number | null
      due: string
    }[]
    forecast: { date: string; count: number }[]
    upcomingTotal: number
    calibration: {
      n: number
      predictedAvg: number | null
      actualAvg: number | null
      delta: number | null
    }
  }
  weakestCards: WeeklyResponse['metrics']['weakestCards']
  forecast: WeeklyResponse['metrics']['forecast']
  suggestions: {
    mode: 'ai' | 'manual'
    suggestions: { title: string; evidence: string; action: string }[]
    envelope?: { v: number; feature: string; system: string; prompt: string; schema?: string }
    error?: string
  }
}

function pct(x: number | null): string {
  return x == null ? '—' : `${formatAppPercent(x)}`
}

function dayLabel(date: string): string {
  // weekday short name in the user's locale, from the YYYY-MM-DD key
  return (
    formatMoment(date + 'T00:00:00Z', currentAppLocale(), 'date', {
      format: {
        weekday: 'short',
        timeZone: 'UTC',
        year: undefined,
        month: undefined,
        day: undefined,
      },
    }) ?? ''
  )
}

const TILES: Record<string, typeof Zap> = {
  reviews: Zap,
  retention: TrendingDown,
  focus: Timer,
  xp: Sparkles,
  streak: Flame,
  upcoming: BarChart3,
}

/**
 * One weekly metric tile (kit `StatCard`). Numeric values mount through
 * {@link useGsapCountUp} — the per-page motion mandate — rewriting the number
 * in a client effect; SSR and the integration tests keep the static value.
 * Non-numeric values ("—" while loading) render as-is and skip the tween.
 */
function StatTile({
  k,
  label,
  value,
  sub,
  danger,
}: {
  k: keyof typeof TILES
  label: string
  value: number | string
  sub: string
  danger?: boolean
}) {
  const Icon = TILES[k]!
  const isNum = typeof value === 'number'
  const valueRef = useGsapCountUp(isNum ? value : 0)
  return (
    <StatCard
      variant="standard"
      className={danger ? 'ring-1 ring-amber-500/60' : undefined}
      accent={danger ? 'amber' : 'indigo'}
      icon={<Icon aria-hidden className="h-4 w-4" />}
      label={label}
      hint={sub || undefined}
      value={isNum ? <span ref={valueRef}>{value}</span> : value}
    />
  )
}

export default function WeeklyPage() {
  const { t } = useAppTranslator()
  const q = useQuery({
    queryKey: ['weekly'],
    queryFn: () => apiGet<WeeklyResponse>(`/api/weekly?tzOffset=${new Date().getTimezoneOffset()}`),
  })
  const m = q.data?.metrics
  const s = q.data?.suggestions

  // prompt-transport: paste the chatbot reply back in manual mode
  const [pasted, setPasted] = useState('')
  const [copied, setCopied] = useState(false)
  const [transport, setTransport] = useState<{
    ok: boolean
    suggestions?: WeeklyResponse['suggestions']['suggestions']
    error?: string
  } | null>(null)
  const validate = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.weeklyReview'),
    mutationFn: async (result: string) =>
      apiSend<{
        ok: boolean
        data?: { suggestions: WeeklyResponse['suggestions']['suggestions'] }
        error?: string
      }>('/api/ai/transport', 'POST', { feature: 'coach', result }),
    onSuccess: (r) =>
      setTransport(
        r.ok
          ? // Three outcomes, not two: a reply that listed no suggestions is not the same as a
            // reply that carried no suggestions list at all, and the second used to crash the map.
            { ok: true, suggestions: r.data ? (r.data.suggestions ?? []) : undefined }
          : { ok: false, error: r.error },
      ),
  })

  const dayMax = Math.max(1, ...(m?.days ?? []).map((d) => d.reviews))
  const forecastMax = Math.max(1, ...(m?.forecast ?? []).map((f) => f.count))

  return (
    <MotionSurface id="weekly.page" as="div" className="space-y-5">
      <PageHeader
        icon={<BarChart3 className="h-6 w-6 text-indigo-400" />}
        title={t('s4l.weekly.01')}
        subtitle={
          m
            ? t('s4l.weekly.range', { days: 7, start: m.weekStart, end: m.weekEnd })
            : q.isError
              ? t('s4l.weekly.rangeShort', { n: 7 })
              : t('s4l.weekly.loading')
        }
      />

      {q.isError ? (
        <LoadFailure error={q.error} what="failure.what.week" onRetry={() => void q.refetch()} />
      ) : null}

      {/* metric tiles */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          {
            k: 'reviews' as const,
            label: t('s4l.weekly.07'),
            value: m?.totals.reviews ?? '—',
            sub: m ? t('s4l.weekly.passed', { n: m.totals.correct }) : '',
          },
          {
            k: 'retention' as const,
            label: t('s4l.weekly.08'),
            value: m?.trueRetention.pct != null ? `${m.trueRetention.pct}%` : '—',
            sub: t('s4l.weekly.mature', { target: 90, n: m?.trueRetention.total ?? 0 }),
          },
          {
            k: 'focus' as const,
            label: t('s4l.weekly.09'),
            value: m?.totals.focusMinutes ?? '—',
            sub: t('s4l.weekly.10'),
          },
          {
            k: 'xp' as const,
            label: t('s4l.weekly.11'),
            value: m?.totals.xp ?? '—',
            sub: t('s4l.weekly.12'),
          },
          {
            k: 'streak' as const,
            label: t('s4l.weekly.13'),
            value: m ? m.streak.current : '—',
            sub: m
              ? `${t('s4l.weekly.streak', { best: m.streak.best, freezes: m.streak.freezes })}${m.streak.atRisk ? t('s4l.weekly.atRisk') : ''}`
              : '',
          },
          {
            k: 'upcoming' as const,
            label: t('s4l.weekly.14', { days: 7 }),
            value: m?.upcomingTotal ?? '—',
            sub: t('s4l.weekly.15'),
          },
        ].map((t) => {
          const danger = t.k === 'streak' && m?.streak.atRisk
          return (
            <StatTile
              key={t.k}
              k={t.k}
              label={t.label}
              value={t.value}
              sub={t.sub}
              danger={danger}
            />
          )
        })}
      </div>

      {/* retention / volume trend */}
      <div className="panel space-y-2">
        <p className="label">{t('s4l.weekly.16')}</p>
        {q.isLoading ? (
          <Skeleton className="h-24 w-full" aria-hidden />
        ) : (
          <>
            <div className="flex h-24 items-end gap-1">
              {(m?.days ?? []).map((d) => (
                <div
                  key={d.date}
                  className="group relative flex-1"
                  title={t('s4l.weekly.dayTip', {
                    date: d.date,
                    reviews: d.reviews,
                    correct: d.correct,
                  })}
                >
                  <div
                    className={`w-full rounded-t-sm ${d.reviews > 0 && d.correct / d.reviews >= 0.9 ? 'bg-emerald-500' : d.reviews > 0 ? 'bg-indigo-500' : 'bg-neutral-200 dark:bg-(--hub-border)'}`}
                    style={{ height: `${Math.max(4, (d.reviews / dayMax) * 100)}%` }}
                  />
                </div>
              ))}
            </div>
            <div className="flex justify-between text-xs text-faint">
              {(m?.days ?? []).map((d) => (
                <span key={d.date}>{dayLabel(d.date)}</span>
              ))}
            </div>
          </>
        )}
        <div className="scroll-x">
          <table className="w-full text-start text-xs">
            <thead className="text-tertiary">
              <tr>
                <th className="py-1 pe-3">{t('s4l.weekly.17')}</th>
                <th className="py-1 pe-3">{t('s4l.weekly.18')}</th>
                <th className="py-1 pe-3">{t('s4l.weekly.19')}</th>
                <th className="py-1 pe-3">{t('s4l.weekly.20')}</th>
                <th className="py-1 pe-3">xp</th>
                <th className="py-1">{t('s4l.weekly.21')}</th>
              </tr>
            </thead>
            <tbody className="text-secondary">
              {(m?.days ?? []).map((d) => (
                <tr key={d.date} className="border-t border-neutral-200 dark:border-(--hub-border)">
                  <td className="py-1.5 pe-3">
                    {d.date} ({dayLabel(d.date)})
                  </td>
                  <td className="py-1.5 pe-3 tabular-nums">{d.reviews}</td>
                  <td className="py-1.5 pe-3 tabular-nums">{d.correct}</td>
                  <td className="py-1.5 pe-3 tabular-nums">
                    {d.reviews === 0 ? '—' : pct(d.correct / d.reviews)}
                  </td>
                  <td className="py-1.5 pe-3 tabular-nums">{d.xp}</td>
                  <td className="py-1.5 tabular-nums">{d.focusMinutes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-tertiary">{t('s4l.weekly.22')}</p>
      </div>

      {/* weakest cards */}
      <div className="panel space-y-2">
        <SectionHeader
          icon={TrendingDown}
          title={t('s4l.weekly.02')}
          action={<span className="text-xs normal-case text-faint">{t('s4l.weekly.23')}</span>}
        />
        {(m?.weakestCards.length ?? 0) === 0 ? (
          <p className="text-sm text-tertiary">{t('s4l.weekly.24')}</p>
        ) : (
          <ul className="space-y-1.5">
            {m?.weakestCards.map((w) => (
              <li key={w.id} className="flex items-center gap-2 text-sm">
                <span className="w-10 shrink-0 rounded bg-neutral-200 px-1 text-center text-xs font-semibold tabular-nums text-danger-text dark:bg-(--hub-border)">
                  {pct(w.retrievability)}
                </span>
                <span className="min-w-0 flex-1 truncate" title={w.label}>
                  {w.label || `card #${w.id}`}
                </span>
                <span className="shrink-0 text-xs text-tertiary tabular-nums">
                  {t('s4n.weekly.lapses', {
                    n: w.lapses,
                    d: w.difficulty == null ? '—' : Math.round(w.difficulty),
                  })}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* 7-day due forecast */}
      <div className="panel space-y-2">
        <SectionHeader
          icon={BarChart3}
          title={t('s4l.weekly.03')}
          action={<span className="text-xs normal-case text-faint">{t('s4l.weekly.25')}</span>}
        />
        <div className="flex h-24 items-end gap-1">
          {(m?.forecast ?? []).map((f) => (
            <div
              key={f.date}
              className="group relative flex-1"
              title={t('s4l.weekly.dueTip', { date: f.date, count: f.count })}
            >
              <div
                className={`w-full rounded-t-sm ${f.date === m?.forecast[0]?.date ? 'bg-amber-500' : 'bg-indigo-500'}`}
                style={{ height: `${Math.max(4, (f.count / forecastMax) * 100)}%` }}
              />
            </div>
          ))}
        </div>
        <div className="flex justify-between text-xs text-faint">
          <span>{t('s4l.weekly.26')}</span>
          <span>{t('s4n.weekly.d3')}</span>
          <span>{t('s4n.weekly.d6')}</span>
        </div>
      </div>

      {/* suggestions: AI or manual, plus the prompt-transport envelope */}
      <div className="panel space-y-3">
        <SectionHeader
          icon={Bot}
          title={t('s4l.weekly.04')}
          action={
            s ? (
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-semibold uppercase tracking-wide ${
                  s.mode === 'ai' ? 'bg-indigo-500/15 text-ac-text' : 'bg-neutral-500/15 text-faint'
                }`}
              >
                {s.mode === 'ai' ? t('s4l.weekly.ai') : t('s4l.weekly.manual')}
              </span>
            ) : undefined
          }
        />
        {s?.error && (
          <p dir="auto" className="text-xs text-status-warning-text">
            {s.error}
          </p>
        )}
        {q.isLoading && <p className="text-sm text-tertiary">{t('s4l.weekly.27')}</p>}
        {(transport?.ok ? (transport.suggestions ?? []) : (s?.suggestions ?? [])).map((sug, i) => (
          <div
            key={i}
            className={`rounded-lg border p-3 text-sm ${transport?.ok ? 'border-emerald-500/40 bg-emerald-500/5' : 'border-neutral-200 dark:border-(--hub-border)'}`}
          >
            <p className="font-medium">{sug.title}</p>
            <p className="mt-1 text-xs text-tertiary">{sug.evidence}</p>
            <p className="mt-1 text-xs text-secondary">{sug.action}</p>
          </div>
        ))}
        {transport?.ok === false && (
          <p dir="auto" className="text-xs text-status-warning-text">
            {transport.error}
          </p>
        )}
        {transport?.ok && transport.suggestions === undefined ? (
          <p dir="auto" className="text-xs text-status-warning-text">
            {t('s4l.weekly.transportMissing')}
          </p>
        ) : null}
        {transport?.ok &&
        transport.suggestions !== undefined &&
        transport.suggestions.length === 0 ? (
          <p dir="auto" className="text-xs text-tertiary">
            {t('s4l.weekly.transportEmpty')}
          </p>
        ) : null}

        {/* prompt transport: only shown in manual mode — copy envelope, paste the reply back */}
        {s?.mode === 'manual' && s.envelope && (
          <div className="space-y-2 rounded-lg border border-dashed border-neutral-300 p-3 dark:border-(--hub-border-strong)">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-faint">{t('s4l.weekly.28')}</span>
              <button
                className="btn-ghost text-xs"
                onClick={() => {
                  void navigator.clipboard
                    ?.writeText(JSON.stringify(s.envelope, null, 2))
                    .then(() => {
                      setCopied(true)
                      setTimeout(() => setCopied(false), 1500)
                    })
                }}
                title={t('s4l.weekly.05')}
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-status-success-text" />
                ) : (
                  <ClipboardCopy className="h-3.5 w-3.5" />
                )}
                {t('s4l.weekly.copyEnvelope')}
              </button>
            </div>
            <pre className="max-h-40 overflow-y-auto rounded bg-neutral-100 p-2 text-xs whitespace-pre-wrap text-tertiary dark:bg-(--hub-sunken) dark:text-secondary">
              {s.envelope.system}
              {'\n\n── user ──\n'}
              {s.envelope.prompt}
            </pre>
            {s.envelope.schema && (
              <p className="text-xs text-tertiary">
                {t('s4l.weekly.29')} <code>{s.envelope.schema}</code>
              </p>
            )}
            <label className="text-xs font-medium text-faint" htmlFor="weekly-pasted-reply">
              {t('s4l.weekly.pasteLabel')}
            </label>
            <textarea
              id="weekly-pasted-reply"
              className="input min-h-20 text-xs"
              placeholder={t('s4l.weekly.06')}
              value={pasted}
              onChange={(e) => setPasted(e.target.value)}
            />
            <div className="flex items-center gap-2">
              <button
                className="btn text-xs"
                disabled={!pasted.trim() || validate.isPending}
                onClick={() => validate.mutate(pasted)}
              >
                <ClipboardPaste className="h-3.5 w-3.5" />{' '}
                {validate.isPending ? t('s4n.weekly.validating') : t('s4n.weekly.validate')}
              </button>
              <span className="text-xs text-tertiary">{t('s4l.weekly.validateHint')}</span>
            </div>
          </div>
        )}
      </div>
    </MotionSurface>
  )
}
