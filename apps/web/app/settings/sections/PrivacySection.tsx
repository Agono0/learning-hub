'use client'

/**
 * Settings > Privacy (SET-038). One switch and the paragraph that says what the switch counts.
 *
 * The paragraph stays with the switch: it is the only thing on the page that says what "usage
 * counts" means, and it used to sit several sections below the control it explains.
 */
import React from 'react'
import { SectionHeader } from '@/components/ui/section-header'
import { SETTINGS_REGISTRY, type SettingDef } from '@learning-hub/core/settings/registry'
import { useStoredSetting, writeStoredSetting } from '@/lib/settings-store'
import '../settings-lane-catalogs'

type T = (key: string, params?: Record<string, string | number>) => string

/** One switch, written where its id is named so the wiring ratchet can see the pair. */
function ToggleRow({ id, t, disabled }: { id: string; t: T; disabled?: boolean }) {
  const def = SETTINGS_REGISTRY.get(id) as SettingDef
  const value = useStoredSetting<boolean>(id)
  return (
    <ToggleFrame
      id={id}
      label={t(def.labelKey)}
      hint={t(def.descriptionKey)}
      checked={value}
      disabled={disabled}
      onChange={(next) => writeStoredSetting(id, next)}
    />
  )
}
import { ToggleFrame } from './rows'
import { useAppTranslator } from '@/lib/use-app-translator'
import { GlassPanel } from '@/components/ui/glass-panel'

/**
 * The one analytics switch, writing both keys it governs: `privacy.telemetry`, the switch this row
 * shows and the person sets, and `privacy.analytics.mode`, the device key the analytics module
 * reads. The two drifted apart once - the visible switch was read by nothing and the module's key
 * was on no screen, so the switch said off while counts were being sent - so the row names both ids
 * and writes them together, and the wiring ratchet checks both pairs on every run.
 */
function AnalyticsConsentRow({ t }: { t: T }) {
  const def = SETTINGS_REGISTRY.get('privacy.telemetry') as SettingDef
  const value = useStoredSetting<boolean>('privacy.telemetry')
  return (
    <ToggleFrame
      id="privacy.telemetry"
      label={t(def.labelKey)}
      hint={t(def.descriptionKey)}
      checked={value}
      onChange={(next) => {
        writeStoredSetting('privacy.telemetry', next)
        writeStoredSetting('privacy.analytics.mode', next ? 'on' : 'off')
      }}
    />
  )
}

/**
 * The microphone consent lives here, not only inside the capture HUD: a learner who closed the HUD
 * must still be able to see the stored answer and change it. The row reads the same setting the
 * dictation start reads, so what it shows is what the gate will see on the next press.
 */
function MicrophoneRow({ t }: { t: T }) {
  const def = SETTINGS_REGISTRY.get('voice.speech-consent') as SettingDef
  const value = useStoredSetting<string>('voice.speech-consent')
  const state =
    value === 'granted'
      ? t('capture.dictation.settingStateGranted')
      : value === 'declined'
        ? t('capture.dictation.settingStateDeclined')
        : t('capture.dictation.settingStateUnasked')
  return (
    <div className="space-y-2" data-testid="settings-microphone-consent">
      <p className="text-sm font-medium text-strong">{t(def.labelKey)}</p>
      <p className="text-sm text-tertiary">{state}</p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm [@media(pointer:coarse)]:min-h-11 dark:border-(--hub-border)"
          aria-pressed={value === 'granted'}
          onClick={() => writeStoredSetting('voice.speech-consent', 'granted')}
        >
          {t('capture.dictation.settingAllow')}
        </button>
        <button
          type="button"
          className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm dark:border-(--hub-border)"
          aria-pressed={value === 'declined'}
          onClick={() => writeStoredSetting('voice.speech-consent', 'declined')}
        >
          {t('capture.dictation.settingDeny')}
        </button>
      </div>
    </div>
  )
}

export function PrivacySection() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)

  return (
    <GlassPanel
      as="section"
      id="settings-privacy"
      radius={18}
      className="p-4 scroll-mt-32 space-y-4 md:scroll-mt-24"
    >
      <SectionHeader title={t('settings.section.privacy')} />
      <AnalyticsConsentRow t={t} />
      <p className="text-sm text-tertiary">{t('settings.privacy.telemetry.collected')}</p>
      <MicrophoneRow t={t} />
    </GlassPanel>
  )
}
