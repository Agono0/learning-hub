'use client'

import React, { useMemo } from 'react'

/**
 * Settings > Language and region (spec 13.01, LAN-001/003/004, I18N-002).
 *
 * Every row is a registry setting rendered through the i18n catalog in the
 * ACTIVE language, so switching language re-renders this section translated
 * immediately (live apply, SET-006). Direction follows the language through
 * LocaleBootstrap on <html>; the device-only override is honored there too.
 * The preview row exercises the core Intl formatters end to end, including
 * the Hijri calendar option (LAN-004).
 */

import { LOCALES, LOCALE_CODES } from '@learning-hub/core/i18n/locales'
import { SelectField } from '@/ui'
import { SectionHeader } from '@/components/ui/section-header'
import { useStoredSetting, writeStoredSetting } from '@/lib/settings-store'
import { useAppFormatters } from '@/lib/format'
import { ReloadPendingBadge } from '@/components/settings/ReloadPendingBadge'
import { AudienceNote } from '@/components/settings/AudienceNote'
import { BrowserLanguageHint } from '@/components/settings/BrowserLanguageHint'
import { createAppTranslator } from '@/lib/app-translator'
import '../settings-lane-catalogs'
import { GlassPanel } from '@/components/ui/glass-panel'

interface EnumRowProps {
  id: string
  labelKey: string
  descriptionKey: string
  options: readonly string[]
  optionLabel: (opt: string) => string
  value: string
  onChange: (next: string) => void
}

/** One registry enum rendered as a native select (keyboard- and RTL-safe). */
function EnumRow({
  id,
  labelKey,
  descriptionKey,
  options,
  optionLabel,
  value,
  onChange,
  t,
}: EnumRowProps & { t: (k: string) => string }) {
  // The stacked shape the Appearance panel uses: label, full-width control, hint. An inline
  // control next to a sentence never lines up, and two shapes for one control read as two pages.
  return (
    <SelectField
      id={id}
      label={t(labelKey)}
      hint={t(descriptionKey)}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      {options.map((opt) => (
        <option key={opt} value={opt}>
          {optionLabel(opt)}
        </option>
      ))}
    </SelectField>
  )
}

export function LanguageSection() {
  const locale = useStoredSetting<string>('language.locale')
  const calendar = useStoredSetting<string>('language.calendar')
  const numerals = useStoredSetting<string>('language.numerals')
  const direction = useStoredSetting<string>('language.direction-override')
  // The preview shows what the choice does to a number: the digits the preference resolves to,
  // grouped, so an unset preference reads as the Latin default the app formats with ("5,000").
  // It takes the factory's grouping option rather than the bare hook, which leaves grouping off.
  const shown = numerals === 'arab' ? 'arab' : 'latn'
  const { t, has } = useMemo(
    () => createAppTranslator(locale, shown, { grouping: true }),
    [locale, shown],
  )
  const fmt = useAppFormatters()

  // Fixed reference instant: rendering new Date() here would differ between
  // the server render and the client's hydration pass (React #418).
  const now = new Date(2026, 0, 15, 9, 30)

  return (
    <GlassPanel
      as="section"
      id="settings-language"
      radius={18}
      className="p-4 scroll-mt-32 space-y-4 md:scroll-mt-24"
    >
      <SectionHeader title={t('settings.section.language')} />

      <EnumRow
        id="language-locale"
        labelKey="settings.language.locale.label"
        descriptionKey="settings.language.locale.description"
        options={LOCALE_CODES}
        // A language with a translated label (en, ar) keeps it; any other shipped language is
        // named in its own script from the manifest, so a new locale needs no catalog key here.
        optionLabel={(opt) =>
          has(`settings.language.option.${opt}`)
            ? t(`settings.language.option.${opt}`)
            : (LOCALES.find((l) => l.code === opt)?.nativeName ?? opt)
        }
        value={locale}
        onChange={(next) => writeStoredSetting('language.locale', next)}
        t={t}
      />
      <BrowserLanguageHint />
      <EnumRow
        id="language-calendar"
        labelKey="settings.language.calendar.label"
        descriptionKey="settings.language.calendar.description"
        options={['gregorian', 'hijri']}
        optionLabel={(opt) => t(`settings.language.calendar.${opt}`)}
        value={calendar}
        onChange={(next) => writeStoredSetting('language.calendar', next)}
        t={t}
      />
      <EnumRow
        id="language-numerals"
        labelKey="settings.language.numerals.label"
        descriptionKey="settings.language.numerals.description"
        options={['auto', 'latn', 'arab']}
        optionLabel={(opt) => t(`settings.language.numerals.${opt}`)}
        value={numerals}
        onChange={(next) => writeStoredSetting('language.numerals', next)}
        t={t}
      />
      {/* The numerals choice changes how numbers look in anything the learner
          shares, which is what this line says (SET-007). */}
      <AudienceNote id="language.numerals" />
      <EnumRow
        id="language-direction"
        labelKey="settings.language.direction.label"
        descriptionKey="settings.language.direction.description"
        options={['auto', 'ltr', 'rtl']}
        optionLabel={(opt) => t(`settings.language.direction.${opt}`)}
        value={direction}
        onChange={(next) => writeStoredSetting('language.direction-override', next)}
        t={t}
      />

      <ReloadPendingBadge />

      <div
        data-preview="language"
        className="rounded-xl border border-neutral-200/70 px-3 py-2 text-sm text-tertiary dark:border-(--hub-border)"
      >
        <span className="label me-2">{t('settings.language.preview')}</span>{' '}
        <span dir="auto">
          <span data-preview-part="date">{fmt.date(now)}</span> ·{' '}
          <span data-preview-part="time">{fmt.time(now)}</span> ·{' '}
          <span data-preview-part="number">
            {fmt.number(12345.6, { maximumFractionDigits: 1 })}
          </span>{' '}
          · <span data-preview-part="duration">{fmt.minutes(95)}</span> ·{' '}
          <span data-preview-part="count">
            {t('settings.language.preview.count', { count: 5000 })}
          </span>
        </span>
      </div>
    </GlassPanel>
  )
}
