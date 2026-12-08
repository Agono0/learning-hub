'use client'

/**
 * The collaboration digest (spec 09 COL-039): one calm summary of what happened on
 * your pages, instead of a stream of pings.
 *
 * - `DigestPanel`: pick how often it comes (off, hourly, daily at an hour), see when the
 *   next one lands, see what it would carry right now, and send it now. Quiet hours and
 *   Do-Not-Disturb hold a digest back; the panel says so instead of going quiet.
 * - `DigestRunner`: asks the server once a minute-scale tick (and when the tab returns)
 *   whether a digest is due, and shows the notice when one went out.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Mail } from 'lucide-react'
import { formatDate } from '@learning-hub/core/i18n'
import { type NotificationPrefs } from '@learning-hub/core/notification-center'
import { Badge, Button, SelectField } from '@/ui'
import { readDeviceStorage } from '@/lib/device-storage'
import { apiGet, apiSend } from '@/lib/transport'
import { pagesRequest } from '@/lib/pages-api'
import { deliverLocalNotification } from '@/platform/permissions'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import { formatAppClock } from '@/lib/format'
import { reportWriteFailure } from '@/lib/write-failure'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import '@/ui/lane-catalogs/subsets/src-components--l4c-collab'

/**
 * The digest's "next run" label, formatted the way the rest of the app formats dates.
 *
 * This used to call `toLocaleString` directly, which ignored the learner's calendar and numeral
 * preferences: a reader who chose Hijri saw a Gregorian date, and one who chose Arabic-Indic digits
 * saw Western ones. The app formatters exist for exactly this, so the component goes through core's
 * `formatDate` with the reader's three preferences and nothing else.
 */
export function digestWhenLabel(
  ms: number,
  locale: string,
  calendar: string,
  numerals: string,
): string {
  return formatDate(
    new Date(ms),
    locale,
    {
      calendar: calendar === 'hijri' ? 'islamic-umalqura' : 'gregory',
      dateStyle: 'medium',
      timeStyle: 'short',
    },
    numerals,
  )
}

export interface DigestStatusPayload {
  frequency: 'off' | 'hourly' | 'daily'
  hour: number
  lastRunAt: number | null
  nextAt: number | null
  held: boolean
  preview: {
    sections: { section: string; total: number; settledLine: string | null }[]
    lines: string[]
  } | null
}

interface DigestRunPayload {
  ok: boolean
  delivered: boolean
  notice: { title: string; body: string } | null
  eventCount: number
  digest: DigestStatusPayload
}

const WORKSPACE_KEY = 'pages-active-workspace'

/**
 * The workspace the pages screen last used, else the first one (same rule as the comment inbox).
 * The shape `pageScope` accepts is a 26-character ULID; anything else is answered 400, so it is
 * never sent: a stale or fixture id in storage falls through to the first real workspace (#3386).
 */
export const isWorkspaceId = (id: string | null | undefined): id is string =>
  typeof id === 'string' && /^[0-9A-HJKMNP-TV-Z]{26}$/.test(id)

async function activeWorkspaceId(): Promise<string | null> {
  const stored = typeof window === 'undefined' ? null : readDeviceStorage(WORKSPACE_KEY)
  if (isWorkspaceId(stored)) return stored
  const r = await pagesRequest<{ workspaces: Array<{ id: string }> }>('workspaces')
  const first = r.workspaces[0]?.id
  return isWorkspaceId(first) ? first : null
}

const digestUrl = (ws: string) => `/api/notifications/prefs?workspaceId=${ws}`

const hourLabel = (hour: number) => formatAppClock(hour * 60)

export function DigestPanel({
  prefs,
  onChange,
}: {
  prefs: NotificationPrefs
  onChange: (digest: NotificationPrefs['digest']) => void
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const qc = useQueryClient()
  const ws = useQuery({ queryKey: ['notifications', 'digest-ws'], queryFn: activeWorkspaceId })
  const statusQ = useQuery({
    queryKey: ['notifications', 'digest-status', ws.data],
    enabled: Boolean(ws.data),
    queryFn: () => apiGet<{ digest: DigestStatusPayload | null }>(digestUrl(ws.data as string)),
  })
  const status = statusQ.data?.digest ?? undefined
  const sendNow = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.digestSetting'),
    mutationFn: () =>
      apiSend<DigestRunPayload>(digestUrl(ws.data as string), 'POST', { action: 'send-now' }),
    onSuccess: (res) => {
      if (res.notice) void deliverLocalNotification(res.notice.title, res.notice.body)
      void qc.invalidateQueries({ queryKey: ['notifications', 'digest-status'] })
    },
  })
  const digest = prefs.digest
  const on = digest.frequency !== 'off'
  const calendarPref = useStoredSetting<string>('language.calendar')
  const numeralsPref = useStoredSetting<string>('language.numerals')
  const when = (ms: number) => digestWhenLabel(ms, locale, calendarPref, numeralsPref)
  const waiting = status?.preview?.sections.reduce((n, s) => n + s.total, 0) ?? 0
  return (
    <section className="panel space-y-3" aria-labelledby="nc-digest">
      <div className="flex flex-wrap items-center gap-2">
        <Mail className="h-4 w-4 text-ac-text" aria-hidden />
        <h3 id="nc-digest" className="text-sm font-semibold">
          {t('notif.digest.title')}
        </h3>
        {on && status?.held ? <Badge tone="warning">{t('notif.digest.held')}</Badge> : null}
      </div>
      <p className="text-sm text-tertiary">{t('notif.digest.description')}</p>
      {statusQ.isError ? (
        <LocalizedLoadFailure
          error={statusQ.error}
          what={t('failure.what.digestStatus')}
          onRetry={() => void statusQ.refetch()}
        />
      ) : null}
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-44">
          <SelectField
            label={t('notif.digest.frequency')}
            value={digest.frequency}
            onChange={(e) =>
              onChange({ ...digest, frequency: e.target.value as typeof digest.frequency })
            }
          >
            <option value="off">{t('notif.digest.off')}</option>
            <option value="hourly">{t('notif.digest.hourly')}</option>
            <option value="daily">{t('notif.digest.daily')}</option>
          </SelectField>
        </div>
        {digest.frequency === 'daily' ? (
          <div className="w-32">
            <SelectField
              label={t('notif.digest.hour')}
              value={String(digest.hour)}
              onChange={(e) => onChange({ ...digest, hour: Number(e.target.value) })}
            >
              {Array.from({ length: 24 }, (_, h) => (
                <option key={h} value={String(h)}>
                  {hourLabel(h)}
                </option>
              ))}
            </SelectField>
          </div>
        ) : null}
        {on ? (
          <Button
            variant="secondary"
            onClick={() => sendNow.mutate()}
            loading={sendNow.isPending}
            disabled={waiting === 0 || status?.held === true}
          >
            {t('notif.digest.sendNow')}
          </Button>
        ) : null}
      </div>
      {on && !statusQ.isError ? (
        <div className="space-y-1" role="status" aria-live="polite">
          <p className="text-xs text-tertiary">
            {status?.nextAt
              ? t('notif.digest.next', { when: when(status.nextAt) })
              : t('notif.digest.nextNone')}
            {status?.lastRunAt
              ? ` · ${t('notif.digest.last', { when: when(status.lastRunAt) })}`
              : ''}
          </p>
          {status?.held ? (
            <p className="text-xs text-tertiary">{t('notif.digest.heldWhy')}</p>
          ) : null}
          {sendNow.isSuccess && !sendNow.data.delivered ? (
            <p className="text-xs text-tertiary">{t('notif.digest.nothingSent')}</p>
          ) : null}
        </div>
      ) : null}
      {on && !statusQ.isError ? (
        status?.preview ? (
          <div className="rounded-xl bg-surface-sunken p-3">
            <p className="mb-1 text-xs font-medium text-secondary">
              {t('notif.digest.preview', { count: waiting })}
            </p>
            <ul className="space-y-0.5 text-sm">
              {status.preview.lines.slice(0, 12).map((line, i) => (
                <li key={i} className="whitespace-pre-wrap">
                  {line}
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="text-sm text-tertiary">{t('notif.digest.empty')}</p>
        )
      ) : null}
    </section>
  )
}

/** Mounted once in the app shell: delivers a due digest, at most once per run. */
export function DigestRunner() {
  const qc = useQueryClient()
  useQuery({
    queryKey: ['notifications', 'digest-tick'],
    refetchInterval: 5 * 60 * 1000,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      const ws = await activeWorkspaceId()
      if (!ws) return false
      const res = await apiSend<DigestRunPayload>(digestUrl(ws), 'POST', { action: 'run-if-due' })
      if (res.notice) {
        await deliverLocalNotification(res.notice.title, res.notice.body, { tag: 'digest' })
        void qc.invalidateQueries({ queryKey: ['notifications', 'digest-status'] })
      }
      return res.delivered
    },
  })
  return null
}
