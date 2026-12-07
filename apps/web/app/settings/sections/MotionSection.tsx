'use client'

/**
 * Settings > Motion (spec 16.70 TRN-001..004).
 *
 * The catalog already decided how long every transition runs and what it
 * becomes when motion is reduced, but nothing on screen ever said so: the
 * reader could ask for less motion and had no way to see what that changed.
 * This section is the catalog made visible - each transition, its full
 * duration, what it becomes when motion is reduced, and what it runs at right
 * now - plus the page turn and the sheet, which are the two transitions a
 * reader meets most often.
 *
 * The preference itself is the registry setting `appearance.reduced-motion`, so
 * changing it here changes it for the whole app rather than for this panel.
 */
import { useState } from 'react'
import { SETTINGS_REGISTRY } from '@learning-hub/core/settings/registry'
import {
  MAX_TRANSITION_MS,
  NO_PARALLAX,
  TRANSITIONS,
  durationFor,
  everyEntryReduced,
  overBudgetIds,
  transitionFor,
} from '@learning-hub/core/transitions/catalog'
import {
  PAGE_TURN_STYLES,
  pageTurnMs,
  pageTurnStyle,
  type PageTurnStyle,
} from '@learning-hub/core/transitions/page'
import {
  SHEET_DISTANCE_CAP_PX,
  SHEET_HAS_SCRIM,
  dismissalRoutes,
  sheetDistance,
  sheetMotion,
} from '@learning-hub/core/transitions/sheets'
import { SectionHeader } from '@/components/ui/section-header'
import { useStoredSetting, writeStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../settings-lane-catalogs'
import { GlassPanel } from '@/components/ui/glass-panel'

const REDUCED_ID = 'appearance.reduced-motion'

/** What a reader can ask for, in the order the registry lists it. */
const REDUCED_OPTIONS = ['system', 'reduce', 'allow'] as const

/** A requested sheet travel, in px, used to show the cap rather than describe it. */
const SHEET_SAMPLE_PX = 64

export function MotionSection() {
  const locale = useStoredSetting<string>('language.locale')
  const stored = useStoredSetting<string>(REDUCED_ID)
  const [pageTurn, setPageTurn] = useState<PageTurnStyle>('fade')
  const { t } = useAppTranslator(locale)

  // `system` follows the OS, which this panel cannot read; it is treated as
  // "motion allowed" and the hint says so, rather than guessing at the setting.
  const reducedMotion = stored === 'reduce'
  const over = overBudgetIds()
  const allReduced = everyEntryReduced()
  const page = transitionFor('page')
  const routes = dismissalRoutes()

  return (
    <GlassPanel
      as="section"
      id="settings-motion"
      radius={18}
      className="p-4 scroll-mt-32 space-y-4 md:scroll-mt-24"
    >
      <SectionHeader title={t('settings.motion.heading')} />
      <p className="text-sm text-tertiary">{t('settings.motion.intro')}</p>

      <div>
        <label htmlFor={REDUCED_ID} className="label">
          {t(SETTINGS_REGISTRY.get(REDUCED_ID)?.labelKey ?? 'settings.motion.reducedLabel')}
        </label>
        <select
          id={REDUCED_ID}
          className="input mt-1 w-full"
          value={stored}
          onChange={(e) => writeStoredSetting(REDUCED_ID, e.target.value)}
        >
          {REDUCED_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {t(`settings.motion.reduced.${option}`)}
            </option>
          ))}
        </select>
        <p className="mt-1 text-xs text-tertiary">{t('settings.motion.reducedHint')}</p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm" data-testid="motion-table">
          <thead>
            <tr className="text-start text-xs text-tertiary">
              <th className="py-1 pe-3 text-start font-medium">{t('settings.motion.colName')}</th>
              <th className="py-1 pe-3 text-start font-medium">{t('settings.motion.colFull')}</th>
              <th className="py-1 pe-3 text-start font-medium">
                {t('settings.motion.colReduced')}
              </th>
              <th className="py-1 text-start font-medium">{t('settings.motion.colNow')}</th>
            </tr>
          </thead>
          <tbody>
            {Object.values(TRANSITIONS).map((transition) => (
              <tr key={transition.id} data-transition={transition.id}>
                <td className="py-1 pe-3">{t(`settings.motion.name.${transition.id}`)}</td>
                <td className="py-1 pe-3">{t('settings.motion.ms', { ms: transition.ms })}</td>
                <td className="py-1 pe-3">
                  {t(`settings.motion.reducedVersion.${transition.reduced}`)}
                </td>
                <td className="py-1" data-now>
                  {t('settings.motion.ms', { ms: durationFor(transition, reducedMotion) })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="space-y-2">
        <div className="label">{t('settings.motion.pageTurn')}</div>
        <div className="flex flex-wrap gap-2">
          {PAGE_TURN_STYLES.map((style) => (
            <button
              key={style}
              type="button"
              aria-pressed={pageTurn === style}
              onClick={() => setPageTurn(style)}
              className={`rounded-lg border px-2.5 py-1 text-xs font-medium [@media(pointer:coarse)]:min-h-11 ${
                pageTurn === style
                  ? 'border-hub-accent text-ac-text'
                  : 'border-hub-border text-secondary'
              }`}
            >
              {t(`settings.motion.turn.${style}`)}
            </button>
          ))}
        </div>
        <p className="text-xs text-tertiary" data-testid="page-turn-now">
          {t('settings.motion.pageTurnNow', {
            style: t(`settings.motion.turn.${pageTurnStyle(pageTurn, reducedMotion)}`),
            ms: page === null ? 0 : pageTurnMs(page, reducedMotion),
          })}
        </p>
      </div>

      <div className="space-y-1">
        <div className="label">{t('settings.motion.sheet')}</div>
        <p className="text-xs text-tertiary" data-testid="sheet-now">
          {t('settings.motion.sheetNow', {
            asked: SHEET_SAMPLE_PX,
            capped: sheetDistance(SHEET_SAMPLE_PX),
            cap: SHEET_DISTANCE_CAP_PX,
            motion: t(`settings.motion.sheetMotion.${sheetMotion(reducedMotion)}`),
            scrim: SHEET_HAS_SCRIM ? t('settings.motion.yes') : t('settings.motion.no'),
          })}
        </p>
        <p className="text-xs text-tertiary">
          {t('settings.motion.dismissal', {
            routes: routes.map((route) => t(`settings.motion.dismiss.${route}`)).join(', '),
          })}
        </p>
      </div>

      <p className="text-xs text-tertiary" data-testid="motion-budget">
        {over.length === 0 && allReduced
          ? t('settings.motion.budgetOk', { max: MAX_TRANSITION_MS })
          : t('settings.motion.budgetBad', { ids: over.join(', ') })}
        {NO_PARALLAX ? ` ${t('settings.motion.noParallax')}` : ''}
      </p>
    </GlassPanel>
  )
}
