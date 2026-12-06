'use client'

/**
 * Notification center additions (NTF-002, NTF-006, NTF-007).
 *
 * - `ChannelDetails`: for every channel, what it sends, the most it sends and
 *   what is lost when it is off, plus an optional allowed-hours window that
 *   only narrows the day. Edits go through the same draft and Save as the rest
 *   of the center.
 * - `SuppressionFeed`: the "why did I not get it" list, grouped by day in the
 *   user's own zone, held items only, 30 days.
 */

import {
  NOTIFICATION_CHANNEL_IDS,
  type NotificationChannelId,
  type NotificationLogEntry,
  type NotificationPrefs,
} from '@learning-hub/core/notification-center'
  CHANNEL_POLICY,
  SUPPRESSION_RETENTION_DAYS,
  buildSuppressionFeed,
} from '@learning-hub/core/notification-center/gate'
import { NOTIFICATION_CHANNEL_IDS, type NotificationChannelId, type NotificationLogEntry, type NotificationPrefs } from '@learning-hub/core/notification-center'
import { CHANNEL_POLICY, SUPPRESSION_RETENTION_DAYS, buildSuppressionFeed } from '@learning-hub/core/notification-center/gate'
import { NOTIFICATION_CHANNELS } from '@learning-hub/core/notification-center'
import { Button } from '@/ui'
import { channelTitle } from '@/lib/notification-channel-copy'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l3-designer-settings'

type Hours = { start: string; end: string }

export function ChannelDetails({
  prefs,
  onHours,
}: {
  prefs: NotificationPrefs
  onHours: (id: NotificationChannelId, hours: Hours | null) => void
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  return (
    <section className="panel space-y-3" aria-labelledby="nc-channel-details">
      <h3 id="nc-channel-details" className="text-sm font-semibold">
        {t('notifications.extras.channels.title')}
      </h3>
      <ul className="space-y-3">
        {NOTIFICATION_CHANNEL_IDS.map((id) => {
          const pol = CHANNEL_POLICY[id]
          const hours = prefs.channelHours?.[id] ?? null
          return (
            <li key={id} className="space-y-1 rounded-[16px] border border-line p-3">
              <p className="text-sm font-medium">{channelTitle(t, id)}</p>
              <p className="text-sm text-secondary">{t(pol.descriptionKey)}</p>
              <p className="text-xs text-tertiary">
                {t('notifications.extras.channels.frequency')}: {t(pol.maxFrequencyKey)}
              </p>
              <p className="text-xs text-tertiary">
                {t('notifications.extras.channels.ifOff')}: {t(pol.offConsequenceKey)}
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1 text-sm">
                <span>{t('notifications.extras.channels.hours')}</span>
                <input
                  type="time"
                  aria-label={t('notif.quiet.from')}
                  className="input min-h-11"
                  value={hours?.start ?? ''}
                  onChange={(e) =>
                    onHours(id, { start: e.target.value || '00:00', end: hours?.end ?? '23:59' })
                  }
                />
                <span>{t('notifications.extras.channels.hoursTo')}</span>
                <input
                  type="time"
                  aria-label={t('notif.quiet.until')}
                  className="input min-h-11"
                  value={hours?.end ?? ''}
                  onChange={(e) =>
                    onHours(id, { start: hours?.start ?? '00:00', end: e.target.value || '23:59' })
                  }
                />
                {hours ? (
                  <Button variant="ghost" onClick={() => onHours(id, null)}>
                    {t('notifications.extras.channels.hoursClear')}
                  </Button>
                ) : null}
              </div>
              {hours ? (
                <p className="text-xs text-tertiary">
                  {t('notifications.extras.channels.hoursNote')}
                </p>
              ) : null}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export function SuppressionFeed({
  entries,
  zone,
  dayStartHour = 0,
}: {
  entries: readonly NotificationLogEntry[]
  zone: string
  dayStartHour?: number
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const days = buildSuppressionFeed(entries, new Date(), zone, dayStartHour)
  return (
    <section className="panel space-y-3" aria-labelledby="nc-feed">
      <h3 id="nc-feed" className="text-sm font-semibold">
        {t('notifications.extras.history.title')}
      </h3>
      {days.length === 0 ? (
        <p className="text-sm text-tertiary">{t('notifications.extras.history.empty')}</p>
      ) : (
        days.map((d) => (
          <div key={d.dayKey} className="space-y-1">
            <h4 className="text-xs font-medium text-tertiary" dir="ltr">
              {d.dayKey}
            </h4>
            <ul className="divide-y divide-line">
              {d.rows.map((r, i) => (
                <li
                  key={`${r.at}-${i}`}
                  className="flex flex-wrap items-baseline gap-x-3 py-2 text-sm"
                >
                  <span className="min-w-0 flex-1 truncate">{r.title}</span>
                  <span className="text-xs text-tertiary">{r.reason}</span>
                  <time className="text-xs text-tertiary" dateTime={r.at}>
                    {new Date(r.at).toLocaleTimeString(locale, {
                      timeZone: zone,
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </time>
                </li>
              ))}
            </ul>
          </div>
        ))
      )}
      <p className="text-xs text-tertiary">
        {t('notifications.extras.history.retention', { days: SUPPRESSION_RETENTION_DAYS })}
      </p>
    </section>
  )
}
