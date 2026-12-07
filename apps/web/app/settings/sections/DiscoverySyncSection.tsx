'use client'

/**
 * Settings > Nearby devices and local sync (spec 26, LSYN-021 to LSYN-028).
 *
 * Every row here is a registry entry from `local-sync-defaults.ts`, so the
 * limits, defaults and copy live in one place and the settings store validates
 * against the same definition. All eight are device scope: they describe the
 * radio, the battery and the network in front of this device, so they never
 * travel in a sync payload (SET-004).
 *
 * The banner is the honest part. Stored switches are a preference, and the
 * device does not always do what the preference says: stealth forces
 * advertising off without erasing the preference, a disabled master switch
 * stops scanning, and a toggle that cannot take effect right now is greyed with
 * the reason next to it rather than quietly ignored. `resolveDiscoverySettings`
 * is the single source of that answer.
 *
 * The instance name is what other devices show, so it is measured against both
 * budgets (30 characters, 63 octets) and refused with the numbers rather than
 * silently cut. An empty name means "use this platform's short device label".
 */

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  SETTINGS_REGISTRY,
  settingDescription,
  type SettingDef,
} from '@learning-hub/core/settings/registry'
import {
  chooseSessionBudgetBytes,
  checkInstanceName,
  resolveDiscoverySettings,
  type BudgetNotice,
} from '@learning-hub/core/local-sync/settings'
import { formatNumber } from '@learning-hub/core/i18n/format-options'
import { currentNumerals } from '@/lib/format'
import { parseWholeNumber } from '@learning-hub/core/settings/study-defaults'
import { SectionHeader } from '@/components/ui/section-header'
import { Toggle } from '@/ui'
import { useStoredSetting, writeStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../settings-lane-catalogs'
import { GlassPanel } from '@/components/ui/glass-panel'

type T = (key: string, params?: Record<string, string | number>) => string

const MB = 1024 * 1024

function InstanceNameRow({ t }: { t: T }) {
  const def = SETTINGS_REGISTRY.get('discovery.instance-name') as SettingDef
  const stored = useStoredSetting<string>('discovery.instance-name')
  const [text, setText] = useState(stored)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    setText(stored)
    setSaved(false)
  }, [stored])

  const commit = () => {
    const check = checkInstanceName(text)
    if (!check.ok) {
      setError(
        check.reason === 'too-long'
          ? t('settings.discovery.instanceName.tooLong', {
              chars: check.chars,
              max: check.maxChars,
            })
          : t('settings.discovery.instanceName.tooManyBytes', {
              bytes: check.bytes,
              max: check.maxBytes,
            }),
      )
      setSaved(false)
      return
    }
    setError(null)
    setSaved(writeStoredSetting('discovery.instance-name', check.isDefault ? '' : check.value))
  }

  return (
    <div className="space-y-1.5">
      <label htmlFor="discovery.instance-name" className="label">
        {t(def.labelKey)}
      </label>
      <p className="text-sm text-tertiary" id="discovery.instance-name-d">
        {settingDescription(def, t)}
      </p>
      <input
        id="discovery.instance-name"
        value={text}
        dir="auto"
        maxLength={64}
        placeholder={t('settings.discovery.instanceName.placeholder')}
        aria-invalid={error ? true : undefined}
        aria-describedby={`discovery.instance-name-d discovery.instance-name-e`}
        onChange={(e) => {
          setText(e.target.value)
          setError(null)
          setSaved(false)
        }}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && commit()}
        className="min-h-11 w-full max-w-sm rounded-[16px] border border-line bg-transparent px-3"
      />
      <p
        id="discovery.instance-name-e"
        role={error ? 'alert' : undefined}
        className="text-sm text-danger-text"
      >
        {error ?? ''}
      </p>
      {saved && !error ? (
        <p className="text-sm text-secondary">{t('settings.discovery.instanceName.saved')}</p>
      ) : null}
    </div>
  )
}

function BudgetRow({ t, locale }: { t: T; locale: string }) {
  const def = SETTINGS_REGISTRY.get('sync.session-budget-bytes') as SettingDef
  const bytes = useStoredSetting<number>('sync.session-budget-bytes')
  const toMb = (value: number) => Math.round(value / MB)
  const [text, setText] = useState(String(toMb(bytes)))
  const [bad, setBad] = useState(false)
  const [notice, setNotice] = useState<BudgetNotice | null>(null)

  useEffect(() => {
    setText(String(toMb(bytes)))
    setNotice(null)
  }, [bytes])

  const minMb = toMb(def.min ?? 0)
  const maxMb = toMb(def.max ?? 0)
  // The fourth argument is the numerals preference; without it formatNumber resolves to Latin.
  const fmt = (n: number) =>
    formatNumber(n, locale, { maximumFractionDigits: 1 }, currentNumerals())
  const readout =
    bytes >= 1024 * MB
      ? t('settings.sync.sessionBudget.readoutGb', { gb: fmt(bytes / (1024 * MB)) })
      : t('settings.sync.sessionBudget.readoutMb', { mb: fmt(toMb(bytes)) })

  const commit = () => {
    const n = parseWholeNumber(text)
    if (n === null) {
      setBad(true)
      setNotice(null)
      return
    }
    setBad(false)
    const choice = chooseSessionBudgetBytes(n * MB)
    writeStoredSetting('sync.session-budget-bytes', choice.bytes)
    setNotice(choice.notice)
    setText(String(toMb(choice.bytes)))
  }

  const noticeText = (value: BudgetNotice | null): string => {
    if (value === 'below-minimum')
      return t('settings.sync.sessionBudget.notice.belowMinimum', { min: minMb })
    if (value === 'above-maximum')
      return t('settings.sync.sessionBudget.notice.aboveMaximum', { max: maxMb })
    if (value === 'rounded-down')
      return t('settings.sync.sessionBudget.notice.roundedDown', { value: text })
    return ''
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor="sync.session-budget-bytes" className="label">
          {t(def.labelKey)}
        </label>
        <span className="text-sm tabular-nums text-tertiary">{readout}</span>
      </div>
      <p className="text-sm text-tertiary" id="sync.session-budget-bytes-d">
        {settingDescription(def, t)}
      </p>
      <div className="flex items-center gap-2">
        <input
          id="sync.session-budget-bytes"
          inputMode="numeric"
          dir="ltr"
          value={text}
          aria-invalid={bad ? true : undefined}
          aria-describedby="sync.session-budget-bytes-d sync.session-budget-bytes-e"
          onChange={(e) => {
            setText(e.target.value)
            setBad(false)
            setNotice(null)
          }}
          onBlur={commit}
          onKeyDown={(e) => e.key === 'Enter' && commit()}
          className="min-h-11 w-28 rounded-[16px] border border-line bg-transparent px-3 tabular-nums"
        />
        <span className="text-sm text-tertiary">{t('settings.sync.sessionBudget.unit')}</span>
      </div>
      <p
        id="sync.session-budget-bytes-e"
        role={bad || notice ? 'status' : undefined}
        className="text-sm text-secondary"
      >
        {bad
          ? t('settings.sync.sessionBudget.bad', { min: minMb, max: maxMb })
          : noticeText(notice)}
      </p>
    </div>
  )
}

export function DiscoverySyncSection() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const enabled = useStoredSetting<boolean>('discovery.enabled')
  const advertise = useStoredSetting<boolean>('discovery.advertise')
  const backgroundScan = useStoredSetting<boolean>('discovery.background-scan')
  const advertiseScreenOff = useStoredSetting<boolean>('discovery.advertise-screen-off')
  const stealth = useStoredSetting<boolean>('discovery.stealth')
  const onDemand = useStoredSetting<boolean>('sync.attachments-on-demand')

  const stealthDef = SETTINGS_REGISTRY.get('discovery.stealth') as SettingDef
  const effective = resolveDiscoverySettings({
    enabled,
    advertise,
    backgroundScan,
    advertiseScreenOff,
    stealth,
  })
  const advertisingLocked = effective.lockedToggles.includes('advertise')
  const screenOffLocked = effective.lockedToggles.includes('advertise-screen-off')
  const scanLocked = effective.lockedToggles.includes('background-scan')

  return (
    <GlassPanel
      as="section"
      id="settings-discovery-sync"
      radius={18}
      className="p-4 scroll-mt-32 space-y-5 md:scroll-mt-24"
    >
      <SectionHeader title={t('settings.section.discoverySync')} />

      <div className="space-y-1 rounded-[16px] border border-line px-3 py-2">
        <p className="text-sm text-secondary">
          {effective.scanning
            ? t('settings.discovery.effective.scanning')
            : t('settings.discovery.effective.notScanning')}
        </p>
        <p className="text-sm text-tertiary">
          {effective.advertising
            ? t('settings.discovery.effective.discoverable')
            : t('settings.discovery.effective.hidden')}
        </p>
        {effective.overrides.includes('stealth') ? (
          <p className="text-sm text-tertiary">{t('settings.discovery.effective.stealthNote')}</p>
        ) : null}
      </div>

      <Toggle
        checked={enabled}
        onChange={(next) => writeStoredSetting('discovery.enabled', next)}
        label={t((SETTINGS_REGISTRY.get('discovery.enabled') as SettingDef).labelKey)}
        description={t((SETTINGS_REGISTRY.get('discovery.enabled') as SettingDef).descriptionKey)}
      />

      <Toggle
        checked={advertise}
        disabled={advertisingLocked}
        onChange={(next) => writeStoredSetting('discovery.advertise', next)}
        label={t((SETTINGS_REGISTRY.get('discovery.advertise') as SettingDef).labelKey)}
        description={
          advertisingLocked
            ? t('settings.discovery.advertise.blockedByStealth')
            : t((SETTINGS_REGISTRY.get('discovery.advertise') as SettingDef).descriptionKey)
        }
      />

      <InstanceNameRow t={t} />

      <Toggle
        checked={backgroundScan}
        disabled={scanLocked || !enabled}
        onChange={(next) => writeStoredSetting('discovery.background-scan', next)}
        label={t((SETTINGS_REGISTRY.get('discovery.background-scan') as SettingDef).labelKey)}
        description={
          scanLocked
            ? t('settings.discovery.backgroundScan.blockedByBattery')
            : !enabled
              ? t('settings.discovery.backgroundScan.blockedByDiscovery')
              : t((SETTINGS_REGISTRY.get('discovery.background-scan') as SettingDef).descriptionKey)
        }
      />

      <Toggle
        checked={advertiseScreenOff}
        disabled={screenOffLocked || advertisingLocked || !advertise}
        onChange={(next) => writeStoredSetting('discovery.advertise-screen-off', next)}
        label={t((SETTINGS_REGISTRY.get('discovery.advertise-screen-off') as SettingDef).labelKey)}
        description={
          screenOffLocked
            ? t('settings.discovery.advertiseScreenOff.blockedByBattery')
            : advertisingLocked || !advertise
              ? t('settings.discovery.advertiseScreenOff.blockedByAdvertise')
              : t(
                  (SETTINGS_REGISTRY.get('discovery.advertise-screen-off') as SettingDef)
                    .descriptionKey,
                )
        }
      />

      <div className="space-y-1">
        <Toggle
          checked={stealth}
          onChange={(next) => writeStoredSetting('discovery.stealth', next)}
          label={t((SETTINGS_REGISTRY.get('discovery.stealth') as SettingDef).labelKey)}
          description={t((SETTINGS_REGISTRY.get('discovery.stealth') as SettingDef).descriptionKey)}
        />
        {stealthDef.audienceNote ? (
          <p className="text-sm text-tertiary">{t(stealthDef.audienceNote)}</p>
        ) : null}
      </div>

      <BudgetRow t={t} locale={locale} />

      <div className="space-y-1">
        <Toggle
          checked={onDemand}
          onChange={(next) => writeStoredSetting('sync.attachments-on-demand', next)}
          label={t((SETTINGS_REGISTRY.get('sync.attachments-on-demand') as SettingDef).labelKey)}
          description={t(
            (SETTINGS_REGISTRY.get('sync.attachments-on-demand') as SettingDef).descriptionKey,
          )}
        />
        <p className="text-sm text-tertiary">{t('settings.sync.attachmentsOnDemand.note')}</p>
      </div>

      <p className="text-sm text-tertiary">{t('settings.discoverySync.deviceNote')}</p>

      {/* The paired-devices page (/settings/devices) is the full view: every paired device, the
          platform facts and discovery in one place. Nothing linked to it, so it could only be
          reached by typing the URL; the settings section that talks about devices is where a
          reader looks for it. */}
      <p className="text-sm">
        <Link href="/settings/devices" className="underline">
          {t('devices.title')}
        </Link>
      </p>
    </GlassPanel>
  )
}
