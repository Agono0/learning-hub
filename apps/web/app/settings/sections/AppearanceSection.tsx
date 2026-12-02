'use client'

/**
 * Settings > Appearance and reading (spec 13 SET-021 to SET-027).
 *
 * Text size, editor width, motion, transparency, contrast and the landing page.
 * Rows come from the core registry so labels and options match the spec. The
 * root applier (`AppearanceApplier`) turns the stored values into attributes
 * on `<html>`, so a change shows at once without a reload. The landing page
 * is the one row that needs a reload to take effect, and says so.
 */

import { SETTINGS_REGISTRY, createTranslator, optionKey, type SettingDef } from '@learning-hub/core'
import { SelectField } from '@/ui'
import { SectionHeader } from '@/components/ui/section-header'
import { SectionResetButton } from '@/components/settings/SectionResetButton'
import { useStoredSetting, writeStoredSetting } from '@/lib/settings-store'

/** Enum rows in display order. */
const ROWS = [
  'appearance.font-scale',
  'appearance.editor-width',
  'appearance.reduced-motion',
  'appearance.reduced-transparency',
  'appearance.increased-contrast',
  'appearance.landing-page',
] as const

function EnumRow({ id }: { id: (typeof ROWS)[number] }) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = createTranslator(locale)
  const value = useStoredSetting<string>(id)
  const def = SETTINGS_REGISTRY.get(id) as SettingDef
  return (
    <SelectField
      label={t(def.labelKey)}
      hint={t(def.descriptionKey)}
      value={value}
      onChange={(e) => writeStoredSetting(id, e.target.value)}
    >
      {(def.options ?? []).map((o) => (
        <option key={o} value={o}>
          {t(optionKey(def, o))}
        </option>
      ))}
    </SelectField>
  )
}

export function AppearanceSection() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = createTranslator(locale)
  return (
    <section id="settings-appearance-lane" className="panel scroll-mt-32 space-y-4 md:scroll-mt-24">
      <SectionHeader
        title={t('settings.section.appearanceLane')}
        action={<SectionResetButton section="appearance" />}
      />
      {ROWS.map((id) => (
        <EnumRow key={id} id={id} />
      ))}
      {/* The sample reads the live scale, so the effect of a change is visible in place. */}
      <p className="rounded-lg border border-line p-3" data-testid="appearance-preview">
        <span className="label me-2">{t('settings.language.preview')}</span>
        <span>{t('settings.appearance.preview')}</span>
      </p>
    </section>
  )
}
