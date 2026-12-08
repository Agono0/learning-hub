'use client'

/**
 * /inbox/automation (spec 17.25, RLS-003, RLS-004 and RLS-005). Three sections on one page:
 *
 * 1. Auto tag patterns: words or numbers that add a tag to a new capture. Reads and writes go
 *    through /api/capture/auto-tags. A pattern can be paused or deleted; deleting one never
 *    removes tags it already added.
 * 2. Capture limits: today's item count and the stored size against the shared limits, with a
 *    warning from 80 percent and a plain note at the limit. Nothing is ever dropped at the limit,
 *    the capture waits on the device (see core/capture/quotas.ts).
 * 3. Weekly review: the oldest unfiled captures, read only. Whether the prompt is sent is decided
 *    by the caller, so this page only shows what a review would contain.
 *
 * Each section has its own loading, error and empty state, so one failed read never hides the rest.
 */
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ListPlus, Trash2 } from 'lucide-react'
import type { AutoTagPattern } from '@learning-hub/core/capture/auto-tags'
import type { CaptureLimits, CaptureUsage, QuotaStatus } from '@learning-hub/core/capture/quotas'
import type { ReviewPrompt } from '@learning-hub/core/capture/weekly-review'
import { apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { MotionSurface } from '@/motion'
import { Button, Callout, EmptyState, PageHeader, TextField, Toggle } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import { reportWriteFailure } from '@/lib/write-failure'
import '../inbox-lane-catalogs'
import { useConfirm } from '@/components/ui/use-confirm'

/** The rounded glass surface the rest of the hub uses, with its dark-mode counterpart. */
const GLASS =
  'rounded-2xl border border-neutral-200/60 dark:border-(--hub-border)/60 bg-white/40 dark:bg-(--hub-panel)/40 backdrop-blur-md'

interface UsageResponse {
  usage: CaptureUsage
  limits: CaptureLimits
  status: QuotaStatus
}

/** Start of the person's local day as an ISO instant, so "today" follows their own midnight. */
function localDayStart(): string {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d.toISOString()
}

/** The meter fill: rose at the limit, amber from 80 percent, otherwise the accent. */
const fillClass = (level: string) =>
  level === 'limit' ? 'bg-rose-500' : level === 'warning' ? 'bg-amber-500' : 'bg-emerald-500'

export default function InboxAutomationPage() {
  const { ask, confirmDialog } = useConfirm()
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale)
  const qc = useQueryClient()

  const patternsQuery = useQuery({
    queryKey: ['capture-auto-tags'],
    queryFn: () => apiGet<{ patterns: AutoTagPattern[] }>('/api/capture/auto-tags'),
  })
  const usageQuery = useQuery({
    queryKey: ['capture-usage'],
    queryFn: () => apiGet<UsageResponse>(`/api/capture/usage?dayStart=${localDayStart()}`),
  })
  const reviewQuery = useQuery({
    queryKey: ['capture-review'],
    queryFn: () => apiGet<{ prompt: ReviewPrompt | null }>('/api/capture/review'),
  })

  const [tag, setTag] = useState('')
  const [matches, setMatches] = useState('')
  const [error, setError] = useState<string | null>(null)

  const errorText = (code: string) =>
    code === 'empty-tag'
      ? t('l6.automation.errEmptyTag')
      : code === 'no-matches'
        ? t('l6.automation.errNoMatches')
        : code === 'too-many-patterns' || code === 'too-many-matches'
          ? t('l6.automation.errTooMany')
          : code === 'tag-too-long' || code === 'match-too-long'
            ? t('l6.automation.errTooLong')
            : t('l6.automation.errGeneric')

  const refresh = () => void qc.invalidateQueries({ queryKey: ['capture-auto-tags'] })

  const add = useMutation({
    mutationFn: () =>
      apiSend('/api/capture/auto-tags', 'POST', {
        tag,
        // Commas (Latin or Arabic) separate entries; a bare number is sent as a number so it
        // matches by its digits, in any script.
        matches: matches
          .split(/[,،]/)
          .map((m) => m.trim())
          .filter(Boolean)
          .map((m) => (/^\d+$/.test(m) ? Number(m) : m)),
      }),
    onSuccess: () => {
      setTag('')
      setMatches('')
      setError(null)
      refresh()
    },
    onError: (e) => setError(errorText(e instanceof Error ? e.message : '')),
  })
  const toggle = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.automationRule'),
    mutationFn: (input: { patternKey: string; enabled: boolean }) =>
      apiSend('/api/capture/auto-tags', 'PATCH', input),
    onSuccess: refresh,
  })
  const remove = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.automationRule'),
    mutationFn: (patternKey: string) => apiSend('/api/capture/auto-tags', 'DELETE', { patternKey }),
    onSuccess: refresh,
  })

  const patterns = patternsQuery.data?.patterns ?? []
  const status = usageQuery.data?.status
  const prompt = reviewQuery.data?.prompt ?? null

  return (
    <MotionSurface id="inbox.automation" as="div" className="mx-auto max-w-2xl space-y-4 p-4">
      <div dir={dir} className="space-y-4">
        <PageHeader title={t('l6.automation.title')} subtitle={t('l6.automation.subtitle')} />

        <section className="space-y-3" aria-labelledby="auto-tags-h">
          <h2 id="auto-tags-h" className="text-base font-semibold">
            {t('l6.automation.tagsTitle')}
          </h2>
          <p className="text-sm text-tertiary">{t('l6.automation.tagsHint')}</p>
          {patternsQuery.isLoading ? (
            <p role="status" className="text-sm text-tertiary">
              {t('l6.automation.loading')}
            </p>
          ) : patternsQuery.isError ? (
            <Callout tone="danger">
              <span>{t('l6.automation.tagsLoadError')}</span>{' '}
              <Button variant="ghost" type="button" onClick={() => void patternsQuery.refetch()}>
                {t('l6.automation.retry')}
              </Button>
            </Callout>
          ) : patterns.length === 0 ? (
            <EmptyState title={t('l6.automation.tagsEmpty')} />
          ) : (
            <ul data-testid="auto-tag-list" className="m-0 list-none space-y-2 p-0">
              {patterns.map((p) => (
                <li key={p.id} className={`flex flex-wrap items-center gap-2 p-3 ${GLASS}`}>
                  <div className={`min-w-0 flex-1 ${p.enabled ? '' : 'opacity-60'}`}>
                    <p className="text-sm font-medium" dir="auto">
                      {p.tag}
                    </p>
                    <p className="text-xs text-tertiary" dir="auto">
                      {p.matches.join('، ')}
                    </p>
                  </div>
                  <Toggle
                    label={t('l6.automation.enabled')}
                    checked={p.enabled}
                    onChange={(enabled) => toggle.mutate({ patternKey: p.id, enabled })}
                  />
                  <Button
                    variant="ghost"
                    className="text-rose-500"
                    aria-label={t('l6.automation.deletePattern')}
                    onClick={() => {
                      void ask({
                        title: t('destructive.capture.autoTag.title'),
                        confirmLabel: t('destructive.confirm.delete'),
                        cancelLabel: t('destructive.confirm.cancel'),
                        destructive: true,
                      }).then((ok) => {
                        if (ok) remove.mutate(p.id)
                      })
                    }}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </Button>
                </li>
              ))}
            </ul>
          )}
          <form
            className={`space-y-3 p-4 ${GLASS}`}
            onSubmit={(e) => {
              e.preventDefault()
              add.mutate()
            }}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <TextField
                label={t('l6.automation.tagField')}
                dir="auto"
                value={tag}
                onChange={(e) => setTag(e.target.value)}
              />
              <TextField
                label={t('l6.automation.matchesField')}
                dir="auto"
                value={matches}
                onChange={(e) => setMatches(e.target.value)}
              />
            </div>
            {error && (
              <p dir="auto" role="alert" className="text-xs text-danger-text">
                {error}
              </p>
            )}
            <Button type="submit" disabled={add.isPending}>
              <ListPlus className="h-4 w-4" aria-hidden /> {t('l6.automation.addPattern')}
            </Button>
          </form>
        </section>

        <section className="space-y-3" aria-labelledby="usage-h">
          <h2 id="usage-h" className="text-base font-semibold">
            {t('l6.automation.usageTitle')}
          </h2>
          {usageQuery.isLoading ? (
            <p role="status" className="text-sm text-tertiary">
              {t('l6.automation.loading')}
            </p>
          ) : usageQuery.isError || !status ? (
            <Callout tone="danger">
              <span>{t('l6.automation.usageLoadError')}</span>{' '}
              <Button variant="ghost" type="button" onClick={() => void usageQuery.refetch()}>
                {t('l6.automation.retry')}
              </Button>
            </Callout>
          ) : (
            <div data-testid="usage-meters" className={`space-y-3 p-4 ${GLASS}`}>
              {status.level !== 'ok' && (
                <Callout tone="warning">
                  {status.level === 'limit'
                    ? t('l6.automation.usageLimit')
                    : t('l6.automation.usageWarn')}
                </Callout>
              )}
              {[
                {
                  id: 'items',
                  m: status.items,
                  text: t('l6.automation.usageItems', {
                    used: status.items.used ?? 0,
                    limit: status.items.limit ?? 0,
                  }),
                },
                {
                  id: 'bytes',
                  m: status.bytes,
                  text: t('l6.automation.usageSize', {
                    used: Math.round(status.bytes.used / (1024 * 1024)),
                    limit: Math.round(status.bytes.limit / (1024 * 1024)),
                  }),
                },
              ].map(({ id, m, text }) => (
                <div key={id} className="space-y-1">
                  <p className="text-sm">{text}</p>
                  <div
                    role="progressbar"
                    aria-label={text}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(m.fraction * 100)}
                    className="h-2 overflow-hidden rounded-full bg-neutral-200/70 dark:bg-white/10"
                  >
                    {/* Logical start edge: the bar fills from the reading side in RTL too. */}
                    <div
                      className={`h-full rounded-full ${fillClass(m.level)}`}
                      style={{ width: `${Math.round(m.fraction * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
              {status.level === 'ok' && (
                <p className="text-xs text-tertiary">{t('l6.automation.usageOk')}</p>
              )}
            </div>
          )}
        </section>

        <section className="space-y-3" aria-labelledby="review-h">
          <h2 id="review-h" className="text-base font-semibold">
            {t('l6.automation.reviewTitle')}
          </h2>
          <p className="text-sm text-tertiary">{t('l6.automation.reviewHint')}</p>
          {reviewQuery.isLoading ? (
            <p role="status" className="text-sm text-tertiary">
              {t('l6.automation.loading')}
            </p>
          ) : reviewQuery.isError ? (
            <Callout tone="danger">
              <span>{t('l6.automation.reviewLoadError')}</span>{' '}
              <Button variant="ghost" type="button" onClick={() => void reviewQuery.refetch()}>
                {t('l6.automation.retry')}
              </Button>
            </Callout>
          ) : !prompt ? (
            <EmptyState title={t('l6.automation.reviewEmpty')} />
          ) : (
            <div data-testid="review-list" className="space-y-2">
              <p className="text-xs text-tertiary">
                {t('l6.automation.reviewShowing', {
                  n: prompt.items.length,
                  total: prompt.totalUnfiled,
                })}
              </p>
              <ul className="m-0 list-none space-y-2 p-0">
                {prompt.items.map((i) => (
                  <li key={i.id} className={`p-3 text-sm ${GLASS}`} dir="auto">
                    {i.text}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>
      {confirmDialog}
    </MotionSurface>
  )
}
