'use client'

/**
 * NemesisPanel — the cards the arena keeps catching you on.
 *
 * Reads /api/arena/nemesis (per-card stats from the accepted grade logs of
 * settled runs). Shows the mastery-tier spread, the top nemeses with the
 * reason each one scored (misses, confident misses, streak) and cards that
 * recovered. It is a practice-insight view built on self-reported grades:
 * never a scheduler input, never an economy input.
 */
import { useCallback, useEffect, useState } from 'react'
import { Skull, Sparkles, Swords } from 'lucide-react'
import type { Translator } from '@learning-hub/core/i18n'
import { Badge, Button, EmptyState, Panel, ProgressBar, Skeleton } from '@/ui'
import { createAppTranslator } from '@/lib/app-translator'
import { apiGet } from '@/lib/transport'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { useAppTranslator } from '@/lib/use-app-translator'
import { CardTimeline } from './CardTimeline'

/**
 * The card's own picture, when its front is one.
 *
 * An occlusion card's front is an image and region rects with no text in it, so `front` can only
 * name the format ("Image occlusion"). The id below is the one the review screen already reads at
 * `apps/web/app/review/page.tsx:2962`; a row that draws a word where the card has a picture is the
 * defect this closes (#7690). The region overlays stay on the review screen: this is a summary row.
 */
function FrontThumb({ imageId, small = false }: { imageId: number | null; small?: boolean }) {
  if (imageId === null) return null
  return (
    <img
      src={`/api/images/${imageId}`}
      alt=""
      className={
        small
          ? 'me-1 inline-block h-4 w-6 rounded object-cover align-middle'
          : 'h-8 w-12 rounded object-cover'
      }
      data-testid={`arena-front-image-${imageId}`}
    />
  )
}

type Tier = 'new' | 'shaky' | 'learning' | 'steady' | 'mastered'

export interface NemesisCard {
  cardId: number
  front: string
  format: string | null
  /** The picture an occlusion card draws its front from; null for every other format (#7690). */
  imageId: number | null
  attempts: number
  correct: number
  misses: number
  accuracy: number
  overconfidentMisses: number
  avgTimeMs: number
  correctStreak: number
  worstMissStreak: number
  recentDelta: number | null
  tier: Tier
  nemesisScore: number
}

export interface NemesisPayload {
  sampledRuns: number
  cardsSeen: number
  tiers: Record<Tier, number>
  nemeses: NemesisCard[]
  redeemed: NemesisCard[]
}

const TIER_TONE: Record<Tier, 'neutral' | 'accent' | 'success' | 'warning' | 'danger'> = {
  new: 'neutral',
  shaky: 'danger',
  learning: 'warning',
  steady: 'accent',
  mastered: 'success',
}

const TIER_ORDER: Tier[] = ['shaky', 'learning', 'steady', 'mastered', 'new']

/** One plain-language reason line per nemesis — what actually drove its score. */
export function nemesisReason(
  c: NemesisCard,
  t: Translator = createAppTranslator('en', 'latn'),
): string {
  const parts: string[] = [
    t.t('arena.nemesis.reasonMissed', { misses: c.misses, attempts: c.attempts }),
  ]
  if (c.overconfidentMisses > 0) {
    parts.push(t.t('arena.nemesis.reasonConfident', { count: c.overconfidentMisses }))
  }
  if (c.worstMissStreak >= 2) {
    parts.push(t.t('arena.nemesis.reasonRow', { count: c.worstMissStreak }))
  }
  if (c.recentDelta !== null && c.recentDelta <= -0.25) parts.push(t.t('arena.nemesis.reasonWorse'))
  if (c.recentDelta !== null && c.recentDelta >= 0.25)
    parts.push(t.t('arena.nemesis.reasonImproving'))
  return parts.join(' · ')
}

export function NemesisPanel({
  refreshKey,
  onDrill,
}: {
  refreshKey?: unknown
  /** Starts a server-built drill over the current nemeses. */
  onDrill?: () => void
}): React.ReactElement {
  const t = useAppTranslator()
  const [data, setData] = useState<NemesisPayload | null>(null)
  // A read that failed is not an empty panel. It used to draw nothing at all: the reader got a gap
  // where the cards should be, with no sentence and no way to ask again (#2854 class A).
  const [failure, setFailure] = useState<unknown>(null)
  const [openCard, setOpenCard] = useState<number | null>(null)

  // The retry calls this directly. A counter in the effect's dependencies was a dependency the
  // effect never read, which the hooks gate reports as "more dependencies than necessary".
  const load = useCallback(async () => {
    setFailure(null)
    try {
      setData(await apiGet<NemesisPayload>('/api/arena/nemesis', { limit: 5 }))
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
        what={t.t('arena.nemesis.title')}
        onRetry={() => void load()}
      />
    )
  }
  if (!data) return <Skeleton className="h-24 w-full" />

  return (
    <Panel data-testid="arena-nemesis">
      <div className="flex flex-wrap items-center gap-2">
        <Skull className="h-4 w-4 text-faint" aria-hidden="true" />
        <h3 className="text-sm font-semibold">{t.t('arena.nemesis.title')}</h3>
        <span className="text-xs text-faint" data-testid="arena-nemesis-sample">
          {t.t('arena.nemesis.sample', { runs: data.sampledRuns, cards: data.cardsSeen })}
        </span>
      </div>

      {data.cardsSeen === 0 ? (
        <EmptyState title={t.t('arena.nemesis.emptyTitle')}>
          {t.t('arena.nemesis.emptyBody')}
        </EmptyState>
      ) : (
        <>
          <div className="mt-2 flex flex-wrap gap-2" data-testid="arena-nemesis-tiers">
            {TIER_ORDER.map((tier) => (
              <Badge key={tier} tone={TIER_TONE[tier]}>
                {t.t(`arena.nemesis.tier.${tier}`)} {data.tiers[tier] ?? 0}
              </Badge>
            ))}
          </div>

          {data.nemeses.length === 0 ? (
            <p className="mt-3 text-xs text-faint" data-testid="arena-nemesis-none">
              {t.t('arena.nemesis.none')}
            </p>
          ) : (
            <ul className="mt-3 space-y-2" data-testid="arena-nemesis-list">
              {data.nemeses.map((c) => (
                <li
                  key={c.cardId}
                  className="rounded-lg border border-(--glass-border) p-2"
                  data-testid={`arena-nemesis-row-${c.cardId}`}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={TIER_TONE[c.tier]}>{t.t(`arena.nemesis.tier.${c.tier}`)}</Badge>
                    <FrontThumb imageId={c.imageId} />
                    <span dir="auto" className="text-sm font-medium">
                      {c.front || t.t('arena.nemesis.emptyCard')}
                    </span>
                    <span className="ms-auto text-xs text-faint">
                      {t.t('arena.nemesis.score', {
                        score: c.nemesisScore,
                        seconds: c.avgTimeMs / 1000,
                      })}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-faint">{nemesisReason(c, t)}</p>
                  <button
                    type="button"
                    className="mt-1 text-xs font-medium text-ac-text hover:underline"
                    aria-expanded={openCard === c.cardId}
                    data-testid={`arena-nemesis-history-${c.cardId}`}
                    onClick={() => setOpenCard(openCard === c.cardId ? null : c.cardId)}
                  >
                    {t.t(
                      openCard === c.cardId
                        ? 'arena.nemesis.hideHistory'
                        : 'arena.nemesis.showHistory',
                    )}
                  </button>
                  {openCard === c.cardId ? <CardTimeline cardId={c.cardId} /> : null}
                  <div className="mt-1">
                    <ProgressBar
                      value={c.accuracy}
                      label={t.t('arena.nemesis.accuracy', { id: c.cardId })}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}

          {onDrill && data.nemeses.length > 0 ? (
            <div className="mt-3">
              <Button variant="secondary" data-testid="arena-nemesis-drill" onClick={onDrill}>
                <Swords className="me-2 h-4 w-4" aria-hidden="true" />
                {t.t('arena.nemesis.drill')}
              </Button>
              <p className="mt-1 text-11 text-faint">{t.t('arena.nemesis.drillNote')}</p>
            </div>
          ) : null}

          {data.redeemed.length > 0 ? (
            <div className="mt-3" data-testid="arena-nemesis-redeemed">
              <div className="flex items-center gap-2 text-xs font-semibold">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {t.t('arena.nemesis.redeemed')}
              </div>
              <ul className="mt-1 space-y-1">
                {data.redeemed.map((c) => (
                  <li key={c.cardId} dir="auto" className="text-xs text-faint">
                    <FrontThumb imageId={c.imageId} small />
                    {c.front || t.t('arena.nemesis.emptyCard')} ·{' '}
                    {t.t('arena.nemesis.redeemedDetail', {
                      correct: c.correctStreak,
                      misses: c.worstMissStreak,
                    })}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </>
      )}
      <p className="mt-3 text-11 text-faint">{t.t('arena.nemesis.footnote')}</p>
    </Panel>
  )
}
