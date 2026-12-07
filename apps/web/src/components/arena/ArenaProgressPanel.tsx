'use client'

/**
 * ArenaProgressPanel — local practice rank and a run-activity heatmap.
 *
 * Reads /api/arena/progress. The rank is a personal practice ladder (points
 * come from correct retrieval, not combat score); the heatmap shows which
 * days you actually practiced. Neither is a competitive ranking and neither
 * affects coins or scheduling.
 */
import { formatAppPercent } from '@/lib/format'
import { useCallback, useEffect, useState } from 'react'
import { Medal } from 'lucide-react'
import type { Translator } from '@learning-hub/core/i18n'
import { Badge, Panel, ProgressBar, Skeleton } from '@/ui'
import { createAppTranslator } from '@/lib/app-translator'
import { apiGet } from '@/lib/transport'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { useAppTranslator } from '@/lib/use-app-translator'

export interface BestEntry {
  runId: number
  value: number
}

export interface ProgressPayload {
  bests?: {
    bestScore: BestEntry | null
    bestCombo: BestEntry | null
    bestAccuracy: BestEntry | null
    fastestPerCard: BestEntry | null
    longestWinStreak: number
  }
  pace?: { sampleRuns: number; medianMsPerCard: number | null }
  rank: {
    points: number
    tier: { key: string; name: string; min: number }
    next: { key: string; name: string; min: number } | null
    intoTier: number
    tierSpan: number
    progressPct: number
  }
  heatmap: {
    days: Array<{ date: string; runs: number; level: 0 | 1 | 2 | 3 | 4 }>
    totalRuns: number
    activeDays: number
    currentStreak: number
    longestStreak: number
    busiestDay: { date: string; runs: number } | null
  }
}

const LEVEL_CLASS: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'bg-neutral-200 dark:bg-(--hub-border)',
  1: 'bg-indigo-500/25',
  2: 'bg-indigo-500/50',
  3: 'bg-indigo-500/75',
  4: 'bg-indigo-500',
}

/** Personal-best chips as label/value pairs, skipping records not set yet. */
export function bestsLines(
  bests: NonNullable<ProgressPayload['bests']>,
  t: Translator = createAppTranslator('en', 'latn'),
): Array<[string, string]> {
  const out: Array<[string, string]> = []
  if (bests.bestScore) out.push([t.t('arena.progress.bestScore'), String(bests.bestScore.value)])
  if (bests.bestCombo) out.push([t.t('arena.progress.bestCombo'), String(bests.bestCombo.value)])
  if (bests.bestAccuracy)
    out.push([t.t('arena.progress.bestAccuracy'), `${formatAppPercent(bests.bestAccuracy.value)}`])
  if (bests.fastestPerCard) {
    out.push([
      t.t('arena.progress.fastestPace'),
      t.t('arena.progress.perCard', { seconds: bests.fastestPerCard.value / 1000 }),
    ])
  }
  if (bests.longestWinStreak > 0)
    out.push([t.t('arena.progress.winStreak'), String(bests.longestWinStreak)])
  return out
}

/**
 * A tier's name in the reader's language. The ladder's words are the product's, not the player's,
 * so they come from the lane; a tier the catalogue does not know yet keeps the server's label
 * rather than showing a key.
 */
export function tierLabel(
  tier: { key: string; name: string },
  t: Translator = createAppTranslator('en', 'latn'),
): string {
  const key = `arena.progress.tier.${tier.key}`
  return t.has(key) ? t.t(key) : tier.name
}

/** One-line rank caption: what is left to the next tier, or that the ladder is topped. */
export function rankCaption(
  rank: ProgressPayload['rank'],
  t: Translator = createAppTranslator('en', 'latn'),
): string {
  if (!rank.next) return t.t('arena.progress.captionTop', { points: rank.points })
  const left = rank.next.min - rank.points
  return t.t('arena.progress.captionNext', {
    points: rank.points,
    left,
    tier: tierLabel(rank.next, t),
  })
}

/** Pad the oldest-first day list so the first column starts on Monday (UTC). */
export function heatmapWeeks(
  days: ProgressPayload['heatmap']['days'],
): Array<Array<ProgressPayload['heatmap']['days'][number] | null>> {
  if (days.length === 0) return []
  const first = new Date(`${days[0]!.date}T00:00:00.000Z`)
  const lead = (first.getUTCDay() + 6) % 7
  const cells: Array<ProgressPayload['heatmap']['days'][number] | null> = [
    ...Array.from({ length: lead }, () => null),
    ...days,
  ]
  const weeks: (typeof cells)[] = []
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7))
  return weeks
}

export function ArenaProgressPanel({ refreshKey }: { refreshKey?: unknown }): React.ReactElement {
  const t = useAppTranslator()
  const [data, setData] = useState<ProgressPayload | null>(null)
  // A read that failed is not an empty panel. It used to draw nothing at all: the rank, the streak
  // and the heatmap simply were not there, with no sentence and no way to ask again (#2854 class A).
  const [failure, setFailure] = useState<unknown>(null)

  // The retry calls this directly. A counter in the effect's dependencies was a dependency the
  // effect never read, which the hooks gate reports as "more dependencies than necessary".
  const load = useCallback(async () => {
    setFailure(null)
    try {
      setData(
        await apiGet<ProgressPayload>('/api/arena/progress', {
          days: 84,
          tzOffset: new Date().getTimezoneOffset(),
        }),
      )
    } catch (error) {
      setFailure(error)
    }
  }, [])

  useEffect(() => {
    // the prop is the trigger: a new value re-runs this read
    void refreshKey
    void load()
  }, [refreshKey, load])

  if (failure !== null) {
    return (
      <LocalizedLoadFailure
        error={failure}
        what={t.t('arena.progress.title')}
        onRetry={() => void load()}
      />
    )
  }
  if (!data) return <Skeleton className="h-28 w-full" />

  const weeks = heatmapWeeks(data.heatmap.days)

  return (
    <Panel data-testid="arena-progress">
      <div className="flex flex-wrap items-center gap-2">
        <Medal className="h-4 w-4 text-faint" aria-hidden="true" />
        <h3 className="text-sm font-semibold">{t.t('arena.progress.title')}</h3>
        <Badge tone="accent">
          <span data-testid="arena-rank-name">{tierLabel(data.rank.tier, t)}</span>
        </Badge>
        <span className="text-xs text-faint" data-testid="arena-rank-caption">
          {rankCaption(data.rank, t)}
        </span>
      </div>
      <div className="mt-2">
        <ProgressBar percent={data.rank.progressPct} label={t.t('arena.progress.progressLabel')} />
      </div>

      {data.bests && bestsLines(data.bests, t).length > 0 ? (
        <dl
          className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-3"
          data-testid="arena-bests"
        >
          {bestsLines(data.bests, t).map(([label, value]) => (
            <div key={label} className="rounded-lg border border-(--glass-border) p-2">
              <dt className="text-faint">{label}</dt>
              <dd className="font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-faint">
        <span data-testid="arena-heatmap-streak">
          {t.t('arena.progress.streak', { count: data.heatmap.currentStreak })}
        </span>
        <span>{t.t('arena.progress.longest', { count: data.heatmap.longestStreak })}</span>
        <span>
          {t.t('arena.progress.activeDays', {
            count: data.heatmap.activeDays,
            window: data.heatmap.days.length,
          })}
        </span>
      </div>

      <div
        className="mt-2 flex gap-1 overflow-x-auto"
        role="img"
        aria-label={t.t('arena.progress.heatmapAria', { count: data.heatmap.days.length })}
        data-testid="arena-heatmap"
      >
        {weeks.map((week, wi) => (
          <div key={wi} className="flex flex-col gap-1">
            {week.map((d, di) =>
              d ? (
                <div
                  key={d.date}
                  title={t.t('arena.progress.cell', { date: d.date, count: d.runs })}
                  className={`h-3 w-3 rounded-sm ${LEVEL_CLASS[d.level]}`}
                  data-testid="arena-heatmap-cell"
                  data-level={d.level}
                />
              ) : (
                <div key={`pad-${di}`} className="h-3 w-3" aria-hidden="true" />
              ),
            )}
          </div>
        ))}
      </div>
      <p className="mt-3 text-11 text-faint">{t.t('arena.progress.footnote')}</p>
    </Panel>
  )
}
