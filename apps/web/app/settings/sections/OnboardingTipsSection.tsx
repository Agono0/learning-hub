'use client'

/**
 * Settings > Onboarding tips (SET-4, spec 13.1327, 13.1328, 13.1331, 13.1332, 13.1339, 13.1042).
 *
 * Six per-device choices, each a picker with a preview of what it does, every one a native radio
 * group so it works by keyboard and is announced by a screen reader. The tip card reads them
 * (`ArenaCoachMarks`); the two actions at the end change what the tip card does next time:
 * "Show tips again" makes every tip show again, "Restore tip options" puts the six choices back to
 * their defaults. Neither asks first, and neither touches any other setting.
 */
import { useState } from 'react'
import {
  SKIP_WORDING_SETTING_ID,
  SKIP_WORDINGS,
  TIP_AUDIO_SETTING_ID,
  TIP_MOTION_SETTING_ID,
  TIP_MOTIONS,
  TIP_REPLAY_SETTING_ID,
  TIP_RESET_WORDING_SETTING_ID,
  TIP_WORDING_SETTING_ID,
  TIP_WORDINGS,
  resetDescriptionKey,
  skipLabelKey,
  tipBodyKey,
} from '@learning-hub/core/tips/prefs'
import type { SettingValue } from '@learning-hub/core/settings/registry'
import { SectionHeader } from '@/components/ui/section-header'
import { Button } from '@/ui'
import { writeDeviceSetting } from '@/lib/device-pref-store'
import { restoreTipOptions, showTipsAgain, tipDef, useTipPrefs } from '@/lib/tip-prefs'
import { useAppTranslator } from '@/lib/use-app-translator'

interface Choice {
  value: SettingValue
  label: string
  preview: string
}

function ChoiceRow({
  id,
  label,
  hint,
  value,
  choices,
}: {
  id: string
  label: string
  hint: string
  value: SettingValue
  choices: readonly Choice[]
}) {
  const { t } = useAppTranslator()
  const [announce, setAnnounce] = useState('')
  const current = choices.find((c) => c.value === value) ?? choices[0]!
  return (
    <fieldset className="space-y-1.5" aria-describedby={`${id}-d ${id}-p`}>
      <legend className="label">{label}</legend>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={label}>
        {choices.map((choice) => (
          <label
            key={String(choice.value)}
            className="flex min-h-11 cursor-pointer items-center gap-2 rounded-[16px] border border-line px-3"
          >
            <input
              type="radio"
              name={id}
              checked={choice.value === value}
              onChange={() => {
                if (writeDeviceSetting(tipDef(id), choice.value)) {
                  setAnnounce(`${label}: ${choice.label}`)
                }
              }}
            />
            <span>{choice.label}</span>
          </label>
        ))}
      </div>
      <p id={`${id}-d`} className="text-sm text-tertiary">
        {hint}
      </p>
      <p id={`${id}-p`} className="text-sm text-secondary" data-testid={`${id}-preview`}>
        {t('tips.preview')}: {current.preview}
      </p>
      <p role="status" className="sr-only">
        {announce}
      </p>
    </fieldset>
  )
}

export function OnboardingTipsSection() {
  const { t } = useAppTranslator()
  const prefs = useTipPrefs()
  const [note, setNote] = useState('')
  const onOff = (on: boolean): Choice => ({
    value: on,
    label: t(on ? 'tips.option.on' : 'tips.option.off'),
    preview: '',
  })
  const wordingChoices = TIP_WORDINGS.map((w) => ({
    value: w,
    label: t(`tips.option.${w}`),
    preview: t(tipBodyKey('duel', w)),
  }))
  const resetChoices = TIP_WORDINGS.map((w) => ({
    value: w,
    label: t(`tips.option.${w}`),
    preview: t(resetDescriptionKey(w)),
  }))
  const replayChoices = [true, false].map((on) => ({
    ...onOff(on),
    preview: on ? t('tips.replayButton') : t('tips.option.off'),
  }))
  const audioChoices = [true, false].map((on) => ({
    ...onOff(on),
    preview: on ? t('tips.arena.region') : t('tips.option.off'),
  }))
  const motionChoices = TIP_MOTIONS.map((m) => ({
    value: m,
    label: t(`tips.option.${m}`),
    preview: t(`tips.option.${m}`),
  }))
  const skipChoices = SKIP_WORDINGS.map((w) => ({
    value: w,
    label: t(`tips.option.${w}`),
    preview: t(skipLabelKey(w)),
  }))
  return (
    <section id="settings-onboarding-tips" className="panel scroll-mt-32 space-y-5 md:scroll-mt-24">
      <SectionHeader title={t('tips.section.title')} />
      <p className="text-sm text-tertiary">{t('tips.section.scope')}</p>
      <ChoiceRow
        id={TIP_WORDING_SETTING_ID}
        label={t('tips.wording.label')}
        hint={t('tips.wording.description')}
        value={prefs.wording}
        choices={wordingChoices}
      />
      <ChoiceRow
        id={TIP_REPLAY_SETTING_ID}
        label={t('tips.replay.label')}
        hint={t('tips.replay.description')}
        value={prefs.replay}
        choices={replayChoices}
      />
      <ChoiceRow
        id={TIP_MOTION_SETTING_ID}
        label={t('tips.motion.label')}
        hint={t('tips.motion.description')}
        value={prefs.motion}
        choices={motionChoices}
      />
      <ChoiceRow
        id={TIP_AUDIO_SETTING_ID}
        label={t('tips.audio.label')}
        hint={t('tips.audio.description')}
        value={prefs.audio}
        choices={audioChoices}
      />
      <ChoiceRow
        id={TIP_RESET_WORDING_SETTING_ID}
        label={t('tips.resetWording.label')}
        hint={t('tips.resetWording.description')}
        value={prefs.resetWording}
        choices={resetChoices}
      />
      <ChoiceRow
        id={SKIP_WORDING_SETTING_ID}
        label={t('tips.skipWording.label')}
        hint={t('tips.skipWording.description')}
        value={prefs.skipWording}
        choices={skipChoices}
      />
      <div className="space-y-2">
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            data-testid="tips-show-again"
            onClick={() => setNote(showTipsAgain() ? t('tips.reset.done') : '')}
          >
            {t('tips.reset.action')}
          </Button>
          <Button
            variant="ghost"
            data-testid="tips-restore-options"
            onClick={() => setNote(restoreTipOptions() ? t('tips.reset.optionsDone') : '')}
          >
            {t('tips.reset.options')}
          </Button>
        </div>
        <p className="text-sm text-tertiary" data-testid="tips-reset-description">
          {t(resetDescriptionKey(prefs.resetWording))}
        </p>
        <p role="status" className="text-sm text-secondary">
          {note}
        </p>
      </div>
    </section>
  )
}
