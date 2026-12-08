'use client'

/**
 * Settings > Practice times (optional) (spec 08 file 04, AMB-306).
 *
 * Off by default and shown as an ordinary optional section; nothing is
 * prompted. The city is picked from a fixed list and the clock offset
 * comes from the device clock, so location is never read. Turning the
 * switch off calls the server to drop the prayer anchor from habits
 * (habits and history stay) and says how many changed. The copy makes no
 * claim of religious merit and no ruling, only a one minute tolerance note.
 */
import { useEffect, useState } from 'react'
import {
  PRACTICE_CITIES,
  PRACTICE_METHODS,
  findCity,
  prayerTimes,
  PRAYER_NAMES,
  validatePracticeProfile,
  type PracticeMethod,
  type PracticeProfile,
} from '@learning-hub/core/practices/prayer'
import { formatAppClock } from '@/lib/format'
import { SETTINGS_REGISTRY } from '@learning-hub/core/settings/registry'
import { Toggle } from '@/ui'
import { SectionHeader } from '@/components/ui/section-header'
import { useStoredSetting, writeStoredSetting } from '@/lib/settings-store'
import { apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../settings-lane-catalogs'
import { GlassPanel } from '@/components/ui/glass-panel'
import { TemporalInput } from '@/components/ui/temporal-input'

export function PracticeSection() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const enabled = useStoredSetting<boolean>('practice.enabled')
  const method = useStoredSetting<string>('practice.method') as PracticeMethod
  const cityId = useStoredSetting<string>('practice.city')
  const from = useStoredSetting<string>('practice.ramadan-from')
  const to = useStoredSetting<string>('practice.ramadan-to')
  const [note, setNote] = useState<string | null>(null)
  const [times, setTimes] = useState<{ name: string; value: string }[]>([])

  const def = (id: string) => SETTINGS_REGISTRY.get(id)!
  const city = findCity(cityId)

  // Prayer times are computed in an effect: they depend on the device clock,
  // so rendering them on the server would not match the first client paint.
  useEffect(() => {
    if (!enabled || !city) {
      setTimes([])
      return
    }
    const now = new Date()
    const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
    const tzHours = -now.getTimezoneOffset() / 60
    const result = prayerTimes(date, city, method, tzHours)
    setTimes(
      PRAYER_NAMES.map((p) => ({
        name: t(`habits.practice.prayer.${p}`),
        value: result[p] === null ? '-' : formatAppClock(result[p]!),
      })),
    )
    // t is stable per locale; the other inputs are the real dependencies.
  }, [enabled, city, method, locale])

  const profile: PracticeProfile = {
    enabled,
    method,
    city: cityId === 'none' ? '' : cityId,
    ramadanRange: from && to ? { from, to } : null,
  }
  const problems = enabled ? validatePracticeProfile(profile) : []

  const toggle = async (next: boolean) => {
    writeStoredSetting('practice.enabled', next)
    setNote(null)
    if (!next) {
      try {
        const res = await apiSend<{ count: number }>('/api/habits/practice-off', 'POST', {})
        if (res.count > 0) {
          setNote(t('habits.practice.removed', { count: res.count }))
        }
      } catch {
        // The switch is already off; the anchors are cleaned on the next try.
      }
    }
  }

  return (
    <GlassPanel
      as="section"
      id="settings-practice"
      radius={18}
      className="p-4 scroll-mt-32 space-y-4 md:scroll-mt-24"
    >
      <SectionHeader title={t('settings.section.practice')} />
      <Toggle
        checked={enabled}
        onChange={(next) => void toggle(next)}
        label={t(def('practice.enabled').labelKey)}
        description={t(def('practice.enabled').descriptionKey)}
      />
      {note && <p className="text-sm text-secondary">{note}</p>}

      {enabled && (
        <div className="space-y-3">
          <label className="block space-y-1">
            <span className="label">{t(def('practice.method').labelKey)}</span>
            <select
              className="input"
              value={method}
              onChange={(e) => writeStoredSetting('practice.method', e.target.value)}
            >
              {PRACTICE_METHODS.map((m) => (
                <option key={m} value={m}>
                  {t(`habits.practice.method.${m}`)}
                </option>
              ))}
            </select>
            <span className="text-xs text-tertiary">
              {t(def('practice.method').descriptionKey)}
            </span>
          </label>

          <label className="block space-y-1">
            <span className="label">{t(def('practice.city').labelKey)}</span>
            <select
              className="input"
              value={cityId}
              onChange={(e) => writeStoredSetting('practice.city', e.target.value)}
            >
              <option value="none">{t('habits.practice.city.none')}</option>
              {PRACTICE_CITIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {t(`habits.practice.city.${c.id}`)}
                </option>
              ))}
            </select>
          </label>

          <div className="grid gap-2 sm:grid-cols-2">
            <label className="block space-y-1">
              <span className="label">{t(def('practice.ramadan-from').labelKey)}</span>
              <TemporalInput
                className="input"
                type="date"
                value={from}
                onChange={(e) => writeStoredSetting('practice.ramadan-from', e.target.value)}
              />
            </label>
            <label className="block space-y-1">
              <span className="label">{t(def('practice.ramadan-to').labelKey)}</span>
              <TemporalInput
                className="input"
                type="date"
                value={to}
                onChange={(e) => writeStoredSetting('practice.ramadan-to', e.target.value)}
              />
            </label>
          </div>
          {problems.length > 0 && <p className="text-sm text-tertiary">{problems[0]}</p>}

          {times.length > 0 && city && (
            <div className="space-y-1">
              <p className="label">
                {t('habits.practice.today', { city: t(`habits.practice.city.${city.id}`) })}
              </p>
              <ul className="flex flex-wrap gap-3 text-sm tabular-nums">
                {times.map((x) => (
                  <li key={x.name}>
                    {x.name} {x.value}
                  </li>
                ))}
              </ul>
              <p className="text-xs text-tertiary">{t('habits.practice.tolerance')}</p>
            </div>
          )}
        </div>
      )}
    </GlassPanel>
  )
}
