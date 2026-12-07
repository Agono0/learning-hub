'use client'

/**
 * The layout checks panel (DSG-405, DSG-504, DSG-605, DSG-905): the lint run on the placements that
 * are on the layout, the repairs it says are safe to run automatically, the published hard limits
 * with the band that warns before a limit is hit, and the selected widget's config version and the
 * migration that brings it to the version this build writes.
 *
 * The config inspector below it is the designer's existing one: the widget's config as JSON, with a
 * paste validated before it applies.
 */
import React, { useMemo } from 'react'
import { lintLayout, repairAll } from '@learning-hub/core/designer/lint'
import {
  checkLayoutLimits,
  limitViolations,
  limitWarnings,
  type LayoutUsage,
} from '@learning-hub/core/designer/limits'
import {
  configVersion,
  migrateConfig,
  type ConfigMigrationChain,
} from '@learning-hub/core/designer/config-migrations'
import type { SettingFieldSpec } from '@learning-hub/core/designer/forms'
import type { SizeConstraint } from '@learning-hub/core/designer/constraints'
import { useStoredSetting } from '@/lib/settings-store'
import { ConfigInspector } from '../../ConfigInspector'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../../designer-lane-catalogs'
import { GlassPanel } from '@/components/ui/glass-panel'

interface PlacementLike {
  id: string
  widget: string
  pos: {
    sm?: { x: number; y: number; w: number; h: number }
    md?: unknown
    lg?: { x: number; y: number; w: number; h: number }
  }
}

export function ValidationPanel({
  items,
  registry,
  usage,
  chain,
  selected,
  onRepair,
  onApplyConfig,
}: {
  items: readonly PlacementLike[]
  registry: Readonly<Record<string, SizeConstraint>>
  usage: LayoutUsage
  chain: ConfigMigrationChain
  selected?: {
    id: string
    title: string
    schema: readonly SettingFieldSpec[]
    config: Record<string, unknown>
  } | null
  onRepair: (
    placements: readonly { id: string; x: number; y: number; w: number; h: number }[],
  ) => void
  onApplyConfig: (config: Record<string, unknown>) => void
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale)

  const placements = useMemo(
    () =>
      items.map((item) => {
        const box = item.pos.lg ?? item.pos.sm ?? { x: 0, y: 0, w: 6, h: 6 }
        return {
          id: item.id,
          widgetType: item.widget,
          x: box.x,
          y: box.y,
          w: box.w,
          h: box.h,
        }
      }),
    [items],
  )

  const lint = useMemo(() => lintLayout({ placements, registry }), [placements, registry])
  const repair = useMemo(() => repairAll({ placements, registry }), [placements, registry])
  const limits = useMemo(() => checkLayoutLimits(usage), [usage])
  const over = limitViolations(limits)
  const near = limitWarnings(limits)
  const migration = useMemo(
    () => (selected ? migrateConfig(chain, selected.config) : null),
    [chain, selected],
  )

  return (
    <div dir={dir} className="flex flex-col gap-4">
      <GlassPanel as="section" radius={16} className="p-4">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="flex-1 text-sm font-medium text-body">{t('designerPanels.lint.title')}</h3>
          <span className="text-xs text-secondary">
            {t('designerPanels.lint.errors', { count: lint.errors })}
          </span>
          <span className="text-xs text-tertiary">
            {t('designerPanels.lint.warnings', { count: lint.warnings })}
          </span>
        </div>

        {lint.issues.length === 0 ? (
          <p className="mt-2 text-xs text-secondary">{t('designerPanels.lint.clean')}</p>
        ) : (
          <ul className="mt-2 flex flex-col gap-1.5">
            {lint.issues.map((issue) => (
              <li
                key={`${issue.check}:${issue.placementId}:${issue.breakpoint}`}
                className="text-xs"
              >
                <span
                  className={issue.severity === 'error' ? 'text-danger-text' : 'text-secondary'}
                >
                  {issue.check}
                </span>{' '}
                <span className="text-secondary">
                  {issue.placementId} ({issue.breakpoint}): {issue.fix}
                </span>
              </li>
            ))}
          </ul>
        )}

        {lint.exportBlocked && (
          <p className="mt-2 text-xs text-danger-text">{t('designerPanels.lint.exportBlocked')}</p>
        )}

        {lint.placeholders.length > 0 && (
          <p className="mt-2 text-xs text-tertiary">
            {t('designerPanels.lint.placeholders', { ids: lint.placeholders.join(', ') })}
          </p>
        )}

        {repair.placements.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onRepair(repair.placements)}
              className="rounded-xl border border-neutral-900/10 px-2.5 py-1 text-xs text-secondary hover:bg-neutral-900/5 focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none dark:border-white/10 dark:hover:bg-white/5"
            >
              {t('designerPanels.lint.repair')}
            </button>
            <span className="text-xs text-tertiary">
              {t('designerPanels.lint.repaired', { count: repair.repaired.length })}
            </span>
          </div>
        )}
      </GlassPanel>

      <GlassPanel as="section" radius={16} className="p-4">
        <h3 className="text-sm font-medium text-body">{t('designerPanels.limits.title')}</h3>
        <ul className="mt-2 flex flex-col gap-1">
          {limits.map((check) => (
            <li
              key={check.limit}
              className={
                check.ok
                  ? check.near
                    ? 'text-xs text-secondary'
                    : 'text-xs text-tertiary'
                  : 'text-xs text-danger-text'
              }
            >
              {check.ok
                ? check.near
                  ? t('designerPanels.limits.near', {
                      limit: check.limit,
                      current: check.current,
                      max: check.max,
                    })
                  : `${check.limit}: ${check.current} / ${check.max}`
                : t('designerPanels.limits.over', {
                    limit: check.limit,
                    current: check.current,
                    max: check.max,
                  })}
            </li>
          ))}
        </ul>
        <p className="mt-2 text-11 text-tertiary">
          <bdi dir="ltr">
            {over.length} / {near.length}
          </bdi>
        </p>
      </GlassPanel>

      {selected && migration && (
        <GlassPanel as="section" radius={16} className="p-4">
          <h3 className="text-sm font-medium text-body">{t('designerPanels.migration.title')}</h3>
          <p className="mt-1 text-xs text-secondary">
            {t('designerPanels.migration.current', { version: configVersion(selected.config) })}
          </p>
          <p className="mt-1 text-xs text-secondary">
            {migration.ok
              ? t('designerPanels.migration.migrated', { version: migration.version })
              : t('designerPanels.migration.refused', { reason: migration.code })}
          </p>
          <div className="mt-3">
            <ConfigInspector
              config={selected.config}
              schema={selected.schema}
              onApply={onApplyConfig}
              onClose={() => undefined}
            />
          </div>
        </GlassPanel>
      )}
    </div>
  )
}
