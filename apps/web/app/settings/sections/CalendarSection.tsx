'use client'

/**
 * Settings > Calendar and time (spec 13 CAL-001 to CAL-004, SET-021 to SET-026).
 *
 * Rows come from the core registry (`L3_SETTING_DEFS`), so labels, options and
 * limits cannot drift from the spec. Values are stored with the same
 * `writeStoredSetting` every other section uses, which validates against the
 * registry before writing.
 *
 * Two things are not plain rows:
 * - the time zone, which never changes on its own: when the device zone differs from the saved
 *   one a banner names both and waits for a choice (CAL-004 rule 3);
 * - the preview line, which formats today with the chosen zone, date order and
 *   clock cycle so the effect of a change is visible at once.
 */

import { useEffect, useMemo, useState } from 'react'
import {
  formatDatePref,
  formatTimePref,
  resolveCalendarPrefs,
} from '@learning-hub/core/settings/calendar-prefs'
import { optionKey } from '@learning-hub/core/settings/l3-definitions'
import {
  SETTINGS_REGISTRY,
  settingDescription,
  settingOptionParams,
} from '@learning-hub/core/settings/registry'
import type { SettingDef } from '@learning-hub/core/settings/registry'
import { detectDeviceZone, listZones, zoneChangePrompt } from '@learning-hub/core/time-prefs/zone'
import { Button, Callout, SelectField, Toggle } from '@/ui'
import { SectionHeader } from '@/components/ui/section-header'
import { FeedsPanel, PausesPanel } from './PausesAndFeeds'
import { useStoredSetting, writeStoredSetting } from '@/lib/settings-store'
import { writeDeviceStorage } from '@/lib/device-storage'
import { useAppTranslator } from '@/lib/use-app-translator'
import { formatAppClock } from '@/lib/format'
import '../settings-lane-catalogs'
import { GlassPanel } from '@/components/ui/glass-panel'

const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const
const DISMISS_KEY = 'lh-zone-dismissed'

function readDismissed(): string[] {
  try {
    const v = JSON.parse(window.localStorage.getItem(DISMISS_KEY) ?? '[]') as unknown
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

export function CalendarSection() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)

  const weekStart = useStoredSetting<string>('calendar.week-start')
  const weekendAuto = useStoredSetting<boolean>('calendar.weekend-auto')
  const weekend = useStoredSetting<string[]>('calendar.weekend')
  const timezone = useStoredSetting<string>('calendar.timezone')
  const dayStart = useStoredSetting<number>('calendar.day-start-hour')
  const hijri = useStoredSetting<string>('calendar.hijri')
  const dateFormat = useStoredSetting<string>('calendar.date-format')
  const timeFormat = useStoredSetting<string>('calendar.time-format')

  const def = (id: string) => SETTINGS_REGISTRY.get(id) as SettingDef
  const enumOptions = (id: string) =>
    (def(id).options ?? []).map((o) => (
      <option key={o} value={o}>
        {t(optionKey(def(id), o), settingOptionParams(def(id), o))}
      </option>
    ))

  // The device zone is read after mount: the server render has no device.
  const [device, setDevice] = useState<string | null>(null)
  const [dismissed, setDismissed] = useState<string[]>([])
  const [now, setNow] = useState<Date | null>(null)
  useEffect(() => {
    setDevice(detectDeviceZone())
    setDismissed(readDismissed())
    setNow(new Date())
  }, [])

  const prefs = useMemo(
    () =>
      resolveCalendarPrefs(
        {
          weekStart,
          weekendAuto,
          weekend,
          timezone,
          dayStartHour: dayStart,
          hijri,
          dateFormat,
          timeFormat,
        },
        locale,
        device ?? 'UTC',
      ),
    [
      weekStart,
      weekendAuto,
      weekend,
      timezone,
      dayStart,
      hijri,
      dateFormat,
      timeFormat,
      locale,
      device,
    ],
  )

  // Offer to switch only when a zone is saved and differs from the device.
  const prompt =
    device && now && timezone ? zoneChangePrompt(timezone, device, now, dismissed) : null

  const zones = useMemo(() => listZones(), [])

  const toggleDay = (id: string, on: boolean) => {
    const next = on ? [...new Set([...weekend, id])] : weekend.filter((d) => d !== id)
    writeStoredSetting('calendar.weekend', next)
  }

  return (
    <GlassPanel
      as="section"
      id="settings-calendar"
      radius={18}
      className="p-4 scroll-mt-32 space-y-4 md:scroll-mt-24"
    >
      <SectionHeader title={t('settings.section.calendar')} />

      {prompt ? (
        <Callout tone="cyan" title={t('settings.calendar.timezone.travelTitle')}>
          <p>{t('settings.calendar.timezone.travelBody', { from: prompt.from, to: prompt.to })}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button onClick={() => writeStoredSetting('calendar.timezone', prompt.to)}>
              {t('settings.calendar.timezone.travelSwitch', { to: prompt.to })}
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                const next = [...dismissed, prompt.to]
                writeDeviceStorage(DISMISS_KEY, JSON.stringify(next))
                setDismissed(next)
              }}
            >
              {t('settings.calendar.timezone.travelKeep', { from: prompt.from })}
            </Button>
          </div>
        </Callout>
      ) : null}

      <SelectField
        label={t(def('calendar.week-start').labelKey)}
        hint={t(def('calendar.week-start').descriptionKey)}
        value={weekStart}
        onChange={(e) => writeStoredSetting('calendar.week-start', e.target.value)}
      >
        {enumOptions('calendar.week-start')}
      </SelectField>

      <Toggle
        checked={weekendAuto}
        onChange={(next) => writeStoredSetting('calendar.weekend-auto', next)}
        label={t(def('calendar.weekend-auto').labelKey)}
        description={t(def('calendar.weekend-auto').descriptionKey)}
      />
      {!weekendAuto ? (
        <fieldset className="space-y-2">
          <legend className="label">{t(def('calendar.weekend').labelKey)}</legend>
          <p className="text-sm text-tertiary">{t(def('calendar.weekend').descriptionKey)}</p>
          <div className="flex flex-wrap gap-2">
            {WEEKDAYS.map((d) => (
              <label
                key={d}
                className="inline-flex min-h-11 min-w-11 cursor-pointer items-center gap-2 rounded-lg border border-line px-3 py-0.5 [@media(pointer:coarse)]:min-h-11"
              >
                <input
                  type="checkbox"
                  checked={weekend.includes(d)}
                  onChange={(e) => toggleDay(d, e.target.checked)}
                />
                <span>{t(`settings.calendar.weekday.${d}`)}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}

      <SelectField
        label={t(def('calendar.timezone').labelKey)}
        hint={t(def('calendar.timezone').descriptionKey)}
        value={timezone}
        onChange={(e) => writeStoredSetting('calendar.timezone', e.target.value)}
      >
        <option value="">
          {t('settings.calendar.timezone.followDevice', { zone: device ?? '' })}
        </option>
        {zones.map((z) => (
          <option key={z} value={z}>
            {z}
          </option>
        ))}
      </SelectField>

      <SelectField
        label={t(def('calendar.day-start-hour').labelKey)}
        hint={t(def('calendar.day-start-hour').descriptionKey)}
        value={String(dayStart)}
        onChange={(e) => writeStoredSetting('calendar.day-start-hour', Number(e.target.value))}
      >
        {[0, 1, 2, 3, 4, 5, 6].map((h) => (
          <option key={h} value={h}>
            {formatAppClock(h * 60)}
          </option>
        ))}
      </SelectField>

      <SelectField
        label={t(def('calendar.hijri').labelKey)}
        hint={t(def('calendar.hijri').descriptionKey)}
        value={hijri}
        onChange={(e) => writeStoredSetting('calendar.hijri', e.target.value)}
      >
        {enumOptions('calendar.hijri')}
      </SelectField>

      <SelectField
        label={t(def('calendar.date-format').labelKey)}
        hint={t(def('calendar.date-format').descriptionKey)}
        value={dateFormat}
        onChange={(e) => writeStoredSetting('calendar.date-format', e.target.value)}
      >
        {enumOptions('calendar.date-format')}
      </SelectField>

      <SelectField
        label={t(def('calendar.time-format').labelKey)}
        hint={settingDescription(def('calendar.time-format'), t)}
        value={timeFormat}
        onChange={(e) => writeStoredSetting('calendar.time-format', e.target.value)}
      >
        {enumOptions('calendar.time-format')}
      </SelectField>

      {now ? (
        <p className="text-sm text-secondary" data-testid="calendar-preview">
          {t('settings.calendar.preview', {
            date: formatDatePref(now, prefs, locale),
            time: formatTimePref(now, prefs, locale),
          })}{' '}
          ({prefs.zone})
        </p>
      ) : null}
      <PausesPanel t={t} zone={prefs.zone} dayStartHour={prefs.dayStartHour} />
      <FeedsPanel t={t} />
    </GlassPanel>
  )
}
