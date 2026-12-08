'use client'

/**
 * The preview panel (DSG-302, DSG-303, DSG-404, DSG-406, DSG-906, DSG-903): the layout drawn at the
 * width the device frames ask for, read only and never writing, with the breakpoint it lands on and
 * how far the columns reflowed. Under it, the states a widget can be in walked through the state
 * machine, the error card it shows when it fails, the age of the snapshot it renders when the data is
 * old, and whether the surface stays inside its performance budget.
 *
 * The preview is a plan, not a second renderer: `previewPlan` decides what may be shown, and the
 * panel prints that decision rather than inventing one.
 */
import React, { useMemo, useState } from 'react'
import {
  DEVICE_FRAMES,
  frameWidth,
  previewLabel,
  previewPlan,
  previewScale,
} from '@learning-hub/core/designer/preview'
import {
  announceState,
  keepsPreviousRender,
  nextWidgetState,
  stateAction,
  WIDGET_STATES,
  type WidgetEvent,
  type WidgetState,
} from '@learning-hub/core/designer/widget-state'
import { showsStaleChip, isStale, type RefreshPolicy } from '@learning-hub/core/designer/refresh'
import { widgetRetryPolicy, widgetErrorCard } from '@learning-hub/core/designer/error-policy'
import {
  degradation,
  slowestWidgets,
  withinBudget,
  type Budget,
  type PerfMark,
} from '@learning-hub/core/designer/perf-budget'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../../designer-lane-catalogs'
import { GlassPanel } from '@/components/ui/glass-panel'

const WALK: readonly WidgetEvent[] = ['loaded', 'went_stale', 'failed', 'retry', 'loaded']

export function PreviewPanel({
  items,
  width,
  editorWidth,
  policy,
  lastFetchedAt,
  now,
  budget,
  measured,
  marks,
}: {
  items: readonly { id: string; widget: string; hidden?: boolean }[]
  width: number
  editorWidth: number
  policy: RefreshPolicy
  lastFetchedAt: number | null
  now: number
  budget: Budget
  /** Omitted when nothing has measured the layout; the panel then says so instead of judging. */
  measured?: { interactiveMs: number; fps: number; longestTaskMs: number } | null
  marks: readonly PerfMark[]
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale)
  const [frame, setFrame] = useState<string>('small-phone')
  const framePx = frameWidth(frame)
  const effectiveWidth = width || framePx

  const plan = useMemo(
    () =>
      previewPlan(
        items
          .filter((item) => item.hidden !== true)
          .map((item) => ({ id: item.id, personal: false })),
        { publicLayout: false },
      ),
    [items],
  )
  const label = useMemo(() => previewLabel(effectiveWidth), [effectiveWidth])
  const scale = useMemo(
    () => previewScale(effectiveWidth, editorWidth),
    [effectiveWidth, editorWidth],
  )

  const walk = useMemo(() => {
    let state: WidgetState = 'loading'
    const trail: { event: WidgetEvent; state: WidgetState; announcement: string | null }[] = []
    for (const event of WALK) {
      const next = nextWidgetState(state, event)
      trail.push({
        event,
        state: next,
        announcement: announceState(state, next, true),
      })
      state = next
    }
    return trail
  }, [])

  const ageMs = lastFetchedAt === null ? null : Math.max(0, now - lastFetchedAt)
  const stale = ageMs === null ? false : isStale(policy, ageMs)
  const chip = ageMs === null ? false : showsStaleChip(policy, ageMs)
  const retry = widgetRetryPolicy(2)
  const card = widgetErrorCard({ code: 'widget_failed', message: 'This widget could not load.' })
  const inBudget = measured ? withinBudget(budget, measured) : null
  const degrade = degradation({
    samples: [60, 58, 41, 38, 36],
    windowMs: 5000,
    alreadyDegraded: false,
  })
  const slowest = slowestWidgets(marks, 3)

  return (
    <div dir={dir} className="flex flex-col gap-4">
      <GlassPanel as="section" radius={16} className="p-4">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="flex-1 text-sm font-medium text-body">
            {t('designerPanels.preview.title')}
          </h3>
          {DEVICE_FRAMES.map((device) => (
            <button
              key={device.id}
              type="button"
              aria-pressed={device.id === frame}
              onClick={() => setFrame(device.id)}
              className={
                device.id === frame
                  ? 'rounded-xl bg-neutral-900/10 px-2 py-0.5 text-xs text-body dark:bg-white/10'
                  : 'rounded-xl px-2 py-0.5 text-xs text-secondary hover:bg-neutral-900/5 dark:hover:bg-white/5'
              }
            >
              {device.id}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-secondary">
          {t('designerPanels.preview.frame', { name: frame, width: effectiveWidth })} ·{' '}
          {label.breakpoint} · reflow {label.reflowStep} · scale {scale.scale.toFixed(2)}
        </p>
        <p className="mt-1 text-xs text-tertiary">{t('designerPanels.preview.readOnly')}</p>
        <ul className="mt-2 flex flex-col gap-1">
          {plan.widgets.map((widget) => (
            <li key={widget.id} className="text-xs text-secondary">
              {widget.id}
              {widget.personal ? ' · personal' : ''}
              {widget.error ? ` · ${widget.error}` : ''}
            </li>
          ))}
        </ul>
      </GlassPanel>

      <GlassPanel as="section" radius={16} className="p-4">
        <h3 className="text-sm font-medium text-body">{t('designerPanels.preview.states')}</h3>
        <ul className="mt-2 flex flex-col gap-1">
          {walk.map((step, index) => (
            <li key={`${step.event}:${index}`} className="text-xs text-secondary">
              {step.event} → {step.state} · {stateAction(step.state)} ·{' '}
              {keepsPreviousRender(step.state) ? 'keeps last render' : 'clears'}
              {step.announcement ? ` · ${step.announcement}` : ''}
            </li>
          ))}
        </ul>
        <p className="mt-2 text-11 text-tertiary">
          {WIDGET_STATES.length} states ·{' '}
          {t('designerPanels.preview.stale', { age: `${Math.round((ageMs ?? 0) / 60000)}m` })}
          {stale ? ' · stale' : ''}
          {chip ? ' · chip' : ''}
        </p>
      </GlassPanel>

      <GlassPanel as="section" radius={16} className="p-4 text-xs text-secondary">
        <h3 className="text-sm font-medium text-body">{t('designerPanels.preview.error')}</h3>
        <p className="mt-1">
          {card.message} ({card.code}) · {retry.offer} · {retry.delayMs ?? 0}ms
        </p>
        <p className="mt-1 text-tertiary">{t('designerPanels.preview.retry')}</p>
      </GlassPanel>

      <GlassPanel as="section" radius={16} className="p-4 text-xs text-secondary">
        {inBudget === null || !measured ? (
          <p className="text-tertiary">{t('designerPanels.preview.notMeasured')}</p>
        ) : (
          <p>
            {inBudget
              ? t('designerPanels.preview.budgetOk')
              : t('designerPanels.preview.budgetOver', {
                  metric: `interactive ${measured.interactiveMs}ms · fps ${measured.fps}`,
                })}
          </p>
        )}
        {degrade.degrade && (
          <p className="mt-1 text-danger-text">{t('designerPanels.preview.degraded')}</p>
        )}
        {slowest.length > 0 && (
          <p className="mt-1 text-tertiary">
            {t('designerPanels.preview.slowest')}:{' '}
            {slowest.map((mark) => `${mark.widgetId} ${mark.renderMs}ms`).join(', ')}
          </p>
        )}
      </GlassPanel>
    </div>
  )
}
