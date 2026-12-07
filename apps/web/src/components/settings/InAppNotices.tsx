'use client'

/**
 * Settings > While the app is open: the in-app notice controls (spec 08 file
 * 34, AMB-3201, AMB-3203, AMB-3205).
 *
 * These are a different channel from the reminder controls above them on the
 * page. Reminders are delivered by the server and leave the app; these decide
 * what the app itself says while it is open, on this device. The copy is
 * deliberately different words, never shared strings, so the two controls
 * cannot drift into one confusing control.
 *
 * The values are the registry's own ids and they are read by the notice rules
 * (`lib/notice-policy`), so the control and the behaviour are the same thing.
 */

import React from 'react'
import { BellRing } from 'lucide-react'
import { type createTranslator } from '@learning-hub/core/i18n'
import { SectionHeader } from '@/components/ui/section-header'
import { TextField, Toggle } from '@/ui'
import { minutesToTime, timeToMinutes } from '@/lib/notice-policy'
import { useStoredSetting, writeStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import './settings-lane-catalogs'
import { GlassPanel } from '@/components/ui/glass-panel'

type T = ReturnType<typeof createTranslator>['t']

export interface InAppNoticesViewProps {
  enabled: boolean
  startMin: number
  endMin: number
  breakReminder: boolean
  sessionEnd: boolean
  t: T
  onEnabled: (next: boolean) => void
  onStart: (minutes: number) => void
  onEnd: (minutes: number) => void
  onBreakReminder: (next: boolean) => void
  onSessionEnd: (next: boolean) => void
}

/** Presentational half, so the rendered copy and wiring can be tested. */
export function InAppNoticesView({
  enabled,
  startMin,
  endMin,
  breakReminder,
  sessionEnd,
  t,
  onEnabled,
  onStart,
  onEnd,
  onBreakReminder,
  onSessionEnd,
}: InAppNoticesViewProps) {
  return (
    <GlassPanel
      as="section"
      id="settings-in-app-notices"
      radius={18}
      className="p-4 scroll-mt-32 space-y-3 md:scroll-mt-24"
    >
      <SectionHeader icon={BellRing} title={t('settings.inAppNotices.heading')} />
      <p className="text-xs text-tertiary">{t('settings.inAppNotices.intro')}</p>

      <Toggle
        checked={enabled}
        onChange={onEnabled}
        label={t('settings.inAppNotices.quiet.label')}
      />
      {enabled && (
        <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
          <TextField
            label={t('settings.inAppNotices.quiet.start')}
            type="time"
            value={minutesToTime(startMin)}
            onChange={(e) => {
              const next = timeToMinutes(e.target.value)
              if (next !== null) onStart(next)
            }}
          />
          <TextField
            label={t('settings.inAppNotices.quiet.end')}
            type="time"
            value={minutesToTime(endMin)}
            onChange={(e) => {
              const next = timeToMinutes(e.target.value)
              if (next !== null) onEnd(next)
            }}
          />
        </div>
      )}
      <p className="text-xs text-tertiary">{t('settings.inAppNotices.quiet.hint')}</p>

      <div className="pt-1">
        <Toggle
          checked={sessionEnd}
          onChange={onSessionEnd}
          label={t('settings.notice.sessionEnd.label')}
        />
        <p className="mt-1 text-xs text-tertiary">{t('settings.notice.sessionEnd.description')}</p>
      </div>

      <div className="pt-1">
        <Toggle
          checked={breakReminder}
          onChange={onBreakReminder}
          label={t('settings.inAppNotices.breakReminder.label')}
        />
        <p className="mt-1 text-xs text-tertiary">
          {t('settings.inAppNotices.breakReminder.hint')}
        </p>
      </div>
    </GlassPanel>
  )
}

/** Container: reads and writes the registry ids the notice rules consult. */
export function InAppNotices() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const enabled = useStoredSetting<boolean>('notice.quiet-enabled') as boolean
  const startMin = useStoredSetting<number>('notice.quiet-start') as number
  const endMin = useStoredSetting<number>('notice.quiet-end') as number
  const breakReminder = useStoredSetting<boolean>('notice.break-reminder') as boolean
  const sessionEnd = useStoredSetting<boolean>('notice.session-end') as boolean

  return (
    <InAppNoticesView
      enabled={enabled}
      startMin={startMin}
      endMin={endMin}
      breakReminder={breakReminder}
      sessionEnd={sessionEnd}
      t={t}
      onEnabled={(next) => writeStoredSetting('notice.quiet-enabled', next)}
      onStart={(minutes) => writeStoredSetting('notice.quiet-start', minutes)}
      onEnd={(minutes) => writeStoredSetting('notice.quiet-end', minutes)}
      onBreakReminder={(next) => writeStoredSetting('notice.break-reminder', next)}
      onSessionEnd={(next) => writeStoredSetting('notice.session-end', next)}
    />
  )
}
