'use client'

/**
 * The settings panel host (DSG-600..DSG-607): the widget's own panel, drawn from its schema, with
 * the draft that redraws the widget before it is saved, the validation that blocks a save, the
 * config inspector behind the advanced level, and the history row that names and undoes the last
 * saved change.
 *
 * It mounts the designer's existing `SettingsPanel`, `SettingsForm`, `SettingsHistoryBar` and
 * `ConfigInspector` rather than drawing a second set, and it adds what those components leave to
 * their caller: which fields the current designer level shows, what the density and motion settings
 * actually paint, and the offer to raise the level when a control is asked for above it.
 */
import React, { useState } from 'react'
import type { SettingFieldSpec } from '@learning-hub/core/designer/forms'
import { densityRender, resolveDensity, type Density } from '@learning-hub/core/designer/density'
import { resolveMotion } from '@learning-hub/core/designer/motion'
import {
  DESIGNER_LEVELS,
  raiseOffer,
  showsControl,
  type DesignerLevel,
} from '@learning-hub/core/designer/levels'
import { validateSettings } from '@learning-hub/core/designer/validation'
import { useStoredSetting } from '@/lib/settings-store'
import { useConfigDraft } from '../../useConfigDraft'
import { SettingsPanelFooter } from '../../SettingsPanelFooter'
import { SettingsPanel } from '../../SettingsPanel'
import { SettingsForm } from '../../SettingsForm'
import { SettingsHistoryBar } from '../../SettingsHistoryBar'
import { ConfigInspector } from '../../ConfigInspector'
import type { Announcement } from '../../use-designer-history'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../../designer-lane-catalogs'
import type { MessageParams } from '@learning-hub/core/i18n/index'
import { GlassPanel } from '@/components/ui/glass-panel'

const KIND: Record<string, 'chart' | 'gauge' | 'text' | 'list' | 'progress' | 'timer' | 'unknown'> =
  {
    'analytics-glimpse': 'chart',
    stats: 'gauge',
    quote: 'text',
    timer: 'timer',
    'open-loops': 'list',
    agenda: 'list',
  }

export function WidgetSettingsHost({
  widget,
  level,
  reducedMotion,
  history,
  onChange,
  onSave,
  onClose,
  onLevelChange,
}: {
  widget: {
    id: string
    title: string
    schema: readonly SettingFieldSpec[]
    config: Record<string, unknown>
  } | null
  level: DesignerLevel
  reducedMotion: boolean
  history: {
    label: { key: string; params: MessageParams } | null
    canUndo: boolean
    canRedo: boolean
    announcement: Announcement | null
    onUndo: () => void
    onRedo: () => void
  }
  onChange: (key: string, value: unknown, type: string) => void
  onSave: (config: Record<string, unknown>) => void
  onClose: () => void
  onLevelChange: (level: DesignerLevel) => void
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale)
  const [inspector, setInspector] = useState(false)

  const saved = widget?.config ?? {}
  const draft = useConfigDraft(saved)

  if (!widget) {
    return (
      <GlassPanel radius={16} dir={dir} className="p-4 text-sm text-secondary">
        {t('designerPanels.settings.noSelection')}
      </GlassPanel>
    )
  }

  // The level decides how much of the schema is drawn; a control above the level offers to raise it.
  const fields = widget.schema.filter((field) =>
    field.advanced === true ? level !== 'basic' : true,
  )
  const inspectorOffer = raiseOffer(level, 'config-inspect')
  // DSG-603: the footer is the one place that says the draft is unsaved, offers Cancel, and can take
  // a reset back. It reads the same validation the form blocks a save with, so the two cannot
  // disagree about whether saving is allowed.
  const blockedCount = validateSettings(fields, draft.draft).errors.length
  const fieldDefaults = Object.fromEntries(fields.map((field) => [field.key, field.default]))
  const density = resolveDensity(
    (draft.draft.density as Density | undefined) ?? 'comfortable',
    KIND[widget.id] ?? 'unknown',
  )
  const painted = densityRender(density.density)
  const motion = resolveMotion(draft.draft.motion, { reducedMotion })

  return (
    <SettingsPanel widgetTitle={widget.title} onClose={onClose}>
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-tertiary">{t('designerPanels.settings.level')}</span>
          {DESIGNER_LEVELS.map((candidate) => (
            <button
              key={candidate}
              type="button"
              aria-pressed={candidate === level}
              onClick={() => onLevelChange(candidate)}
              className={
                candidate === level
                  ? 'rounded-xl bg-neutral-900/10 px-2 py-0.5 text-xs text-body dark:bg-white/10'
                  : 'rounded-xl px-2 py-0.5 text-xs text-secondary hover:bg-neutral-900/5 dark:hover:bg-white/5'
              }
            >
              {t(`designerPanels.settings.level.${candidate}`)}
            </button>
          ))}
        </div>

        <SettingsForm
          bare
          schema={fields}
          value={draft.draft}
          onChange={(key, next) => {
            const type = fields.find((field) => field.key === key)?.type ?? 'string'
            draft.set(key, next, type)
            onChange(key, next, type)
          }}
          onReset={(key, next) => {
            draft.resetField(key, next)
            onChange(key, next, 'reset')
          }}
        />

        <SettingsHistoryBar
          label={history.label}
          canUndo={history.canUndo}
          canRedo={history.canRedo}
          announcement={history.announcement}
          onUndo={history.onUndo}
          onRedo={history.onRedo}
        />

        <SettingsPanelFooter
          dirty={draft.dirty}
          canUndo={draft.canUndo}
          blockedCount={blockedCount}
          onSave={() => {
            draft.commit()
            onSave(draft.draft)
          }}
          onCancel={() => draft.cancel()}
          onReset={() => draft.resetAll(fieldDefaults)}
          onUndo={() => draft.undo()}
        />

        <section className="rounded-xl border border-neutral-900/10 p-2.5 text-xs text-secondary dark:border-white/10">
          <p>
            {t('designerPanels.settings.density')}: {t(`designerPanels.option.${density.density}`)}
            {painted.requiresAccessibleName ? ' · aria-label' : ''}
          </p>
          {density.explanation === 'smallest-readable' && (
            <p className="mt-1 text-tertiary">{t('designerPanels.settings.density.smallest')}</p>
          )}
          <p className="mt-1">
            {t('designerPanels.settings.motion')}: {motion.durationMs}ms
            {motion.paintFinalState ? ` · ${t('designerPanels.settings.motion.reduced')}` : ''}
          </p>
        </section>

        {showsControl(level, 'config-inspect') ? (
          <button
            type="button"
            onClick={() => setInspector((open) => !open)}
            aria-expanded={inspector}
            className="self-start rounded-xl px-2.5 py-1 text-xs text-secondary hover:bg-neutral-900/5 focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none dark:hover:bg-white/5"
          >
            {t('designerPanels.settings.inspector')}
          </button>
        ) : inspectorOffer.offer ? (
          <button
            type="button"
            onClick={() => onLevelChange(inspectorOffer.to)}
            className="self-start rounded-xl px-2.5 py-1 text-xs text-tertiary hover:bg-neutral-900/5 dark:hover:bg-white/5"
          >
            {t('designerPanels.settings.raise', {
              level: t(`designerPanels.settings.level.${inspectorOffer.to}`),
            })}
          </button>
        ) : null}

        {inspector && (
          <ConfigInspector
            config={draft.draft}
            schema={widget.schema}
            onApply={(next) => {
              draft.commit()
              onSave(next)
            }}
            onClose={() => setInspector(false)}
          />
        )}
      </div>
    </SettingsPanel>
  )
}
