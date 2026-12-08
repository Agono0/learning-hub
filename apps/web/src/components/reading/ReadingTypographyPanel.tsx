'use client'

/**
 * The reader's own controls (spec 13, settings > study), on the reading surface.
 *
 * These are the same six rows the settings page writes, placed where the text is: each control
 * writes the stored value, `AppearanceApplier` turns it into the custom properties on `<html>`, and
 * the sample line under the controls is set in the same `.lh-reading-text` class the book is, so a
 * change is visible before the panel closes. One source of truth per setting: this is a second door
 * to it, not a second copy.
 */
import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { ReadingTextSample } from './ReadingTextSample'
import { optionKey } from '@learning-hub/core/settings/l3-definitions'
import { SETTINGS_REGISTRY } from '@learning-hub/core/settings/registry'
import type { SettingDef } from '@learning-hub/core/settings/registry'
import { SelectField } from '@/ui'
import { useStoredSetting, writeStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../settings/settings-lane-catalogs'

const ROWS = [
  'study.reading-leading',
  'study.reading-measure',
  'study.reading-align',
  'study.letter-spacing-setting',
  'study.paragraph-spacing-setting',
  'study.hyphenation-preference',
] as const

function EnumRow({ id }: { id: (typeof ROWS)[number] }) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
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

export function ReadingTypographyPanel() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [open, setOpen] = useState(false)
  return (
    <div className="rounded-xl border border-neutral-200 dark:border-(--hub-border) bg-(--glass-bg) p-3">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="reading-typography"
        className="flex min-h-11 w-full items-center justify-between gap-2 text-sm font-medium"
        onClick={() => setOpen((v) => !v)}
      >
        <span>{t('settings.study.readingTypography.open')}</span>
        <ChevronDown
          aria-hidden
          className={open ? 'rotate-180 transition-transform' : 'transition-transform'}
        />
      </button>
      {open ? (
        <div id="reading-typography" className="mt-3 space-y-3">
          {ROWS.map((id) => (
            <EnumRow key={id} id={id} />
          ))}
          {/* The same sample the settings page shows: one reading-text path, set in the class the
              book uses, so this panel cannot preview something the page does not draw. */}
          <ReadingTextSample className="rounded-lg border border-line p-3 text-sm" />
        </div>
      ) : null}
    </div>
  )
}
