'use client'

/**
 * The access review's markup (spec 11.104, PRM-1080 to PRM-1089).
 *
 * Split from `AccessReview` so the screen renders without a browser and without a network: the
 * container fetches and holds state, this file turns one snapshot into rows.
 *
 * What it paints, and what it does not. The lane carries copy for the whole review - decisions, the
 * close, the record, the export - and this screen paints the part a review has before anyone decides
 * anything: the scope, the snapshot time, who has not answered, every person's role and what they
 * can change, their own answer, and the seven limits the review cannot promise. Recording a decision
 * and applying it at close need the review's own storage, which this tree does not have yet, so no
 * control here pretends to write one.
 *
 * The seven limits are painted through a template call on purpose: a key held in a variable first
 * drops the whole family from this surface's generated subset and the list then paints dotted key
 * names in English as well as Arabic (#6012, the same shape the overview's powers hit).
 */
import type {
  ReviewRow,
  ReviewScope,
  ReviewerContext,
} from '@learning-hub/core/permissions/review'
import { Badge, Callout, PageHeader, Skeleton } from '@/ui'
import { MotionItem, MotionSurface, duration } from '@/motion'
import { useAppTranslator } from '@/lib/use-app-translator'
import { GlassPanel } from '@/components/ui/glass-panel'
import '@/ui/lane-catalogs/subsets/src-components--l5-access-review'

export interface ReviewPayload {
  ok: boolean
  workspaceId: string
  workspaceName: string
  workspaceArchived: boolean
  scope: ReviewScope
  startedAtMs: number
  scheduleDays: number
  silentCount: number
  rows: ReviewRow[]
  limitKeys: string[]
  reviewer: ReviewerContext
  canStart: boolean
  startReason: 'archived' | 'member_management_required' | null
}

export interface AccessReviewViewProps {
  locale: string
  data: ReviewPayload | null
  failed: boolean
}

/** The seven limits, in the order the module lists them (PRM-1089). */
const LIMIT_IDS = ['need', 'owner', 'admins', 'archived', 'truth', 'vault', 'security'] as const

export function AccessReviewView({ locale, data, failed }: AccessReviewViewProps) {
  const { t } = useAppTranslator(locale)
  const rows = data?.rows ?? []

  const answerLine = (row: ReviewRow): string => {
    if (row.answer === 'still_needed') return t('access.review.answer.still')
    if (row.answer === 'no_longer_needed') return t('access.review.answer.noLonger')
    return t('access.review.answer.none')
  }

  const decisionLine = (row: ReviewRow): string => {
    if (row.decision === 'lower') return t('access.review.decision.lower')
    if (row.decision === 'remove') return t('access.review.decision.remove')
    return t('access.review.decision.keep')
  }

  const scopeLine = (): string => {
    if (!data) return ''
    if (data.scope.kind === 'folder') {
      return t('access.review.scope.folder', { name: data.scope.folderTitle })
    }
    return t('access.review.scope.workspace')
  }

  const snapshotTime = (): string => {
    if (!data) return ''
    try {
      return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(
        new Date(data.startedAtMs),
      )
    } catch {
      return new Date(data.startedAtMs).toISOString()
    }
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <PageHeader title={t('access.review.title')} subtitle={t('access.review.subtitle')} />

      {failed && (
        <div className="mt-6">
          <Callout tone="danger">{t('access.review.error.load')}</Callout>
        </div>
      )}

      {!data && !failed && (
        <div className="mt-6 space-y-3" aria-busy="true">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      )}

      {data && (
        <>
          {data.startReason === 'archived' && (
            <div className="mt-6">
              <Callout tone="info">{t('access.review.start.archived')}</Callout>
            </div>
          )}
          {data.startReason === 'member_management_required' && (
            <div className="mt-6">
              <Callout tone="info">{t('access.review.start.grant')}</Callout>
            </div>
          )}

          <div className="mt-6 space-y-1 text-sm" data-testid="access-review-header">
            <p className="font-medium">{scopeLine()}</p>
            <p className="text-[var(--color-muted-foreground)]">{t('access.review.header.snapshot', { time: snapshotTime() })}</p>
            <p className="text-[var(--color-muted-foreground)]" data-testid="access-review-silent">
              {t('access.review.header.silent', { count: data.silentCount })}
            </p>
            <p className="text-[var(--color-muted-foreground)]">
              {t('access.review.schedule.label', { days: data.scheduleDays })}
            </p>
          </div>

          {rows.length > 0 && (
            <section className="mt-6 space-y-3" data-testid="access-review-rows">
              <MotionSurface id="access.review" blur={6} durationMs={duration.reveal}>
                {rows.map((row, index) => (
                  <MotionItem key={row.actorId} index={index}>
                    <GlassPanel as="article" radius={24} className="p-4 sm:p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="min-w-0 truncate text-base font-medium">{row.displayName}</h2>
                        <div className="flex items-center gap-2">
                          {row.isGuest && <Badge>{t('access.review.row.guest')}</Badge>}
                          {row.silent && <Badge>{t('access.review.row.silent')}</Badge>}
                        </div>
                      </div>
                      <p className="mt-2 text-sm text-[var(--color-muted-foreground)]">
                        {t('access.review.row.role', { role: row.role ?? t('access.review.row.guest') })}
                      </p>
                      <p className="text-sm text-[var(--color-muted-foreground)]">
                        {t('access.review.row.manageable', { count: row.manageableCount })}
                      </p>
                      <p className="mt-2 text-sm">{answerLine(row)}</p>
                      <p className="text-sm text-[var(--color-muted-foreground)]">{decisionLine(row)}</p>
                      {row.readOnly && row.readOnlyReason === 'owner' && (
                        <p className="mt-2 text-sm text-[var(--color-muted-foreground)]">
                          {t('access.review.row.owner')}
                        </p>
                      )}
                    </GlassPanel>
                  </MotionItem>
                ))}
              </MotionSurface>
            </section>
          )}

          <GlassPanel radius={24} className="mt-6 p-4 sm:p-5">
            <h2 className="text-base font-medium">{t('access.review.limits.heading')}</h2>
            <ul className="mt-2 space-y-1 text-sm" data-testid="access-review-limits">
              {LIMIT_IDS.map((id) => (
                <li key={id}>{t(`access.review.limit.${id}`)}</li>
              ))}
            </ul>
          </GlassPanel>
        </>
      )}
    </main>
  )
}
