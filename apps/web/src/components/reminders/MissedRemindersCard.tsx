'use client'

/**
 * Reminders that came due while the app was closed (spec 13 RMD-005, spec 36 NTF-005).
 *
 * One grouped item for the ordinary ones and one line each for the
 * time-critical ones, so a person coming back after a day away reads one card
 * instead of a stack of alerts. Nothing here re-posts to the OS: the card is
 * the only surface, which is what the rule asks for.
 *
 * Dismissing the group acknowledges everything it lists. The server owns the due
 * moment, so the card sends ids only.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { reportWriteFailure } from '@/lib/write-failure'
import { BellRing } from 'lucide-react'
import type { CatchupItem, ReminderCatchupPlan } from '@learning-hub/core/reminders/catchup'
import { Badge, Button, Panel } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppFormatters } from '@/lib/format'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import './reminders-lane-catalogs'

interface CatchupPayload {
  ok: boolean
  plan: ReminderCatchupPlan
}

const KEY = ['reminders', 'catchup']

export interface MissedRemindersListProps {
  plan: ReminderCatchupPlan
  /** The translator for the active locale. */
  t: (key: string, params?: Record<string, string | number>) => string
  /** The count already formatted for the active numerals setting. */
  countText: string
  /** A due moment as a short local label, already formatted. */
  formatDue: (iso: string) => string
  onDismiss: (ids: string[]) => void
  pending?: boolean
  failed?: boolean
}

/**
 * The card itself, without the fetch. Split out so a render can be produced from
 * a fixed plan (the screenshots in the PR, and any future visual test) instead of
 * having to stand up a server and a database to see it.
 */
export function MissedRemindersList({
  plan,
  t,
  countText,
  formatDue,
  onDismiss,
  pending = false,
  failed = false,
}: MissedRemindersListProps) {
  if (plan.empty) return null
  const due = (item: CatchupItem) => t('l13b.catchup.due', { when: formatDue(item.dueIso) })
  return (
    <Panel className="min-w-0">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <BellRing className="h-5 w-5 shrink-0 text-hub-accent" aria-hidden />
        <h2 className="min-w-0 break-words text-base font-semibold text-strong">
          {t('l13b.catchup.title')}
        </h2>
        <Badge>{t('l13b.catchup.count', { count: plan.total, countText })}</Badge>
      </div>
      <p className="break-words text-sm text-tertiary">{t('l13b.catchup.hint')}</p>

      {plan.individual.length > 0 && (
        <ul className="space-y-2">
          {plan.individual.map((item) => (
            <li
              key={item.id}
              className="flex min-w-0 items-start justify-between gap-3 rounded-[16px] border border-line px-3 py-2"
            >
              <div className="min-w-0">
                <p className="break-words text-sm font-medium text-strong">{item.title}</p>
                <p className="break-words text-xs text-tertiary">
                  {t('l13b.catchup.timeCritical')} · {due(item)}
                </p>
              </div>
              <div className="shrink-0">
                <Button variant="ghost" disabled={pending} onClick={() => onDismiss([item.id])}>
                  {t('l13b.catchup.dismiss')}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {plan.group.length > 0 && (
        <div className="space-y-3 rounded-[16px] border border-line p-3">
          <ul className="space-y-2">
            {plan.group.map((item) => (
              <li key={item.id} className="min-w-0">
                <p className="text-xs text-tertiary">{t('l13b.catchup.taskPrefix')}</p>
                {/* The title is its own direction block: an English title inside an Arabic
                    card keeps its own start edge, so a wrapped line stays under its own
                    sentence instead of jumping to the other side. */}
                <p className="break-words text-sm text-body" dir="auto">
                  {item.title}
                </p>
                <p className="break-words text-xs text-tertiary">{due(item)}</p>
              </li>
            ))}
          </ul>
          <div className="flex justify-end">
            <Button disabled={pending} onClick={() => onDismiss(plan.group.map((item) => item.id))}>
              {t('l13b.catchup.gotIt')}
            </Button>
          </div>
        </div>
      )}

      {failed && (
        <p role="alert" className="break-words text-sm text-danger-text">
          {t('l13b.catchup.failed')}
        </p>
      )}
    </Panel>
  )
}

export function MissedRemindersCard() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const f = useAppFormatters()
  const qc = useQueryClient()

  const { data, isError, error, refetch } = useQuery({
    queryKey: KEY,
    queryFn: () => apiGet<CatchupPayload>('/api/reminders/catchup'),
    staleTime: 60_000,
  })

  const dismiss = useMutation({
    mutationFn: (ids: string[]) =>
      apiSend<CatchupPayload>('/api/reminders/catchup', 'POST', { ids }),
    onSuccess: (payload) => {
      if (payload?.plan) qc.setQueryData(KEY, payload)
      void qc.invalidateQueries({ queryKey: KEY })
    },
    onError: (err) => reportWriteFailure(err, 'failure.what.reminderDismiss'),
  })

  // A read that failed is not "nothing came due". Without this the card renders nothing at all, and
  // a person coming back to the app cannot tell an empty catch-up from one that never loaded.
  if (isError) {
    return (
      <Panel className="min-w-0 p-4">
        <LocalizedLoadFailure
          error={error}
          what={t('failure.what.reminders')}
          onRetry={() => void refetch()}
        />
      </Panel>
    )
  }

  const plan = data?.plan
  if (!plan) return null
  return (
    <MissedRemindersList
      plan={plan}
      t={t}
      countText={f.number(plan.total)}
      formatDue={(iso) =>
        `${f.date(new Date(iso), { day: 'numeric', month: 'short', year: undefined })}, ${f.time(new Date(iso))}`
      }
      pending={dismiss.isPending}
      failed={dismiss.isError}
      onDismiss={(ids) => dismiss.mutate(ids)}
    />
  )
}
