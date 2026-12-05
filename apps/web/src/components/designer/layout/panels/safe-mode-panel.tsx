'use client'

/**
 * The safe-mode and access panel (DSG-403, DSG-705, DSG-800): whether safe mode was asked for, what it
 * falls back to and that it keeps the broken layout for repair; the repair actions with what each one
 * removes before it runs, and which of them is destructive enough to need a confirmation; and who can
 * edit this layout — the badge, whether a save is refused, and whether the selected widget is locked
 * by the owner.
 *
 * It also says how the layout lands in the surface's regions and which of its header widgets the page
 * surface accepts, so a placement that cannot appear anywhere is visible before it is published.
 */
import React, { useMemo } from 'react'
import {
  REPAIR_ACTIONS,
  repairOptions,
  repairSummary,
  safeModePlan,
  safeModeRequested,
} from '@learning-hub/core/designer/safe-mode'
import {
  accessBadgeKey,
  canWrite,
  effectiveAccess,
  saveDenied,
  widgetWriteDecision,
  type LayoutAccessMode,
} from '@learning-hub/core/designer/access'
import { planRegions, railSide, type RegionPlacement } from '@learning-hub/core/designer/regions'
import { planHeader, type PageSurface } from '@learning-hub/core/designer/page-surfaces'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../../designer-lane-catalogs'

export function SafeModePanel({
  search,
  unsupportedWidgets,
  nonDefaultConfigs,
  layoutName,
  layoutAccess,
  pageAccess,
  isOwner,
  accessVerified = false,
  lockedWidgets,
  selectedWidgetId,
  placements,
  width,
  surface,
  requestedHeader,
}: {
  search: string
  unsupportedWidgets: number
  nonDefaultConfigs: number
  layoutName: string
  layoutAccess?: LayoutAccessMode
  pageAccess?: LayoutAccessMode
  isOwner?: boolean
  /**
   * True only when the caller has a real source for the three access facts above. Defaults to
   * false: with no source the panel says it cannot verify who may edit, rather than naming a mode
   * and an owner the server never confirmed (DSG-403).
   */
  accessVerified?: boolean
  lockedWidgets: readonly string[]
  selectedWidgetId: string | null
  placements: readonly RegionPlacement[]
  width: number
  surface: PageSurface
  requestedHeader: readonly string[]
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale)

  const requested = safeModeRequested(search)
  const plan = safeModePlan()
  const repairs = useMemo(
    () => repairOptions({ unsupportedWidgets, nonDefaultConfigs, layoutName }),
    [unsupportedWidgets, nonDefaultConfigs, layoutName],
  )
  // Only shown when the caller says it verified them; `view` and `false` here are the quietest
  // values, not a claim, and the unverified branch renders a sentence instead of either.
  const mode = effectiveAccess(layoutAccess, pageAccess ?? 'view')
  const write = canWrite(mode)
  const decision = selectedWidgetId
    ? widgetWriteDecision({ mode, isOwner: isOwner ?? false, lockedWidgets, widgetId: selectedWidgetId })
    : null
  const regions = useMemo(() => planRegions(placements, { width }), [placements, width])
  const header = useMemo(() => planHeader(surface, requestedHeader), [surface, requestedHeader])

  return (
    <div dir={dir} className="flex flex-col gap-4">
      <section className="panel rounded-2xl p-4">
        <h3 className="text-sm font-medium text-body">{t('designerPanels.safe.title')}</h3>
        <p className="mt-1 text-xs text-secondary">
          {requested ? t('designerPanels.safe.on') : t('designerPanels.safe.off')}
        </p>
        <p className="mt-1 text-11 text-tertiary">
          {plan.layout} · {plan.theme} · keeps broken layout {String(plan.keepsBrokenLayout)} ·
          network {String(plan.requiresNetwork)}
        </p>
      </section>

      <section className="panel rounded-2xl p-4">
        <h3 className="text-sm font-medium text-body">{t('designerPanels.safe.repair')}</h3>
        <ul className="mt-2 flex flex-col gap-1.5">
          {repairs.map((option) => (
            <li key={option.action} className="text-xs text-secondary">
              {option.action} · {t('designerPanels.safe.repairRemoves', { what: option.removes })}
              {option.needsConfirmation ? ` · ${t('designerPanels.safe.confirm')}` : ''}
            </li>
          ))}
        </ul>
        <p className="mt-2 text-11 text-tertiary">
          {REPAIR_ACTIONS.length} actions · {repairSummary(REPAIR_ACTIONS[0], layoutName).changed}
        </p>
      </section>

      {accessVerified ? (
        <section className="panel rounded-2xl p-4">
          <h3 className="text-sm font-medium text-body">
            {t('designerPanels.safe.access', { mode })}
          </h3>
          <p className="mt-1 text-xs text-secondary">
            {t(accessBadgeKey(mode))} · write {String(write)}
            {saveDenied(mode) ? ` · ${t('designerPanels.readOnly')}` : ''}
          </p>
          {decision && (
            <p className="mt-1 text-xs text-secondary">
              {selectedWidgetId}: {decision.allowed ? 'editable' : decision.reason}
              {decision.reason === 'locked-widget' ? ` · ${t('designerPanels.safe.locked')}` : ''}
            </p>
          )}
        </section>
      ) : (
        <section className="panel rounded-2xl p-4">
          <h3 className="text-sm font-medium text-body">
            {t('designerPanels.safe.accessUnverifiedTitle')}
          </h3>
          <p className="mt-1 text-xs text-secondary">
            {t('designerPanels.safe.accessUnverified')}
          </p>
        </section>
      )}

      <section className="panel rounded-2xl p-4 text-xs text-secondary">
        <h3 className="text-sm font-medium text-body">{t('designerPanels.safe.regions')}</h3>
        <p className="mt-1">
          hero: {regions.hero.settings.join(', ') || 'none'} · grid {regions.grid.length} · rail{' '}
          {regions.rail.length} · {railSide(dir === 'rtl' ? 'rtl' : 'ltr')}
        </p>
        <p className="mt-1 text-tertiary">
          collapsed {String(regions.railCollapsed)} · empty grid {String(regions.emptyGrid)} · order{' '}
          {regions.order.join(' → ') || 'none'}
        </p>
        <p className="mt-2">
          {t('designerPanels.safe.header', {
            ids: header.accepted.join(', ') || 'none',
          })}
        </p>
        <p className="mt-1 text-tertiary">
          dropped {header.dropped.join(', ') || 'none'} · overflow{' '}
          {header.overflow.join(', ') || 'none'}
        </p>
      </section>
    </div>
  )
}
