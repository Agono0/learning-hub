'use client'

/**
 * Settings > Privacy > Notifications (spec 11.05 PRM-057 with the shared-device rules in
 * `@learning-hub/core/privacy/notify-shared`). Two settings and a live preview of the line a
 * notification would carry, so the quieter default is something a person can see rather than a
 * claim in a description.
 *
 * The settings live in the registry (`privacy.notify.show-titles`, `privacy.notify.quiet-hours`),
 * which is the store every other privacy row uses; nothing new is invented here.
 */
import {
  DEFAULT_NOTIFICATION_PRIVACY,
  inQuietHours,
  notificationText,
  titlesRiskNote,
  type QuietHours,
} from '@learning-hub/core/privacy/notify-shared'
import { Callout, Toggle } from '@/ui'
import { useStoredSetting, writeStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--a16-shared-device'

/** "22-7" to quiet hours; anything else is no quiet period rather than a guess. */
export function parseQuietHours(raw: string): QuietHours | null {
  const match = /^(\d{1,2})-(\d{1,2})$/.exec(raw.trim())
  if (!match) return null
  const fromHour = Number(match[1])
  const toHour = Number(match[2])
  if (fromHour > 23 || toHour > 23) return null
  return { fromHour, toHour }
}

export function formatQuietHours(quiet: QuietHours | null): string {
  return quiet === null ? '' : `${quiet.fromHour}-${quiet.toHour}`
}

export function NotificationPrivacyPanel({ locale }: { locale?: string }) {
  const translator = useAppTranslator(locale)
  const { t, dir } = translator
  const showTitles = useStoredSetting<boolean>('privacy.notify.show-titles')
  const quietRaw = useStoredSetting<string>('privacy.notify.quiet-hours')
  const quiet = parseQuietHours(quietRaw)
  const privacy = { showTitles, quiet }
  const hour = new Date().getHours()
  const preview = notificationText(privacy, t('privacy.notify.sampleTitle'), translator)
  const quietNow = inQuietHours(quiet, hour)

  return (
    <section
      className="space-y-3"
      dir={dir}
      aria-labelledby="notification-privacy-h"
      data-testid="notification-privacy"
    >
      <div>
        <h2 id="notification-privacy-h" className="text-lg font-semibold text-strong">
          {t('privacy.notify.heading')}
        </h2>
        <p className="mt-1 text-sm text-secondary">{t('privacy.notify.intro')}</p>
      </div>
      <label className="flex items-center justify-between gap-4">
        <span className="text-sm">{t('settings.privacy.notifyTitles.label')}</span>
        <Toggle
          checked={showTitles}
          onChange={(next) => writeStoredSetting('privacy.notify.show-titles', next)}
          label={t('settings.privacy.notifyTitles.label')}
        />
      </label>
      {showTitles ? <Callout tone="warning">{titlesRiskNote(translator)}</Callout> : null}
      <label className="flex items-center justify-between gap-4">
        <span className="text-sm">{t('settings.privacy.quietHours.label')}</span>
        <input
          className="w-24 rounded border border-neutral-200 dark:border-(--hub-border) bg-white dark:bg-(--hub-panel) px-2 py-1 text-sm [@media(pointer:coarse)]:min-h-11"
          dir="ltr"
          value={quietRaw}
          placeholder={formatQuietHours(DEFAULT_NOTIFICATION_PRIVACY.quiet)}
          onChange={(event) => writeStoredSetting('privacy.notify.quiet-hours', event.target.value)}
          aria-label={t('settings.privacy.quietHours.label')}
        />
      </label>
      <p className="text-sm text-secondary" data-testid="notification-preview">
        {preview}
        {quietNow ? ` - ${t('privacy.notify.quietNow')}` : ''}
      </p>
    </section>
  )
}
