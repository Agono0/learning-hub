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
import { BellRing } from 'lucide-react'
import { createTranslator } from '@learning-hub/core'
import type { CatchupItem, CatchupPlan } from '@learning-hub/core/reminders/catchup'
import { Badge, Button, Panel } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'

interface CatchupPayload {
  ok: boolean
  plan: CatchupPlan
}

const KEY = ['reminders', 'catchup']

/** Latin digits in both languages, as the rest of the UI chrome does (spec 13.11). */
function dueLabel(iso: string, rtl: boolean): string {
  const locale = rtl ? 'ar-EG-u-nu-latn' : 'en-GB'
  try {
    return new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso))
  } catch {
    return iso.slice(0, 16).replace('T', ' ')
  }
}

export interface MissedRemindersListProps {
  plan: CatchupPlan
  /** The translator for the active locale. */
  t: (key: string, params?: Record<string, string | number>) => string
  rtl: boolean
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
  rtl,
  onDismiss,
  pending = false,
  failed = false,
}: MissedRemindersListProps) {
  if (plan.empty) return null
  const due = (item: CatchupItem) => t('l13b.catchup.due', { when: dueLabel(item.dueIso, rtl) })
  return (
    <Panel className="min-w-0">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <BellRing className="h-5 w-5 shrink-0 text-hub-accent" aria-hidden />
        <h2 className="min-w-0 break-words text-base font-semibold text-strong">
          {t('l13b.catchup.title')}
        </h2>
        <Badge>{t('l13b.catchup.count', { count: plan.total })}</Badge>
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
        <p className="break-words text-sm text-danger-text">{t('l13b.catchup.failed')}</p>
      )}
    </Panel>
  )
}

export function MissedRemindersCard() {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = createTranslator(locale)
  const rtl = dir === 'rtl'
  const qc = useQueryClient()

  const { data } = useQuery({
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
  })

  const plan = data?.plan
  if (!plan) return null
  return (
    <MissedRemindersList
      plan={plan}
      t={t}
      rtl={rtl}
      pending={dismiss.isPending}
      failed={dismiss.isError}
      onDismiss={(ids) => dismiss.mutate(ids)}
    />
  )
}
