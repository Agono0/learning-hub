'use client'

/**
 * The widget catalog panel (DSG-500, DSG-506, DSG-700..702): a search field, the learner's quick-add
 * and recent widgets, the catalog grouped by widget group, the entries the catalog refused and why,
 * plugin widgets with their disabled reason, and the empty-layout guidance when the layout has
 * nothing on it yet.
 *
 * The panel calls `registerWidgets` once for the entries it was given, `catalogSections` for the
 * search, `catalogHeader` for quick add and `loadPlugin` for each plugin. A refused entry is listed
 * with its reason rather than dropped, and a widget that needs data says so before it is added.
 */
import React, { useMemo, useState } from 'react'
import { Plus, Search } from 'lucide-react'
import {
  catalogSections,
  previewFor,
  registerWidgets,
  subtitleFor,
  type WidgetMetadata,
} from '@learning-hub/core/designer/catalog'
import { catalogHeader, type UsageCounts } from '@learning-hub/core/designer/presets'
import { loadPlugin, type PluginDescriptor } from '@learning-hub/core/designer/plugin-data'
import {
  emptyLayoutState,
  emptySuggestions,
  type AccountSignals,
} from '@learning-hub/core/designer/onboarding'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../../designer-lane-catalogs'
import { GlassPanel } from '@/components/ui/glass-panel'

export function CatalogPanel({
  catalog,
  usage,
  knownWidgets,
  plugins = [],
  signals,
  placements,
  onAdd,
}: {
  catalog: readonly WidgetMetadata[]
  usage: UsageCounts
  knownWidgets: readonly string[]
  plugins?: readonly PluginDescriptor[]
  signals: AccountSignals
  placements: number
  onAdd: (widgetId: string) => void
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale)
  const [query, setQuery] = useState('')

  const registration = useMemo(() => registerWidgets(catalog), [catalog])
  const sections = useMemo(
    () => catalogSections(registration.accepted, query),
    [registration.accepted, query],
  )
  const header = useMemo(() => catalogHeader(usage, knownWidgets), [usage, knownWidgets])
  const loads = useMemo(() => plugins.map((plugin) => loadPlugin(plugin)), [plugins])
  const empty = useMemo(
    () =>
      emptyLayoutState({ placements, hidden: 0, loading: false, canEdit: true, dismissed: false }),
    [placements],
  )
  const suggestions = useMemo(() => emptySuggestions(signals), [signals])
  const byId = useMemo(
    () => new Map(registration.accepted.map((entry) => [entry.id, entry])),
    [registration.accepted],
  )

  const chip = (id: string) => {
    const entry = byId.get(id)
    if (!entry) return null
    return (
      <button
        key={id}
        type="button"
        onClick={() => onAdd(id)}
        className="inline-flex items-center gap-1 rounded-xl bg-neutral-900/5 px-2.5 py-1 text-xs text-secondary hover:bg-neutral-900/10 focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none dark:bg-white/5 h-6 [@media(pointer:coarse)]:min-h-11"
      >
        <Plus aria-hidden className="h-3 w-3" />
        {entry.title}
      </button>
    )
  }

  return (
    <div dir={dir} className="flex flex-col gap-4">
      {empty.render === 'guidance' && (
        <GlassPanel as="section" radius={16} className="p-4">
          <h3 className="text-sm font-medium text-body">
            {t('designerPanels.catalog.emptyTitle')}
          </h3>
          <p className="mt-1 text-xs text-secondary">{t('designerPanels.catalog.emptyBody')}</p>
          {empty.showSuggestions && (
            <ul className="mt-2 flex flex-wrap gap-2">
              {suggestions.map((suggestion) => (
                <li key={suggestion.id}>
                  <button
                    type="button"
                    onClick={() => suggestion.widget && onAdd(suggestion.widget)}
                    className="rounded-xl border border-neutral-900/10 px-2.5 py-1 text-xs text-secondary hover:bg-neutral-900/5 focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none dark:border-white/10"
                  >
                    {suggestion.id === 'template'
                      ? t('designerPanels.catalog.suggestTemplate')
                      : suggestion.widget
                        ? t('designerPanels.catalog.suggestWidget', {
                            widget: byId.get(suggestion.widget)?.title ?? suggestion.widget,
                          })
                        : t('designerPanels.catalog.suggestCatalog')}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </GlassPanel>
      )}

      <label className="flex items-center gap-2 rounded-xl border border-neutral-900/10 px-2.5 py-1.5 dark:border-white/10">
        <Search aria-hidden className="h-4 w-4 text-tertiary" />
        <span className="sr-only">{t('designerPanels.catalog.search')}</span>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t('designerPanels.catalog.search')}
          className="min-w-0 flex-1 bg-transparent text-sm text-body outline-none"
        />
      </label>

      {header.quickAdd.length > 0 && (
        <section>
          <h3 className="text-xs font-medium tracking-wide text-tertiary uppercase">
            {t('designerPanels.catalog.quickAdd')}
          </h3>
          <div className="mt-1.5 flex flex-wrap gap-2">{header.quickAdd.map(chip)}</div>
        </section>
      )}

      {header.recent.length > 0 && (
        <section>
          <h3 className="text-xs font-medium tracking-wide text-tertiary uppercase">
            {t('designerPanels.catalog.recent')}
          </h3>
          <div className="mt-1.5 flex flex-wrap gap-2">{header.recent.map(chip)}</div>
        </section>
      )}

      {sections.map((section) => (
        <section key={section.group}>
          <h3 className="text-xs font-medium tracking-wide text-tertiary uppercase">
            {t(section.labelKey)}
          </h3>
          <ul className="mt-1.5 flex flex-col gap-1.5">
            {section.matches.map((match) => (
              <li
                key={match.entry.id}
                className="flex items-start gap-3 rounded-xl border border-neutral-900/10 p-2.5 dark:border-white/10"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm text-body">{match.entry.title}</p>
                  <p className="text-xs text-secondary">{match.entry.description}</p>
                  <p className="mt-0.5 text-11 text-tertiary">
                    {previewFor(match.entry) === 'needs_data'
                      ? t('designerPanels.catalog.needsData')
                      : t('designerPanels.catalog.sample')}
                    {subtitleFor(match.entry) ? ` · ${subtitleFor(match.entry)}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onAdd(match.entry.id)}
                  className="rounded-xl px-2.5 py-1 text-xs text-secondary hover:bg-neutral-900/5 focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none dark:hover:bg-white/5"
                >
                  {t('designerPanels.catalog.add')}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {registration.refused.length > 0 && (
        <section>
          <h3 className="text-xs font-medium tracking-wide text-tertiary uppercase">
            {t('designerPanels.catalog.refused')}
          </h3>
          <ul className="mt-1.5 flex flex-col gap-1">
            {registration.refused.map((refusal) => (
              <li key={refusal.id} className="text-xs text-danger-text">
                {refusal.id}: {refusal.reason}
              </li>
            ))}
          </ul>
        </section>
      )}

      {loads.length > 0 && (
        <section>
          <h3 className="text-xs font-medium tracking-wide text-tertiary uppercase">
            {t('designerPanels.catalog.plugins')}
          </h3>
          <ul className="mt-1.5 flex flex-col gap-1">
            {loads.map((load) => (
              <li key={load.descriptor.id} className="text-xs text-secondary">
                {load.descriptor.name} {load.descriptor.version}
                {load.disabledReason
                  ? ` — ${t('designerPanels.catalog.pluginDisabled', {
                      reason: load.disabledReason,
                    })}`
                  : ''}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
