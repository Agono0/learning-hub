'use client'

/**
 * Settings > Appearance and reading (spec 13 SET-021 to SET-027).
 *
 * Text size, the Arabic face (THM-004), editor width, motion, transparency,
 * contrast and the landing page.
 * Rows come from the core registry so labels and options match the spec. The
 * root applier (`AppearanceApplier`) turns the stored values into attributes
 * on `<html>`, so a change shows at once without a reload. The landing page
 * is the one row that needs a reload to take effect, and says so.
 */

import React from 'react'
import Link from 'next/link'
import { SETTINGS_REGISTRY, type SettingDef } from '@learning-hub/core/settings/registry'
import { RegistryRow } from '@/components/settings/RegistryRow'
import { optionKey } from '@learning-hub/core/settings/l3-definitions'
import { SelectField } from '@/ui'
import { SectionHeader } from '@/components/ui/section-header'
import { SectionResetButton } from '@/components/settings/SectionResetButton'
import { useStoredSetting, writeStoredSetting } from '@/lib/settings-store'
import { AccentPicker } from '@/components/settings/AccentPicker'
import { ArabicFontPicker } from '@/components/settings/ArabicFontPicker'
import { useAppTranslator } from '@/lib/use-app-translator'
import { MathText } from '@/ui/MathText'
import { ContrastLevelRow } from '@/components/settings/ContrastLevelRow'
import { DarkScheduleRows } from '@/components/settings/DarkScheduleRows'
import { ToggleFrame, WholeNumberRow } from './rows'
import {
  gpuAccelerationOutcome,
  subscribeGpuAccelerationOutcome,
  type GpuAccelerationOutcome,
} from '@/platform/gpu-acceleration'
import '../settings-lane-catalogs'
import { GlassPanel } from '@/components/ui/glass-panel'

/** Enum rows in display order. */
const ROWS = [
  'appearance.font-scale',
  // The Arabic face row is not a plain select: it previews real diacritized
  // text at 150% and warns about the device stack, so it renders itself
  // (THM-004). It sits with the other appearance rows, after text size.
  'appearance.editor-width',
  'appearance.reduced-motion',
  'appearance.reduced-transparency',
  'appearance.increased-contrast',
  'appearance.landing-page',
  // Which keypad the settings number fields ask for. The row was declared and read
  // (settings/sections/rows.tsx) but never shown, so the value could only be changed by hand.
  'appearance.numeric-keypad-type',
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

/**
 * The Android WebView's GPU preference (offscreen pre-rasterisation + layer type).
 *
 * The row only writes the setting: the shell's `GpuAccelerationApplier` is the
 * single caller of the native command, so a change made here and the startup
 * apply cannot race each other. The outcome it publishes is what this row reads,
 * so a device that refuses the change says so instead of showing a switch that
 * silently did nothing.
 *
 * The id is written out here rather than imported: the settings wiring ratchet
 * reads source text, and a section keeps its own thin wrapper around the id it
 * writes (`rows.tsx`). It matches `appearance.gpu-acceleration` in the registry
 * and in `@/platform/gpu-acceleration`.
 */
function GpuAccelerationRow() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const value = useStoredSetting<boolean>('appearance.gpu-acceleration')
  const [outcome, setOutcome] = React.useState<GpuAccelerationOutcome | null>(() =>
    gpuAccelerationOutcome(),
  )
  React.useEffect(() => subscribeGpuAccelerationOutcome(setOutcome), [])
  return (
    <div className="space-y-1">
      <ToggleFrame
        id="appearance.gpu-acceleration"
        label={t('settings.appearance.gpuAcceleration.label')}
        checked={value}
        onChange={(next) => writeStoredSetting('appearance.gpu-acceleration', next)}
      />
      {outcome?.status === 'failed' ? (
        <p role="alert" className="text-xs text-danger-text">
          {t('settings.appearance.gpuAcceleration.failed')}
        </p>
      ) : null}
    </div>
  )
}

export function AppearanceSection() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  return (
    <GlassPanel
      as="section"
      id="settings-appearance-lane"
      radius={18}
      className="p-4 scroll-mt-32 space-y-4 md:scroll-mt-24"
    >
      <SectionHeader
        title={t('settings.section.appearanceLane')}
        action={<SectionResetButton section="appearance" />}
      />
      {ROWS.map((id) => (
        <React.Fragment key={id}>
          <EnumRow id={id} />
          {id === 'appearance.font-scale' && <ArabicFontPicker />}
        </React.Fragment>
      ))}
      {/* The floor under every size on screen: the resolver writes --lh-min-font-size and the
          reading text and the root font size both stop there. */}
      <WholeNumberRow
        id="appearance.minimum-text-size-floor"
        t={t}
        locale={locale}
        onWrite={(n) => writeStoredSetting('appearance.minimum-text-size-floor', n)}
      />
      {/* The level every theme has to meet (ACC-022), with the marks under the
          palette picker reading the same setting. */}
      <AccentPicker />
      <ContrastLevelRow />
      {/* How the Android WebView draws: the GPU preference, applied by the shell applier. */}
      <GpuAccelerationRow />
      {/* The screen staying on while reading. The reading surface has held the wake lock from
          this value since it was declared (components/reading/use-keep-screen-on.ts); the row that
          sets it was missing, so the lock could only ever be released. */}
      <RegistryRow id="appearance.keep-screen-on-while-reading" />
      {/* Dark mode on a schedule (THM-002): two wall-clock times and the next change. */}
      <DarkScheduleRows />
      {/* The accessibility screen has no navigation row of its own; this is its entry point
          from the section that owns the contrast, motion and text-size settings. */}
      <Link
        href="/settings/accessibility"
        className="block rounded-xl border border-line p-3 text-sm hover:bg-neutral-50 dark:hover:bg-hub-panel-2"
      >
        <span className="font-medium">{t('route.title.settings.accessibility')}</span>
      </Link>
      {/* The sample reads the live scale, so the effect of a change is visible in place. */}
      <p className="rounded-lg border border-line p-3" data-testid="appearance-preview">
        <span className="label me-2">{t('settings.language.preview')}</span>
        <span>{t('settings.appearance.preview')}</span>
      </p>
    </GlassPanel>
  )
}
