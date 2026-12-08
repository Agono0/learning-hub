'use client'

/**
 * The immersive screen's settings (spec 08, AMB-800 series: sensory safety, shortcuts, screen
 * reader, credits).
 *
 * One sheet, because the spec calls for one settings surface for motion, flashing, brightness,
 * volume and announcements. Every limit here is a hard limit from core: the flash cap, the start
 * volume and the in-app-only brightness are not preferences the reader can raise, and the sheet says
 * so instead of offering a control that would do nothing.
 *
 * Settings are per device, which is what `sensoryScope()` says: they depend on the screen and the
 * room, not on the account.
 */
import React, { useEffect, useMemo, useState } from 'react'
import { Button, Sheet, Toggle } from '@/ui'
import {
  ALLOWED_LICENSES,
  creditsLocation,
  verifyCredits,
} from '@learning-hub/core/ambient/credits'
import {
  DEFAULT_SHORTCUTS,
  firstVisitHint,
  helpSheet,
  isReserved,
  shortcutActive,
} from '@learning-hub/core/ambient/shortcuts'
import {
  ANNOUNCE_INTERVALS,
  LANDMARKS,
  controlLabel,
  screenReaderPlan,
  volumeAnnouncement,
  type AnnounceInterval,
} from '@learning-hub/core/ambient/screen-reader'
import {
  DEFAULT_SENSORY_PREFS,
  MAX_FLASHES_PER_SECOND,
  brightnessScope,
  resetSensory,
  sensoryScope,
  startVolume,
  type SensoryPrefs,
} from '@learning-hub/core/ambient/sensory'
import { readDeviceStorage, writeDeviceStorage } from '@/lib/device-storage'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import { formatPercent } from '@learning-hub/core/i18n/index'
import './ambient-lane-catalogs'

const PREFS_KEY = 'ambient.sensory.v1'
const INTERVAL_KEY = 'ambient.announce.interval'
const HINT_KEY = 'ambient.shortcuts.hint-seen'

function loadPrefs(): SensoryPrefs {
  const raw = readDeviceStorage(PREFS_KEY)
  if (raw === null) return DEFAULT_SENSORY_PREFS
  try {
    return { ...DEFAULT_SENSORY_PREFS, ...(JSON.parse(raw) as Partial<SensoryPrefs>) }
  } catch {
    return DEFAULT_SENSORY_PREFS
  }
}

export function ScenePreferencesSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  // The sign belongs to the formatter, not the template (#6951): formatPercent picks it from the
  // reader's numerals setting and keeps it in one isolated run with the digits.
  const numerals = useStoredSetting<string>('language.numerals')
  const percent = (fraction: number) =>
    formatPercent(fraction, locale, { fractionDigits: 0 }, numerals)
  const [prefs, setPrefs] = useState<SensoryPrefs>(DEFAULT_SENSORY_PREFS)
  const [interval, setInterval] = useState<AnnounceInterval>('off')
  const [hintSeen, setHintSeen] = useState(true)

  useEffect(() => {
    setPrefs(loadPrefs())
    const stored = readDeviceStorage(INTERVAL_KEY)
    if (stored !== null && (ANNOUNCE_INTERVALS as readonly string[]).includes(stored)) {
      setInterval(stored as AnnounceInterval)
    }
    setHintSeen(readDeviceStorage(HINT_KEY) !== null)
  }, [])

  const update = (change: Partial<SensoryPrefs>) => {
    const next = { ...prefs, ...change }
    setPrefs(next)
    writeDeviceStorage(PREFS_KEY, JSON.stringify(next))
  }

  const plan = useMemo(
    () => screenReaderPlan({ quiet: !prefs.announce, interval }),
    [prefs.announce, interval],
  )
  const sheet = useMemo(() => helpSheet({ ...DEFAULT_SHORTCUTS }), [])
  const credits = useMemo(() => verifyCredits([], []), [])
  const hint = firstVisitHint(hintSeen)
  const volume = volumeAnnouncement(prefs.volumeCap)

  return (
    <Sheet open={open} onClose={onClose} title={t('ambient.prefs.title')}>
      <div className="max-h-[78vh] space-y-4 overflow-y-auto pe-1 text-sm">
        <p className="text-xs text-tertiary">
          {t('ambient.prefs.scope', { scope: sensoryScope() })}
        </p>

        <section className="space-y-2">
          <h3 className="label">{t('ambient.prefs.sensory')}</h3>
          <Toggle
            label={t('ambient.prefs.motion')}
            description={t('ambient.prefs.motionHint')}
            checked={prefs.motion}
            onChange={(motion) => update({ motion })}
          />
          <Toggle
            label={t('ambient.prefs.parallax')}
            description={t('ambient.prefs.parallaxHint')}
            checked={prefs.parallax}
            onChange={(parallax) => update({ parallax })}
          />
          <Toggle
            label={t('ambient.prefs.flashSafe')}
            description={t('ambient.prefs.flashHint', { max: MAX_FLASHES_PER_SECOND })}
            checked={prefs.flashSafe}
            onChange={(flashSafe) => update({ flashSafe })}
          />
          <label className="block">
            <span className="label">{t('ambient.prefs.brightness')}</span>
            <input
              type="range"
              min={20}
              max={100}
              step={5}
              value={Math.round(prefs.brightness * 100)}
              onChange={(event) => update({ brightness: Number(event.target.value) / 100 })}
              className="w-full"
            />
            <span className="text-xs text-tertiary">
              {t('ambient.prefs.brightnessScope', { scope: brightnessScope().layer })}
            </span>
          </label>
          <label className="block">
            <span className="label">{t('ambient.prefs.volume')}</span>
            <input
              type="range"
              min={0}
              max={70}
              step={5}
              value={Math.round(prefs.volumeCap * 100)}
              onChange={(event) => update({ volumeCap: Number(event.target.value) / 100 })}
              className="w-full"
            />
            <span className="text-xs text-tertiary">
              {t('ambient.prefs.volumeStart', {
                percent: percent(startVolume(prefs, true)),
              })}
            </span>
          </label>
          <Toggle
            label={t('ambient.prefs.announce')}
            description={t('ambient.prefs.announceHint')}
            checked={prefs.announce}
            onChange={(announce) => update({ announce })}
          />
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              const next = resetSensory(true).prefs ?? DEFAULT_SENSORY_PREFS
              setPrefs(next)
              writeDeviceStorage(PREFS_KEY, JSON.stringify(next))
            }}
          >
            {t('ambient.prefs.reset')}
          </Button>
        </section>

        <section className="space-y-2">
          <h3 className="label">{t('ambient.prefs.screenReader')}</h3>
          <label className="block">
            <span className="label">{t('ambient.prefs.announceEvery')}</span>
            <select
              className="input w-full"
              value={interval}
              onChange={(event) => {
                const next = event.target.value as AnnounceInterval
                setInterval(next)
                writeDeviceStorage(INTERVAL_KEY, next)
              }}
            >
              {ANNOUNCE_INTERVALS.map((option) => (
                <option key={option} value={option}>
                  {t(`ambient.prefs.interval.${option}`)}
                </option>
              ))}
            </select>
          </label>
          <p className="text-xs text-tertiary">
            {t('ambient.prefs.landmarks', { list: plan.landmarks.join(', ') })} ·{' '}
            {t('ambient.prefs.volumeAnnounce', { percent: percent(volume.percent / 100) })}
          </p>
          <p className="text-xs text-tertiary">
            {t('ambient.prefs.controls', {
              pause: t(controlLabel('pause', 'running').label),
              task: t(controlLabel(LANDMARKS[1], null).label),
            })}
          </p>
        </section>

        <section className="space-y-2">
          <h3 className="label">{t('ambient.prefs.shortcuts')}</h3>
          {hint.show ? <p className="text-xs text-tertiary">{t(hint.key)}</p> : null}
          <ul className="space-y-1">
            {sheet.rows.map((row) => (
              <li key={row.combo} className="flex items-center gap-2">
                <kbd className="rounded border border-neutral-200 dark:border-(--hub-border) px-1.5 py-0.5 text-xs">
                  {row.combo}
                </kbd>
                <span className="flex-1 truncate">{t(`ambient.shortcut.${row.action}`)}</span>
                <span className="text-xs text-tertiary">
                  {isReserved(row.combo)
                    ? t('ambient.prefs.reserved')
                    : shortcutActive(row.combo, false)
                      ? t('ambient.prefs.active')
                      : t('ambient.prefs.inactive')}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-1">
          <h3 className="label">{t('ambient.prefs.credits')}</h3>
          <p className="text-xs text-tertiary">
            {credits.ok
              ? t('ambient.prefs.creditsOk', { where: creditsLocation().settings })
              : t('ambient.prefs.creditsErrors', { count: credits.errors.length })}
          </p>
          <p className="text-xs text-tertiary">
            {t('ambient.prefs.licenses', { list: ALLOWED_LICENSES.join(', ') })}
          </p>
        </section>

        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            writeDeviceStorage(HINT_KEY, 'seen')
            setHintSeen(true)
            onClose()
          }}
        >
          {t('ambient.prefs.close')}
        </Button>
      </div>
    </Sheet>
  )
}
