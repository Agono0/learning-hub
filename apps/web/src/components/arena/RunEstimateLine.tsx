'use client'

/**
 * RunEstimateLine — "about N min" under the challenge-count picker.
 *
 * Uses the player's own median pace from past runs when there is any,
 * otherwise a stated default. Flags boss-length runs. It is a planning aid:
 * the real queue can be shorter when fewer cards are due.
 */
import { BOSS_CHALLENGE_THRESHOLD } from '@learning-hub/core/arena'
import { estimateRunMinutes } from '@learning-hub/core/arena/progression'
import type { PaceStats } from '@learning-hub/core/arena/progression'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l10a-arena-economy'

/** The translator shape these helpers need: a key and its params, nothing else. */
type Translate = (key: string, params?: Record<string, string | number>) => string

export function runEstimateText(cards: number, pace: PaceStats, t: Translate): string {
  const e = estimateRunMinutes(cards, pace, BOSS_CHALLENGE_THRESHOLD)
  const line = e.personal
    ? t('arena.estimate.personal', { minutes: e.minutes, runs: pace.sampleRuns })
    : t('arena.estimate.typical', { minutes: e.minutes })
  return e.boss ? `${line} ${t('arena.estimate.boss')}` : line
}

export function RunEstimateLine({
  cards,
  pace,
}: {
  cards: number
  pace: PaceStats
}): React.ReactElement {
  const { t } = useAppTranslator()
  return (
    <p className="w-full text-xs text-faint" data-testid="arena-run-estimate">
      {runEstimateText(cards, pace, t)} {t('arena.estimate.caveat')}
    </p>
  )
}
